import { pool } from "@workspace/db";
import { hashPassword } from "./auth";

type Seed = [string, Record<string, unknown>];
const seedRecords: Seed[] = [
  ["facility", { name: "GYMX Westlands", city: "Nairobi", status: "Active", members: 428, trainers: 18, classes: 34, capacity: 1600 }],
  ["facility", { name: "GYMX Kilimani", city: "Nairobi", status: "Active", members: 312, trainers: 14, classes: 28, capacity: 1200 }],
  ["facility", { name: "Alpha Fit Harlequins", city: "Nairobi", status: "Active", members: 248, trainers: 12, classes: 22, capacity: 900 }],
  ["facility", { name: "GYMX Kilimani", city: "Nairobi", status: "Active", members: 166, trainers: 9, classes: 18, capacity: 500 }],
  ["facility", { name: "Alpha Fit Harlequins", city: "Nairobi", status: "Active", members: 130, trainers: 7, classes: 14, capacity: 700 }],
  ["member", { name: "Samantha Lee", initials: "SL", email: "samantha.lee@email.com", plan: "Premium", renews: "12 Jun 2025", facility: "GYMX Westlands", visits: 14, points: 2480, status: "Active" }],
  ["member", { name: "Conor McAllister", initials: "CM", email: "conor.mc@email.com", plan: "Standard", renews: "03 Jul 2025", facility: "GYMX Kilimani", visits: 9, points: 1120, status: "Active" }],
  ["member", { name: "Emily Tran", initials: "ET", email: "emily.tran@email.com", plan: "10-class pass", renews: "6 classes left", facility: "GYMX Kilimani", visits: 6, points: 640, status: "Active" }],
  ["member", { name: "Jordan Kim", initials: "JK", email: "jordan.kim@email.com", plan: "Premium", renews: "Expires 29 May", facility: "Alpha Fit Harlequins", visits: 11, points: 1860, status: "Expiring" }],
  ["member", { name: "Olivia Brown", initials: "OB", email: "olivia.b@email.com", plan: "Standard", renews: "Expired 02 May", facility: "GYMX Westlands", visits: 0, points: 980, status: "Expired" }],
  ["member", { name: "Mike Anderson", initials: "MA", email: "mike.a@email.com", plan: "Premium", renews: "Renews 18 Aug", facility: "GYMX Westlands", visits: 17, points: 3240, status: "Active" }],
  ["member", { name: "James Wilson", initials: "JW", email: "james.w@email.com", plan: "Standard", renews: "Paused", facility: "GYMX Kilimani", visits: 2, points: 410, status: "Paused" }],
  ["trainer", { name: "Rahul Verma", initials: "RV", speciality: "Strength & conditioning", rating: "4.9", sessions: 36, attendance: "92%", facilities: "Westlands · Kilimani", status: "Active" }],
  ["trainer", { name: "Emily Tran", initials: "ET", speciality: "Yoga & mobility", rating: "4.8", sessions: 32, attendance: "88%", facilities: "GYMX Kilimani", status: "Active" }],
  ["trainer", { name: "Jordan Kim", initials: "JK", speciality: "HIIT & metcon", rating: "4.7", sessions: 28, attendance: "85%", facilities: "Harlequins", status: "Active" }],
  ["trainer", { name: "Samantha Lee", initials: "SL", speciality: "Pilates & dance", rating: "4.6", sessions: 30, attendance: "82%", facilities: "Westlands", status: "Active" }],
  ["class", { name: "Strength Training", trainer: "Rahul Verma", facility: "GYMX Westlands", schedule: "Mon · Wed · Fri · 07:00 AM", capacity: 24, booked: 20, status: "Active" }],
  ["class", { name: "Yoga Flow", trainer: "Emily Tran", facility: "GYMX Kilimani", schedule: "Tue · Thu · 08:30 AM", capacity: 18, booked: 16, status: "Active" }],
  ["class", { name: "Zumba Dance", trainer: "Samantha Lee", facility: "GYMX Kilimani", schedule: "Mon · Wed · 09:00 AM", capacity: 22, booked: 18, status: "Active" }],
  ["class", { name: "HIIT Workout", trainer: "Jordan Kim", facility: "Alpha Fit Harlequins", schedule: "Tue · Fri · 06:30 AM", capacity: 20, booked: 15, status: "Active" }],
  ["class", { name: "Pilates", trainer: "Samantha Lee", facility: "GYMX Westlands", schedule: "Sat · 10:00 AM", capacity: 16, booked: 12, status: "Active" }],
  ["session", { name: "Functional Fitness", date: "Today", time: "05:30 PM", trainer: "Rahul Verma", facility: "GYMX Westlands", capacity: 20, members: 15, dropIns: 2, addOnPasses: 1, status: "Scheduled" }],
  ["session", { name: "Strength Training", date: "Today", time: "07:00 AM", trainer: "Rahul Verma", facility: "GYMX Westlands", capacity: 24, members: 18, dropIns: 1, addOnPasses: 1, status: "Scheduled" }],
  ["booking", { member: "Samantha Lee", initials: "SL", class: "Yoga Flow", facility: "GYMX Westlands", time: "08:30 AM", date: "Today", status: "Confirmed" }],
  ["booking", { member: "Conor McAllister", initials: "CM", class: "Strength Training", facility: "GYMX Kilimani", time: "07:00 AM", date: "Today", status: "Confirmed" }],
  ["booking", { member: "Emily Tran", initials: "ET", class: "Zumba Dance", facility: "GYMX Kilimani", time: "09:00 AM", date: "Today", status: "Pending" }],
  ["booking", { member: "Jordan Kim", initials: "JK", class: "HIIT Workout", facility: "Alpha Fit Harlequins", time: "06:30 AM", date: "Today", status: "Confirmed" }],
  ["booking", { member: "Olivia Brown", initials: "OB", class: "Pilates", facility: "GYMX Westlands", time: "10:00 AM", date: "Tomorrow", status: "Waitlist" }],
  ["booking", { member: "Samantha Lee", initials: "SL", class: "Functional Fitness", facility: "GYMX Westlands", time: "05:30 PM", date: "Today", status: "Confirmed", membership: "Unlimited Tier" }],
  ["booking", { member: "Emily Tran", initials: "ET", class: "Functional Fitness", facility: "GYMX Westlands", time: "05:30 PM", date: "Today", status: "Confirmed", membership: "Guest drop-in", dropIn: true, firstClass: true }],
  ["booking", { member: "Conor McAllister", initials: "CM", class: "Functional Fitness", facility: "GYMX Westlands", time: "05:30 PM", date: "Today", status: "Confirmed", membership: "10-Class Pack", addOnPass: true }],
  ["application", { member: "Alex Kiprop", email: "alex.kiprop@email.com", plan: "Unlimited Tier", facility: "GYMX Westlands", submitted: "Today · 04:52 PM", status: "Pending review", memberStatus: "Application submitted", kyc: "Pending", documents: [{ type: "National ID", filename: "alex-kiprop-id.pdf", status: "Uploaded" }, { type: "Proof of address", filename: "alex-address.pdf", status: "Uploaded" }], notes: "Documents uploaded from the member app." }],
  ["application", { member: "Mercy Wanjiku", email: "mercy.w@email.com", plan: "10-Class Pack", facility: "GYMX Westlands", submitted: "Today · 03:18 PM", status: "Correction requested", memberStatus: "Correction needed", kyc: "Needs correction", documents: [{ type: "National ID", filename: "mercy-id.pdf", status: "Uploaded" }, { type: "Proof of address", filename: "—", status: "Missing" }], notes: "Please upload a current proof of address." }],
  ["safety_note", { member: "Samantha Lee", memberRecordId: 0, alert: "Right shoulder", guidance: "Avoid overhead pressing; ask member before loading the shoulder.", visibility: "Coach safety summary", status: "Active" }],
  ["safety_note", { member: "Mercy Wanjiku", memberRecordId: 0, alert: "Lower back", guidance: "Use the coach-approved scaling option for hinging movements.", visibility: "Coach safety summary", status: "Active" }],
  ["wod", { title: "Tuesday · Functional Fitness", date: "Today", status: "Published", workout: "4 rounds · 400m run · 12 kettlebell swings · 10 burpees", standards: "Controlled swing to eye level; chest to floor on burpee.", scaling: "Run → 250m row · 16kg → 12kg kettlebell · step-back burpees", author: "Rahul Verma" }],
  ["cafe_order", { orderNumber: "104", pickup: "05:45 PM", session: "Post-HIIT", member: "Sarah Otieno", items: "1× Whey protein smoothie · peanut butter + banana", payment: "Paid in app", status: "New", memberStatus: "Order received" }],
  ["cafe_order", { orderNumber: "103", pickup: "05:15 PM", session: "After Strength Training", member: "Conor McAllister", items: "1× Recovery bowl · berries + yogurt", payment: "Paid in app", status: "Preparing", memberStatus: "Being prepared" }],
  ["checkin", { member: "Samantha Lee", facility: "GYMX Westlands", method: "QR code", time: "Today · 08:24 AM", result: "Allowed", reason: "Active Premium membership", memberFacingStatus: "Checked in" }],
  ["checkin", { member: "Olivia Brown", facility: "GYMX Westlands", method: "QR code", time: "Today · 06:48 AM", result: "Denied", reason: "Membership expired on 02 May", memberFacingStatus: "Entry denied" }],
  ["temporary_pass", { member: "Sarah Otieno", facility: "GYMX Westlands", passType: "Drop-in", expires: "Today · 11:59 PM", reason: "Paid day pass", status: "Active" }],
  ["workflow_event", { eventType: "check_in", entityType: "member", entityId: 1, summary: "Samantha Lee checked in at GYMX Westlands", actor: "Reception", visibility: "operations" }],
  ["workflow_event", { eventType: "order_status", entityType: "cafe_order", entityId: 1, summary: "Order #103 moved to preparing", actor: "Bar staff", visibility: "operations" }],
  ["membership", { name: "Premium Membership", access: "All facilities · unlimited", billing: "Monthly", price: "KES 12,000", members: 684, mrr: "KES 1,200,000", status: "Active" }],
  ["membership", { name: "Standard Membership", access: "Home facility · unlimited", billing: "Monthly", price: "KES 9,500", members: 412, mrr: "KES 950,000", status: "Active" }],
  ["membership", { name: "Off-Peak Membership", access: "Weekdays before 16:00", billing: "Monthly", price: "KES 6,500", members: 148, mrr: "KES 180,000", status: "Active" }],
  ["pass", { name: "10 Class Pass", detail: "10 classes · all facilities", price: "KES 9,500", status: "ACTIVE", sold: 84, revenue: "KES 240,000" }],
  ["pass", { name: "5 Class Pass", detail: "5 classes · all facilities", price: "KES 5,000", status: "ACTIVE", sold: 126, revenue: "KES 180,000" }],
  ["pass", { name: "Trial Pass", detail: "3 classes · new members", price: "Free", status: "ACTIVE", sold: 218, revenue: "KES 0" }],
  ["program", { name: "12 Week Strength Builder", detail: "3 sessions per week · 12 weeks", members: 94, status: "Active" }],
  ["program", { name: "Summer Mobility Block", detail: "2 sessions per week · 8 weeks", members: 68, status: "Active" }],
  ["package", { name: "Summer Shred Special", window: "01 Jun – 31 Aug 2025", price: "KES 25,000", was: "KES 30,000", discount: "20% off", sold: 42 }],
  ["package", { name: "New Member Starter", window: "Always on", price: "KES 8,000", was: "KES 9,500", discount: "15% off", sold: 76 }],
  ["transaction", { id: "TXN-10428", member: "Samantha Lee", type: "Membership", amount: "KES 12,000", method: "M-Pesa", date: "Today", status: "Paid" }],
  ["transaction", { id: "TXN-10427", member: "Conor McAllister", type: "Class pass", amount: "KES 9,500", method: "M-Pesa", date: "Today", status: "Paid" }],
  ["transaction", { id: "TXN-10426", member: "Emily Tran", type: "Store", amount: "KES 2,400", method: "M-Pesa", date: "Yesterday", status: "Paid" }],
  ["access", { member: "Samantha Lee", facility: "GYMX Westlands", event: "Door unlock · Main entrance", time: "08:24 AM", result: "Granted" }],
  ["access", { member: "Conor McAllister", facility: "GYMX Kilimani", event: "Door unlock · Turnstile 2", time: "07:02 AM", result: "Granted" }],
  ["access", { member: "Olivia Brown", facility: "GYMX Westlands", event: "Door unlock · Main entrance", time: "06:48 AM", result: "Denied" }],
  ["notification", { title: "Membership renewal reminder", audience: "Expiring members", sent: "Today · 09:00", status: "Delivered", opens: "78%" }],
  ["notification", { title: "Summer Shred is live", audience: "All members", sent: "Yesterday · 12:30", status: "Delivered", opens: "64%" }],
  ["reward", { name: "First 10 visits", detail: "10 visits to any facility", price: "250 points", members: 412, status: "Active" }],
  ["reward", { name: "Bring a friend", detail: "Referral reward", price: "500 points", members: 188, status: "Active" }],
  ["staff", { name: "Rohit Sharma", detail: "Super Admin · All facilities", price: "Full access", members: 0, status: "Active" }],
  ["staff", { name: "Maya Carter", detail: "Facility Admin · GYMX Westlands", price: "Operations access", members: 0, status: "Active" }],
];

export async function ensureGymData(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS gym_records (id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, kind text NOT NULL, payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS gym_admin_users (id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, email text NOT NULL UNIQUE, name text NOT NULL, role text NOT NULL DEFAULT 'admin', password_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS gym_admin_sessions (id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, token_hash text NOT NULL UNIQUE, admin_id integer NOT NULL REFERENCES gym_admin_users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
  `);
  const admin = await pool.query("SELECT id FROM gym_admin_users WHERE email = $1", [process.env.GYMX_ADMIN_EMAIL ?? "rohit@gymx.com"]);
  const configuredPassword = process.env.GYMX_ADMIN_PASSWORD;
  if (!admin.rowCount && (configuredPassword || process.env.NODE_ENV !== "production")) {
    await pool.query(
      "INSERT INTO gym_admin_users (email, name, role, password_hash) VALUES ($1, $2, $3, $4)",
      [process.env.GYMX_ADMIN_EMAIL ?? "rohit@gymx.com", process.env.GYMX_ADMIN_NAME ?? "Rohit Sharma", "admin", hashPassword(configuredPassword ?? "passwordhere")],
    );
  }
  if (process.env.NODE_ENV !== "production") {
    const staffUsers = [
      ["brenda@gymx.com", "Brenda Njoroge", "reception"],
      ["elijah@gymx.com", "Elijah Ongeri", "coach"],
      ["sarah.bar@gymx.com", "Sarah Otieno", "bar"],
      ["wouter@gymx.com", "Wouter Visser", "manager"],
    ];
    for (const [email, name, role] of staffUsers) {
      const exists = await pool.query("SELECT 1 FROM gym_admin_users WHERE email = $1", [email]);
      if (!exists.rowCount) {
        await pool.query("INSERT INTO gym_admin_users (email, name, role, password_hash) VALUES ($1, $2, $3, $4)", [email, name, role, hashPassword("passwordhere")]);
      }
    }
  }
  for (const [kind, payload] of seedRecords) {
    const exists = await pool.query("SELECT 1 FROM gym_records WHERE kind = $1 LIMIT 1", [kind]);
    if (!exists.rowCount) await pool.query("INSERT INTO gym_records (kind, payload) VALUES ($1, $2)", [kind, payload]);
  }
  const coachAssignment = await pool.query("SELECT 1 FROM gym_records WHERE kind = 'staff' AND lower(payload->>'email') = lower($1) LIMIT 1", ["elijah@gymx.com"]);
  if (!coachAssignment.rowCount) {
    await pool.query("INSERT INTO gym_records (kind, payload) VALUES ('staff', $1)", [{ name: "Elijah Ongeri", email: "elijah@gymx.com", detail: "Coach · GYMX Westlands", facilities: ["GYMX Westlands"], status: "Active" }]);
  }
  const functionalRoster = [
    { member: "Samantha Lee", initials: "SL", class: "Functional Fitness", facility: "GYMX Westlands", time: "05:30 PM", date: "Today", status: "Confirmed", membership: "Unlimited Tier" },
    { member: "Emily Tran", initials: "ET", class: "Functional Fitness", facility: "GYMX Westlands", time: "05:30 PM", date: "Today", status: "Confirmed", membership: "Guest drop-in", dropIn: true, firstClass: true },
    { member: "Conor McAllister", initials: "CM", class: "Functional Fitness", facility: "GYMX Westlands", time: "05:30 PM", date: "Today", status: "Confirmed", membership: "10-Class Pack", addOnPass: true },
  ];
  for (const booking of functionalRoster) {
    const exists = await pool.query("SELECT 1 FROM gym_records WHERE kind = 'booking' AND lower(payload->>'member') = lower($1) AND payload->>'class' = $2 AND payload->>'time' = $3 LIMIT 1", [booking.member, booking.class, booking.time]);
    if (!exists.rowCount) {
      const member = await pool.query("SELECT id FROM gym_records WHERE kind = 'member' AND lower(payload->>'name') = lower($1) LIMIT 1", [booking.member]);
      await pool.query("INSERT INTO gym_records (kind, payload) VALUES ('booking', $1)", [{ ...booking, memberRecordId: member.rows[0]?.id }]);
    }
  }

  const bookings = await pool.query("SELECT id, payload FROM gym_records WHERE kind = 'booking'");
  for (const booking of bookings.rows) {
    if (booking.payload.memberRecordId && booking.payload.classRecordId) continue;
    const member = await pool.query("SELECT id FROM gym_records WHERE kind = 'member' AND payload->>'name' = $1 LIMIT 1", [booking.payload.member]);
    const classRecord = await pool.query("SELECT id, payload FROM gym_records WHERE kind = 'class' AND payload->>'name' = $1 LIMIT 1", [booking.payload.class]);
    if (member.rows[0] && classRecord.rows[0]) {
      const classPayload = classRecord.rows[0].payload;
      await pool.query(
        "UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE id = $2",
        [{ memberRecordId: member.rows[0].id, classRecordId: classRecord.rows[0].id, trainer: classPayload.trainer, facility: classPayload.facility }, booking.id],
      );
    }
  }
  const sessions = await pool.query("SELECT id, payload FROM gym_records WHERE kind = 'session'");
  for (const session of sessions.rows) {
    const roster = await pool.query("SELECT id, payload FROM gym_records WHERE kind = 'booking' AND payload->>'class' = $1 AND payload->>'time' = $2 AND payload->>'date' = $3", [session.payload.name, session.payload.time, session.payload.date]);
    for (const booking of roster.rows) {
      if (!booking.payload.sessionRecordId) {
        await pool.query("UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE id = $2", [{ sessionRecordId: session.id }, booking.id]);
      }
    }
    const members = roster.rows.filter((booking) => booking.payload.dropIn !== true).length;
    const dropIns = roster.rows.filter((booking) => booking.payload.dropIn === true).length;
    const addOnPasses = roster.rows.filter((booking) => booking.payload.addOnPass === true).length;
    await pool.query("UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE id = $2", [{ members, dropIns, addOnPasses, booked: roster.rowCount }, session.id]);
  }
  const safetyNotes = await pool.query("SELECT id, payload FROM gym_records WHERE kind = 'safety_note'");
  for (const note of safetyNotes.rows) {
    const member = await pool.query("SELECT id FROM gym_records WHERE kind = 'member' AND lower(payload->>'name') = lower($1) LIMIT 1", [note.payload.member]);
    if (member.rows[0] && note.payload.memberRecordId !== member.rows[0].id) {
      await pool.query("UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE id = $2", [{ memberRecordId: member.rows[0].id }, note.id]);
    }
  }
  const temporaryPasses = await pool.query("SELECT id, payload FROM gym_records WHERE kind = 'temporary_pass'");
  for (const pass of temporaryPasses.rows) {
    const member = await pool.query("SELECT id FROM gym_records WHERE kind = 'member' AND lower(payload->>'name') = lower($1) LIMIT 1", [pass.payload.member]);
    const expiresAt = pass.payload.expiresAt ?? new Date(new Date().setHours(23, 59, 59, 999)).toISOString();
    await pool.query("UPDATE gym_records SET payload = payload || $1::jsonb, updated_at = now() WHERE id = $2", [{ memberRecordId: member.rows[0]?.id, expiresAt }, pass.id]);
  }
}