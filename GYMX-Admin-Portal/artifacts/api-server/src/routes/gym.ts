import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import { createSession, clearSession, getCurrentAdmin, requireAdmin, verifyPassword, type AuthedRequest } from "../lib/auth";

const router: IRouter = Router();
const recordKinds = new Set(["facility", "member", "trainer", "class", "booking", "membership", "pass", "program", "package", "transaction", "access", "notification", "reward", "staff", "application", "session", "checkin", "temporary_pass", "wod", "safety_note", "cafe_order", "workflow_event"]);
const dedicatedWorkflowKinds = new Set(["application", "session", "checkin", "temporary_pass", "wod", "safety_note", "cafe_order", "workflow_event"]);
const rolePermissions: Record<string, { view: string[]; edit: string[] }> = {
  admin: { view: ["*"], edit: ["*"] },
  manager: { view: ["*"], edit: ["*"] },
  reception: { view: ["member", "booking", "class", "application", "checkin", "temporary_pass", "access"], edit: ["application", "checkin", "temporary_pass"] },
  coach: { view: ["class", "wod"], edit: ["wod"] },
  trainer: { view: ["class", "wod"], edit: ["wod"] },
  bar: { view: ["cafe_order"], edit: ["cafe_order"] },
  barista: { view: ["cafe_order"], edit: ["cafe_order"] },
};
type StoredRecord = { id: number; kind: string; createdAt: Date; updatedAt: Date; [key: string]: unknown };
const value = (input: string | string[]) => Array.isArray(input) ? input[0] : input;
const actor = (req: AuthedRequest) => req.admin ? `${req.admin.name} · ${req.admin.role}` : "System";
function canAccess(req: AuthedRequest, kind: string, action: "view" | "edit"): boolean {
  const permissions = rolePermissions[req.admin?.role ?? ""];
  return Boolean(permissions?.[action].includes("*") || permissions?.[action].includes(kind));
}
function hasWorkflowRole(req: AuthedRequest, ...roles: string[]): boolean {
  return Boolean(req.admin && roles.includes(req.admin.role));
}
function recordFromRow(row: { id: number; kind: string; payload: Record<string, unknown>; created_at: Date; updated_at: Date }): StoredRecord {
  return { id: row.id, kind: row.kind, ...row.payload, createdAt: row.created_at, updatedAt: row.updated_at };
}
async function insertEvent(req: AuthedRequest, eventType: string, entityType: string, entityId: number | string, summary: string, metadata: Record<string, unknown> = {}) {
  await pool.query("INSERT INTO gym_records (kind, payload) VALUES ('workflow_event', $1)", [{ eventType, entityType, entityId, summary, actor: actor(req), visibility: "staff", metadata }]);
}
async function listWorkflowRecords(kind: string, limit = 100) {
  const result = await pool.query("SELECT id, kind, payload, created_at, updated_at FROM gym_records WHERE kind = $1 ORDER BY id DESC LIMIT $2", [kind, limit]);
  return result.rows.map(recordFromRow);
}
async function assignedCoachFacilities(req: AuthedRequest): Promise<string[] | null> {
  if (!["coach", "trainer"].includes(req.admin?.role ?? "")) return null;
  const result = await pool.query("SELECT payload FROM gym_records WHERE kind = 'staff' AND lower(payload->>'email') = lower($1) LIMIT 1", [req.admin?.email]);
  const facilities = result.rows[0]?.payload?.facilities;
  return Array.isArray(facilities) ? facilities.filter((facility): facility is string => typeof facility === "string") : [];
}

async function findNamedRecord(kind: string, name: unknown) {
  if (typeof name !== "string" || !name.trim()) return null;
  const result = await pool.query("SELECT id, payload FROM gym_records WHERE kind = $1 AND lower(payload->>'name') = lower($2) LIMIT 1", [kind, name.trim()]);
  return result.rows[0] ?? null;
}

async function updateClassCapacity(classId: number) {
  const count = await pool.query("SELECT count(*)::int AS count FROM gym_records WHERE kind = 'booking' AND (payload->>'classRecordId')::int = $1 AND COALESCE(payload->>'status', '') NOT IN ('Cancelled', 'No-show')", [classId]);
  await pool.query("UPDATE gym_records SET payload = jsonb_set(payload, '{booked}', to_jsonb($1::int)), updated_at = now() WHERE id = $2", [Number(count.rows[0]?.count ?? 0), classId]);
}

router.post("/auth/login", async (req, res): Promise<void> => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || !password) { res.status(400).json({ error: "Email and password are required." }); return; }
  const result = await pool.query("SELECT id, email, name, role, password_hash FROM gym_admin_users WHERE email = $1", [email]);
  const row = result.rows[0];
  if (!row || !verifyPassword(password, row.password_hash)) { res.status(401).json({ error: "That email or password is not correct." }); return; }
  const user = { id: row.id, email: row.email, name: row.name, role: row.role };
  await createSession(user, res);
  res.json({ user });
});

router.post("/auth/logout", async (req, res): Promise<void> => { await clearSession(req, res); res.status(204).send(); });
router.get("/auth/me", async (req, res): Promise<void> => {
  const user = await getCurrentAdmin(req);
  if (!user) { res.status(401).json({ error: "Not signed in." }); return; }
  res.json({ user });
});

router.get("/dashboard", requireAdmin, async (req, res): Promise<void> => {
  const authed = req as AuthedRequest;
  if (!hasWorkflowRole(authed, "admin", "manager")) {
    const role = authed.admin?.role;
    let stats: Array<{ label: string; value: string; change: string; caption: string }> = [];
    if (role === "reception") {
      const [entries, passes] = await Promise.all([
        pool.query("SELECT count(*)::int AS count FROM gym_records WHERE kind = 'checkin' AND payload->>'result' = 'Allowed'"),
        pool.query("SELECT count(*)::int AS count FROM gym_records WHERE kind = 'temporary_pass' AND payload->>'status' = 'Active' AND (payload->>'expiresAt')::timestamptz > now()"),
      ]);
      stats = [
        { label: "Allowed entries", value: String(entries.rows[0]?.count ?? 0), change: "Live", caption: "entry records" },
        { label: "Active temporary passes", value: String(passes.rows[0]?.count ?? 0), change: "Live", caption: "currently valid" },
      ];
    } else if (role === "coach" || role === "trainer") {
      const facilities = await assignedCoachFacilities(authed);
      const sessions = await pool.query("SELECT count(*)::int AS count FROM gym_records WHERE kind = 'session' AND payload->>'facility' = ANY($1::text[])", [facilities ?? []]);
      stats = [{ label: "Assigned sessions", value: String(sessions.rows[0]?.count ?? 0), change: "Live", caption: "your facilities" }];
    } else if (role === "bar" || role === "barista") {
      const orders = await pool.query("SELECT count(*)::int AS count FROM gym_records WHERE kind = 'cafe_order' AND payload->>'status' IN ('New', 'Preparing', 'Ready') ");
      stats = [{ label: "Open preorders", value: String(orders.rows[0]?.count ?? 0), change: "Live", caption: "café queue" }];
    }
    res.json({ stats, popularClasses: [], recentBookings: [], facilities: [], transactions: [], membershipTotal: 0, memberCount: 0 });
    return;
  }
  const [members, bookings, facilities, transactions, classes] = await Promise.all([
    pool.query("SELECT payload FROM gym_records WHERE kind = 'member' ORDER BY id"),
    pool.query("SELECT payload FROM gym_records WHERE kind = 'booking' ORDER BY id DESC LIMIT 8"),
    pool.query("SELECT payload FROM gym_records WHERE kind = 'facility' ORDER BY id"),
    pool.query("SELECT payload FROM gym_records WHERE kind = 'transaction' ORDER BY id DESC LIMIT 8"),
    pool.query("SELECT payload FROM gym_records WHERE kind = 'class' ORDER BY id"),
  ]);
  const bookingPayloads = bookings.rows.map((row) => row.payload);
  const attendanceCount = bookingPayloads.filter((booking) => booking.status === "Present").length;
  const revenue = transactions.rows.reduce((total, row) => total + Number(String(row.payload.amount ?? "0").replace(/[^\d.]/g, "")), 0);
  res.json({
    stats: [
      { label: "Total bookings", value: String(bookings.rowCount ?? 0), change: "Live", caption: "stored bookings" },
      { label: "Active members", value: String(members.rowCount ?? 0), change: "Live", caption: "member records" },
      { label: "Attendance rate", value: `${bookingPayloads.length ? Math.round((attendanceCount / bookingPayloads.length) * 100) : 0}%`, change: "Live", caption: "checked-in bookings" },
      { label: "Revenue", value: `KES ${revenue.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`, change: "Live", caption: "recorded payments" },
    ],
    popularClasses: classes.rows.map((row) => row.payload).slice(0, 5),
    recentBookings: bookings.rows.map((row) => row.payload),
    facilities: facilities.rows.map((row) => row.payload),
    transactions: transactions.rows.map((row) => row.payload),
    membershipTotal: members.rowCount ?? 0,
    memberCount: members.rowCount ?? 0,
  });
});

router.get("/records/:kind", requireAdmin, async (req, res): Promise<void> => {
  const kind = value(req.params.kind);
  if (!recordKinds.has(kind)) { res.status(404).json({ error: "Unknown record type." }); return; }
  if (!canAccess(req as AuthedRequest, kind, "view")) { res.status(403).json({ error: "Your role cannot view this operational record." }); return; }
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const params: string[] = [kind];
  let clause = "kind = $1";
  if (search) { params.push(`%${search}%`); clause += " AND payload::text ILIKE $2"; }
  const result = await pool.query(`SELECT id, kind, payload, created_at, updated_at FROM gym_records WHERE ${clause} ORDER BY id DESC`, params);
  res.json(result.rows.map(recordFromRow));
});

router.post("/records/:kind", requireAdmin, async (req, res): Promise<void> => {
  const kind = value(req.params.kind);
  if (!recordKinds.has(kind)) { res.status(404).json({ error: "Unknown record type." }); return; }
  if (dedicatedWorkflowKinds.has(kind)) { res.status(405).json({ error: "Use the dedicated workflow endpoint so status changes remain validated and auditable." }); return; }
  if (!canAccess(req as AuthedRequest, kind, "edit")) { res.status(403).json({ error: "Your role cannot create this operational record." }); return; }
  const payload = req.body && typeof req.body === "object" ? Object.fromEntries(Object.entries(req.body).filter(([key]) => !["id", "createdAt", "updatedAt"].includes(key))) : {};
  if (!recordKinds.has(kind) || !String(payload.name ?? payload.title ?? payload.member ?? "").trim()) { res.status(400).json({ error: "Add a name, title, or member before saving." }); return; }
  if (kind === "booking") {
    const member = await findNamedRecord("member", payload.member);
    const classRecord = await findNamedRecord("class", payload.class);
    if (!member || !classRecord) { res.status(400).json({ error: "Choose an existing client and class before creating a booking." }); return; }
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const sessionIdentity = `${classRecord.id}:${classRecord.payload.facility}:${payload.date ?? "Today"}:${payload.time ?? "Scheduled"}`;
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [sessionIdentity]);
      const requestedSessionId = Number(payload.sessionRecordId);
      let session = requestedSessionId
        ? await client.query("SELECT id, payload FROM gym_records WHERE kind = 'session' AND id = $1 FOR UPDATE", [requestedSessionId])
        : await client.query("SELECT id, payload FROM gym_records WHERE kind = 'session' AND payload->>'name' = $1 AND payload->>'facility' = $2 AND payload->>'date' = $3 AND payload->>'time' = $4 LIMIT 1 FOR UPDATE", [classRecord.payload.name, classRecord.payload.facility, payload.date ?? "Today", payload.time ?? "Scheduled"]);
      if (!session.rows[0]) {
        session = await client.query("INSERT INTO gym_records (kind, payload) VALUES ('session', $1) RETURNING id, payload", [{ name: classRecord.payload.name, date: payload.date ?? "Today", time: payload.time ?? "Scheduled", trainer: classRecord.payload.trainer, facility: classRecord.payload.facility, capacity: Number(classRecord.payload.capacity ?? 0), status: "Scheduled" }]);
      }
      const sessionPayload = session.rows[0].payload;
      if (String(sessionPayload.name) !== String(classRecord.payload.name) || String(sessionPayload.facility) !== String(classRecord.payload.facility) || (payload.date && String(sessionPayload.date) !== String(payload.date)) || (payload.time && String(sessionPayload.time) !== String(payload.time))) {
        throw new Error("SESSION_MISMATCH");
      }
      const existing = await client.query("SELECT count(*)::int AS count FROM gym_records WHERE kind = 'booking' AND (payload->>'sessionRecordId')::int = $1 AND COALESCE(payload->>'status', '') NOT IN ('Cancelled', 'No-show')", [session.rows[0].id]);
      const capacity = Number(sessionPayload.capacity ?? 0);
      if (capacity && Number(existing.rows[0]?.count ?? 0) >= capacity) throw new Error("SESSION_CAPACITY");
      Object.assign(payload, { memberRecordId: member.id, classRecordId: classRecord.id, sessionRecordId: session.rows[0].id, trainer: sessionPayload.trainer, facility: sessionPayload.facility, date: sessionPayload.date, time: sessionPayload.time });
      const inserted = await client.query("INSERT INTO gym_records (kind, payload) VALUES ('booking', $1) RETURNING id, kind, payload, created_at, updated_at", [payload]);
      await client.query("COMMIT");
      const row = inserted.rows[0];
      await updateClassCapacity(Number(classRecord.id));
      await insertEvent(req as AuthedRequest, "booking_created", "booking", row.id, `${payload.member} booked ${payload.class}`, { sessionRecordId: session.rows[0].id });
      res.status(201).json(recordFromRow(row));
      return;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      const code = err instanceof Error ? err.message : "";
      if (code === "SESSION_CAPACITY") { res.status(409).json({ error: "This session is already at capacity. Add the client to the waitlist instead." }); return; }
      if (code === "SESSION_MISMATCH") { res.status(409).json({ error: "The selected session does not match this class, date, time, and facility." }); return; }
      res.status(500).json({ error: "Unable to reserve a roster spot. Please try again." });
      return;
    } finally {
      client.release();
    }
  }
  const result = await pool.query("INSERT INTO gym_records (kind, payload) VALUES ($1, $2) RETURNING id, kind, payload, created_at, updated_at", [kind, payload]);
  const row = result.rows[0];
  if (kind === "booking" && payload.classRecordId) await updateClassCapacity(Number(payload.classRecordId));
  await insertEvent(req as AuthedRequest, "record_created", kind, row.id, `Created ${kind} record`);
  res.status(201).json(recordFromRow(row));
});

router.patch("/records/:kind/:id", requireAdmin, async (req, res): Promise<void> => {
  const kind = value(req.params.kind);
  const id = Number(value(req.params.id));
  if (!recordKinds.has(kind)) { res.status(404).json({ error: "Unknown record type." }); return; }
  if (dedicatedWorkflowKinds.has(kind)) { res.status(405).json({ error: "Use the dedicated workflow endpoint so status changes remain validated and auditable." }); return; }
  if (kind === "booking") { res.status(405).json({ error: "Use the roster attendance workflow for booking status changes." }); return; }
  if (!canAccess(req as AuthedRequest, kind, "edit")) { res.status(403).json({ error: "Your role cannot edit this operational record." }); return; }
  const result = await pool.query("UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE id = $2 AND kind = $3 RETURNING id, kind, payload, created_at, updated_at", [req.body ?? {}, id, kind]);
  if (!result.rows[0]) { res.status(404).json({ error: "Record not found." }); return; }
  const row = result.rows[0];
  await insertEvent(req as AuthedRequest, "record_updated", kind, row.id, `Updated ${kind} record`, { changes: req.body ?? {} });
  res.json(recordFromRow(row));
});

router.get("/workflow/frontdesk", requireAdmin, async (req, res): Promise<void> => {
  if (!canAccess(req as AuthedRequest, "checkin", "view")) { res.status(403).json({ error: "Front-desk access is not enabled for this role." }); return; }
  const [members, checkins, passes, applications] = await Promise.all([
    listWorkflowRecords("member"),
    listWorkflowRecords("checkin", 30),
    listWorkflowRecords("temporary_pass", 30),
    listWorkflowRecords("application", 10),
  ]);
  res.json({ gate: { status: "Online", lastHeartbeat: "Just now", mode: "Simulation only · no hardware connected" }, members, checkins, passes, pendingApplications: applications.filter((item) => ["Pending review", "Correction requested"].includes(String(item.status))) });
});

router.post("/workflow/checkin", requireAdmin, async (req, res): Promise<void> => {
  const authed = req as AuthedRequest;
  if (!canAccess(authed, "checkin", "edit")) { res.status(403).json({ error: "Your role cannot perform front-desk check-ins." }); return; }
  const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
  const identifier = String(body.memberId ?? body.memberName ?? body.qrCode ?? "").trim();
  if (!identifier) { res.status(400).json({ error: "Scan a QR code or enter a member name or ID." }); return; }
  const memberResult = await pool.query(
    "SELECT id, kind, payload, created_at, updated_at FROM gym_records WHERE kind = 'member' AND (id::text = $1 OR lower(payload->>'name') = lower($1) OR payload->>'memberCode' = $1) LIMIT 1",
    [identifier],
  );
  const member = memberResult.rows[0];
  if (!member) { res.status(404).json({ error: "No member matched that QR code or search." }); return; }
  const memberStatus = String(member.payload.status ?? "Unknown");
  const activePass = await pool.query("SELECT payload FROM gym_records WHERE kind = 'temporary_pass' AND (payload->>'memberRecordId')::int = $1 AND payload->>'status' = 'Active' AND (payload->>'expiresAt')::timestamptz > now() LIMIT 1", [member.id]);
  const eligible = memberStatus === "Active" || Number(activePass.rowCount ?? 0) > 0;
  const override = body.override === true;
  const allowed = eligible || override;
  const reason = eligible ? (activePass.rowCount ? "Active temporary pass" : `Active ${member.payload.plan ?? "membership"}`) : `Membership ${memberStatus.toLowerCase()}. Reception override required.`;
  const payload = {
    member: member.payload.name, memberRecordId: member.id, facility: String(body.facility ?? member.payload.facility ?? "GYMX Downtown"),
    method: body.qrCode ? "QR code" : "Manual lookup", query: identifier, time: new Date().toISOString(),
    result: allowed ? "Allowed" : "Denied", reason, override, checkedInBy: actor(authed), memberFacingStatus: allowed ? "Checked in" : "Entry denied",
  };
  const inserted = await pool.query("INSERT INTO gym_records (kind, payload) VALUES ('checkin', $1) RETURNING id, kind, payload, created_at, updated_at", [payload]);
  await pool.query("INSERT INTO gym_records (kind, payload) VALUES ('access', $1)", [{ ...payload, event: "Front desk check-in", result: allowed ? "Granted" : "Denied" }]);
  await insertEvent(authed, "check_in", "member", member.id, `${member.payload.name} ${allowed ? "was allowed into" : "was denied entry at"} ${payload.facility}`, { result: payload.result, reason });
  res.status(201).json({ ...recordFromRow(inserted.rows[0]), eligible, allowed, denialReason: allowed ? null : reason });
});

router.post("/workflow/temp-pass", requireAdmin, async (req, res): Promise<void> => {
  const authed = req as AuthedRequest;
  if (!canAccess(authed, "temporary_pass", "edit")) { res.status(403).json({ error: "Your role cannot issue temporary passes." }); return; }
  const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
  const memberName = String(body.member ?? "").trim();
  if (!memberName) { res.status(400).json({ error: "Select a member before issuing a temporary pass." }); return; }
  const member = await findNamedRecord("member", memberName);
  if (!member) { res.status(404).json({ error: "Temporary passes can only be issued to an existing member." }); return; }
  const expiresAt = new Date();
  expiresAt.setHours(23, 59, 59, 999);
  const payload = { member: member.payload.name, memberRecordId: member.id, facility: String(body.facility ?? member.payload.facility ?? "GYMX Downtown"), passType: String(body.passType ?? "Drop-in"), expires: expiresAt.toLocaleString(), expiresAt: expiresAt.toISOString(), reason: String(body.reason ?? "Front desk exception"), status: "Active", issuedBy: actor(authed) };
  const inserted = await pool.query("INSERT INTO gym_records (kind, payload) VALUES ('temporary_pass', $1) RETURNING id, kind, payload, created_at, updated_at", [payload]);
  await insertEvent(authed, "temporary_pass_issued", "temporary_pass", inserted.rows[0].id, `Temporary ${payload.passType} issued to ${payload.member}`);
  res.status(201).json(recordFromRow(inserted.rows[0]));
});

router.get("/workflow/applications", requireAdmin, async (req, res): Promise<void> => {
  if (!canAccess(req as AuthedRequest, "application", "view")) { res.status(403).json({ error: "Application review is limited to reception, managers, and admins." }); return; }
  res.json(await listWorkflowRecords("application"));
});

router.post("/workflow/applications/:id/review", requireAdmin, async (req, res): Promise<void> => {
  const authed = req as AuthedRequest;
  if (!canAccess(authed, "application", "edit")) { res.status(403).json({ error: "Your role cannot review membership applications." }); return; }
  const id = Number(value(req.params.id));
  const action = String(req.body?.action ?? "");
  const statusByAction: Record<string, { status: string; memberStatus: string; kyc: string }> = {
    approve: { status: "Approved", memberStatus: "Active", kyc: "Verified" },
    reject: { status: "Rejected", memberStatus: "Application declined", kyc: "Rejected" },
    correction: { status: "Correction requested", memberStatus: "Correction needed", kyc: "Needs correction" },
  };
  const next = statusByAction[action];
  if (!next) { res.status(400).json({ error: "Choose approve, reject, or request correction." }); return; }
  const current = await pool.query("SELECT id, kind, payload, created_at, updated_at FROM gym_records WHERE kind = 'application' AND id = $1", [id]);
  if (!current.rows[0]) { res.status(404).json({ error: "Membership application not found." }); return; }
  const currentPayload = current.rows[0].payload;
  if (!["Pending review", "Correction requested"].includes(String(currentPayload.status))) {
    res.status(409).json({ error: `This application is already ${String(currentPayload.status).toLowerCase()} and cannot be reviewed again.` });
    return;
  }
  let memberRecordId = Number(currentPayload.memberRecordId ?? 0) || undefined;
  if (action === "approve") {
    const existingMember = await pool.query("SELECT id FROM gym_records WHERE kind = 'member' AND (lower(payload->>'email') = lower($1) OR lower(payload->>'name') = lower($2)) LIMIT 1", [currentPayload.email ?? "", currentPayload.member ?? ""]);
    if (existingMember.rows[0]) {
      memberRecordId = existingMember.rows[0].id;
      await pool.query("UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE kind = 'member' AND id = $2", [{ status: "Active", plan: currentPayload.plan, facility: currentPayload.facility, applicationRecordId: id }, memberRecordId]);
    } else {
      const createdMember = await pool.query("INSERT INTO gym_records (kind, payload) VALUES ('member', $1) RETURNING id", [{ name: currentPayload.member, email: currentPayload.email, plan: currentPayload.plan, facility: currentPayload.facility, visits: 0, status: "Active", applicationRecordId: id }]);
      memberRecordId = createdMember.rows[0].id;
    }
  }
  const payload = { ...currentPayload, ...next, memberRecordId, reviewedBy: actor(authed), reviewedAt: new Date().toISOString(), reviewNote: String(req.body?.note ?? "") };
  const updated = await pool.query("UPDATE gym_records SET payload = $1, updated_at = now() WHERE id = $2 RETURNING id, kind, payload, created_at, updated_at", [payload, id]);
  await insertEvent(authed, "application_review", "application", id, `${payload.member} application ${next.status.toLowerCase()}`, { action, memberStatus: next.memberStatus });
  res.json(recordFromRow(updated.rows[0]));
});

router.get("/workflow/coach", requireAdmin, async (req, res): Promise<void> => {
  const authed = req as AuthedRequest;
  if (!hasWorkflowRole(authed, "admin", "manager", "coach", "trainer")) { res.status(403).json({ error: "Coach workspace access is not enabled for this role." }); return; }
  const facilities = await assignedCoachFacilities(authed);
  if (facilities && facilities.length === 0) { res.status(403).json({ error: "No facility assignments are configured for this coach." }); return; }
  const [sessions, bookings, safetyNotes] = await Promise.all([listWorkflowRecords("session"), listWorkflowRecords("booking"), listWorkflowRecords("safety_note")]);
  const scopedSessions = sessions.filter((session) => !facilities || facilities.includes(String(session.facility)));
  const rosters = scopedSessions.map((session) => {
    const roster = bookings.filter((booking) => booking.sessionRecordId === session.id);
    const activeRoster = roster.filter((booking) => !["Cancelled", "No-show"].includes(String(booking.status)));
    return {
    ...session, booked: activeRoster.length, members: activeRoster.filter((booking) => booking.dropIn !== true).length, dropIns: activeRoster.filter((booking) => booking.dropIn === true).length, addOnPasses: activeRoster.filter((booking) => booking.addOnPass === true).length,
    roster: roster.map((booking) => {
      const note = safetyNotes.find((item) => String(item.member).toLowerCase() === String(booking.member).toLowerCase() && item.status === "Active");
      return { ...booking, safety: note ? { alert: note.alert, guidance: note.guidance } : null };
    }),
  }; });
  res.json({ sessions: rosters });
});

router.post("/workflow/attendance/:id", requireAdmin, async (req, res): Promise<void> => {
  const authed = req as AuthedRequest;
  if (!hasWorkflowRole(authed, "admin", "manager", "coach", "trainer")) { res.status(403).json({ error: "Your role cannot record attendance." }); return; }
  const id = Number(value(req.params.id));
  const status = String(req.body?.status ?? "");
  if (!["Present", "No-show", "Cancelled"].includes(status)) { res.status(400).json({ error: "Attendance must be Present, No-show, or Cancelled." }); return; }
  const current = await pool.query("SELECT id, kind, payload, created_at, updated_at FROM gym_records WHERE kind = 'booking' AND id = $1", [id]);
  if (!current.rows[0]) { res.status(404).json({ error: "Roster booking not found." }); return; }
  const before = current.rows[0].payload;
  const session = await pool.query("SELECT payload FROM gym_records WHERE kind = 'session' AND id = $1", [before.sessionRecordId]);
  if (!session.rows[0]) { res.status(409).json({ error: "This booking is not assigned to a live session roster." }); return; }
  const facilities = await assignedCoachFacilities(authed);
  if (facilities && !facilities.includes(String(session.rows[0].payload.facility))) { res.status(403).json({ error: "You can only record attendance for sessions at your assigned facilities." }); return; }
  const updated = await pool.query("UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE id = $2 RETURNING id, kind, payload, created_at, updated_at", [{ status, attendanceBy: actor(authed), attendanceAt: new Date().toISOString(), firstClass: req.body?.firstClass === true, sessionNote: String(req.body?.sessionNote ?? "") }, id]);
  if (status === "Present" && before.status !== "Present" && before.memberRecordId) {
    await pool.query("UPDATE gym_records SET payload = jsonb_set(payload, '{visits}', to_jsonb(COALESCE((payload->>'visits')::int, 0) + 1)), updated_at = now() WHERE kind = 'member' AND id = $1", [before.memberRecordId]);
  }
  await insertEvent(authed, "attendance", "booking", id, `${before.member} marked ${status}`, { sessionNote: req.body?.sessionNote ?? "" });
  res.json(recordFromRow(updated.rows[0]));
});

router.get("/workflow/programming", requireAdmin, async (req, res): Promise<void> => {
  if (!canAccess(req as AuthedRequest, "wod", "view")) { res.status(403).json({ error: "Programming is limited to coaches, managers, and admins." }); return; }
  res.json(await listWorkflowRecords("wod"));
});

router.post("/workflow/programming", requireAdmin, async (req, res): Promise<void> => {
  const authed = req as AuthedRequest;
  if (!canAccess(authed, "wod", "edit")) { res.status(403).json({ error: "Your role cannot publish programming." }); return; }
  const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
  if (!String(body.title ?? "").trim() || !String(body.workout ?? "").trim()) { res.status(400).json({ error: "Add a title and workout before publishing." }); return; }
  const payload = { title: String(body.title), date: String(body.date ?? "Today"), workout: String(body.workout), standards: String(body.standards ?? ""), scaling: String(body.scaling ?? ""), status: "Published", author: actor(authed), publishedAt: new Date().toISOString() };
  const inserted = await pool.query("INSERT INTO gym_records (kind, payload) VALUES ('wod', $1) RETURNING id, kind, payload, created_at, updated_at", [payload]);
  await insertEvent(authed, "wod_published", "wod", inserted.rows[0].id, `${payload.title} published to member experience`);
  res.status(201).json(recordFromRow(inserted.rows[0]));
});

router.get("/workflow/cafe", requireAdmin, async (req, res): Promise<void> => {
  if (!canAccess(req as AuthedRequest, "cafe_order", "view")) { res.status(403).json({ error: "Café queue access is limited to bar staff, managers, and admins." }); return; }
  res.json(await listWorkflowRecords("cafe_order"));
});

router.patch("/workflow/cafe/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const authed = req as AuthedRequest;
  if (!canAccess(authed, "cafe_order", "edit")) { res.status(403).json({ error: "Your role cannot update café orders." }); return; }
  const status = String(req.body?.status ?? "");
  if (!["New", "Preparing", "Ready", "Collected", "Cancelled"].includes(status)) { res.status(400).json({ error: "Choose a valid order status." }); return; }
  const id = Number(value(req.params.id));
  const current = await pool.query("SELECT id, kind, payload, created_at, updated_at FROM gym_records WHERE kind = 'cafe_order' AND id = $1", [id]);
  if (!current.rows[0]) { res.status(404).json({ error: "Café order not found." }); return; }
  const from = String(current.rows[0].payload.status);
  const validTransitions: Record<string, string[]> = { New: ["Preparing", "Cancelled"], Preparing: ["Ready", "Cancelled"], Ready: ["Collected"], Collected: [], Cancelled: [] };
  if (!validTransitions[from]?.includes(status)) { res.status(409).json({ error: `Order cannot move from ${from} to ${status}.` }); return; }
  const updated = await pool.query("UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE id = $2 RETURNING id, kind, payload, created_at, updated_at", [{ status, memberStatus: status === "Ready" ? "Ready for pickup" : status === "Preparing" ? "Being prepared" : status, updatedBy: actor(authed), statusAt: new Date().toISOString() }, id]);
  await insertEvent(authed, "order_status", "cafe_order", id, `Order #${current.rows[0].payload.orderNumber} moved to ${status}`, { from, to: status });
  res.json(recordFromRow(updated.rows[0]));
});

router.get("/workflow/audit", requireAdmin, async (req, res): Promise<void> => {
  if (!canAccess(req as AuthedRequest, "workflow_event", "view")) { res.status(403).json({ error: "Audit history is not available to this role." }); return; }
  const since = typeof req.query.since === "string" ? req.query.since : "";
  const result = await pool.query("SELECT id, kind, payload, created_at, updated_at FROM gym_records WHERE kind = 'workflow_event' AND ($1 = '' OR created_at > $1::timestamptz) ORDER BY id DESC LIMIT 100", [since]);
  res.json(result.rows.map(recordFromRow));
});

router.delete("/records/:kind/:id", requireAdmin, async (req, res): Promise<void> => {
  const kind = value(req.params.kind);
  if (!recordKinds.has(kind)) { res.status(404).json({ error: "Unknown record type." }); return; }
  if (dedicatedWorkflowKinds.has(kind)) { res.status(405).json({ error: "Workflow records are retained in their audit history and cannot be deleted through the generic API." }); return; }
  if (kind === "booking") { res.status(405).json({ error: "Bookings are retained for roster and audit history. Use a dedicated cancellation workflow instead." }); return; }
  if (!canAccess(req as AuthedRequest, kind, "edit")) { res.status(403).json({ error: "Your role cannot delete this operational record." }); return; }
  const deleted = await pool.query("DELETE FROM gym_records WHERE id = $1 AND kind = $2 RETURNING id, payload", [Number(value(req.params.id)), kind]);
  if (!deleted.rows[0]) { res.status(404).json({ error: "Record not found." }); return; }
  await insertEvent(req as AuthedRequest, "record_deleted", kind, deleted.rows[0].id, `Deleted ${kind} record`, { deletedPayload: deleted.rows[0].payload });
  res.status(204).send();
});

export default router;