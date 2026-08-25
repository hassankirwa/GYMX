import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { CurrentUser } from "../../common/current-user.decorator";
import { newId } from "../../common/crypto";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import { Roles } from "../../common/roles.decorator";
import { RolesGuard } from "../../common/roles.guard";
import type { AuthUser } from "../../common/types";
import { DrizzleService } from "../../database/drizzle.service";
import {
  bookings,
  cafeOrders,
  checkIns,
  classSessions,
  facilities,
  members,
  membershipApplications,
  safetyNotes,
  staffFacilityAssignments,
  temporaryPasses,
  wods,
  workflowEvents,
} from "../../database/schema";
import { BookingsModule } from "../bookings/bookings.module";
import { BookingsService } from "../bookings/bookings.service";
import { NotificationsService } from "../notifications/notifications.service";
import { QueueService } from "../queue/queue.service";
import { RealtimeGateway } from "../realtime/realtime.gateway";

@Injectable()
export class WorkflowsService {
  constructor(
    private readonly drizzle: DrizzleService,
    private readonly bookings: BookingsService,
    private readonly queue: QueueService,
    private readonly realtime: RealtimeGateway,
    private readonly notifications: NotificationsService,
  ) {}

  async log(user: AuthUser, eventType: string, entityType: string, entityId: string, summary: string, metadata: Record<string, unknown> = {}) {
    await this.drizzle.db.insert(workflowEvents).values({
      id: newId(),
      eventType,
      entityType,
      entityId,
      summary,
      actor: `${user.name} · ${user.role ?? user.type}`,
      metadata,
    });
  }

  async frontdesk() {
    const [memberRows, checkinRows, passRows, applicationRows] = await Promise.all([
      this.drizzle.db.select().from(members),
      this.drizzle.db.select().from(checkIns),
      this.drizzle.db.select().from(temporaryPasses),
      this.drizzle.db.select().from(membershipApplications),
    ]);
    return {
      gate: { status: "Online", lastHeartbeat: "Just now", mode: "Simulation only · no hardware connected" },
      members: memberRows,
      checkIns: checkinRows.slice(0, 30),
      passes: passRows.slice(0, 30),
      pendingApplications: applicationRows.filter((item) => ["Pending review", "Correction requested"].includes(item.status)),
    };
  }

  async checkIn(user: AuthUser, body: Record<string, unknown>) {
    const identifier = String(body.memberId ?? body.memberName ?? body.qrCode ?? "").trim();
    const memberRows = await this.drizzle.db.select().from(members);
    const member = memberRows.find((item) => item.id === identifier || item.name.toLowerCase() === identifier.toLowerCase() || item.email === identifier.toLowerCase());
    if (!member) throw new NotFoundException("No member matched that QR code or search.");
    const passRows = await this.drizzle.db.select().from(temporaryPasses);
    const activePass = passRows.find((item) => item.memberId === member.id && item.status === "Active" && item.expiresAt > new Date());
    const eligible = member.status === "Active" || Boolean(activePass);
    const override = body.override === true;
    const allowed = eligible || override;
    const reason = eligible ? (activePass ? "Active temporary pass" : `Active ${member.plan} membership`) : `Membership ${member.status.toLowerCase()}. Reception override required.`;
    const [inserted] = await this.drizzle.db.insert(checkIns).values({
      id: newId(),
      memberId: member.id,
      facilityId: body.facilityId ? String(body.facilityId) : member.facilityId,
      method: body.qrCode ? "QR code" : "Manual lookup",
      result: allowed ? "Allowed" : "Denied",
      reason,
      override: override ? "true" : "false",
    }).returning();
    await this.log(user, "check_in", "member", member.id, `${member.name} ${allowed ? "was allowed into" : "was denied entry at"} facility`, { result: inserted.result });
    this.realtime.emitFacility("frontdesk", inserted.facilityId ?? "all", "checkin.created", inserted);
    return { ...inserted, member: member.name, eligible, allowed, denialReason: allowed ? null : reason };
  }

  async issuePass(user: AuthUser, body: Record<string, unknown>) {
    const memberRows = await this.drizzle.db.select().from(members);
    const member = memberRows.find((item) => item.name === body.member || item.id === body.memberId);
    if (!member) throw new NotFoundException("Temporary passes can only be issued to an existing member.");
    const expiresAt = new Date();
    expiresAt.setHours(23, 59, 59, 999);
    const [pass] = await this.drizzle.db.insert(temporaryPasses).values({
      id: newId(),
      memberId: member.id,
      facilityId: member.facilityId,
      passType: String(body.passType ?? "Drop-in"),
      reason: String(body.reason ?? "Front desk exception"),
      expiresAt,
    }).returning();
    await this.log(user, "temporary_pass_issued", "temporary_pass", pass.id, `Temporary ${pass.passType} issued to ${member.name}`);
    return { ...pass, member: member.name };
  }

  async applications() {
    return this.drizzle.db.select().from(membershipApplications);
  }

  async reviewApplication(user: AuthUser, id: string, action: string, note?: string) {
    const next: Record<string, { status: string; memberStatus: string; kyc: string }> = {
      approve: { status: "Approved", memberStatus: "Active", kyc: "Verified" },
      reject: { status: "Rejected", memberStatus: "Application declined", kyc: "Rejected" },
      correction: { status: "Correction requested", memberStatus: "Correction needed", kyc: "Needs correction" },
    };
    const mapped = next[action];
    if (!mapped) throw new NotFoundException("Choose approve, reject, or request correction.");
    const [current] = await this.drizzle.db.select().from(membershipApplications).where(eq(membershipApplications.id, id));
    if (!current) throw new NotFoundException("Membership application not found.");
    if (!["Pending review", "Correction requested"].includes(current.status)) {
      throw new NotFoundException(`This application is already ${current.status.toLowerCase()} and cannot be reviewed again.`);
    }
    let memberId = current.memberId;
    if (action === "approve") {
      const existing = (await this.drizzle.db.select().from(members)).find((item) => item.email.toLowerCase() === current.email.toLowerCase());
      if (existing) {
        memberId = existing.id;
        await this.drizzle.db.update(members).set({ status: "Active", plan: current.plan, facilityId: current.facilityId, updatedAt: new Date() }).where(eq(members.id, existing.id));
      } else {
        const created = await this.drizzle.db.insert(members).values({
          id: newId(),
          name: current.memberName,
          email: current.email,
          plan: current.plan,
          facilityId: current.facilityId,
          status: "Active",
        }).returning();
        memberId = created[0].id;
      }
    }
    const [updated] = await this.drizzle.db.update(membershipApplications).set({
      ...mapped,
      memberId,
      notes: note ?? current.notes,
      updatedAt: new Date(),
    }).where(eq(membershipApplications.id, id)).returning();
    await this.log(user, "application_review", "application", id, `${current.memberName} application ${mapped.status.toLowerCase()}`, { action });
    await this.queue.enqueue("ApplicationSubmitted", { applicationId: id, action });
    return { ...updated, member: current.memberName };
  }

  async coach(user: AuthUser) {
    let facilityIds = user.facilityIds ?? [];
    if (user.role === "coach" || user.role === "trainer") {
      const assigned = await this.drizzle.db.select().from(staffFacilityAssignments);
      facilityIds = assigned.filter((item) => item.staffId === user.id).map((item) => item.facilityId);
      if (facilityIds.length === 0) throw new NotFoundException("No facility assignments are configured for this coach.");
    }
    const [sessionRows, bookingRows, safetyRows, memberRows, facilityRows] = await Promise.all([
      this.drizzle.db.select().from(classSessions),
      this.drizzle.db.select().from(bookings),
      this.drizzle.db.select().from(safetyNotes),
      this.drizzle.db.select().from(members),
      this.drizzle.db.select().from(facilities),
    ]);
    const scoped = sessionRows.filter((session) => !facilityIds.length || facilityIds.includes(session.facilityId));
    return {
      sessions: scoped.map((session) => {
        const roster = bookingRows.filter((item) => item.sessionId === session.id);
        const active = roster.filter((item) => !["Cancelled", "No-show"].includes(item.status));
        return {
          ...session,
          facility: facilityRows.find((item) => item.id === session.facilityId)?.name,
          booked: active.length,
          members: active.filter((item) => item.dropIn !== "true").length,
          dropIns: active.filter((item) => item.dropIn === "true").length,
          addOnPasses: active.filter((item) => item.addOnPass === "true").length,
          roster: roster.map((booking) => {
            const member = memberRows.find((item) => item.id === booking.memberId);
            const note = safetyRows.find((item) => item.memberId === booking.memberId && item.status === "Active");
            return { ...booking, member: member?.name, safety: note ? { alert: note.alert, guidance: note.guidance } : null };
          }),
        };
      }),
    };
  }

  async programming() {
    return this.drizzle.db.select().from(wods);
  }

  async publishWod(user: AuthUser, body: Record<string, unknown>) {
    if (!String(body.title ?? "").trim() || !String(body.workout ?? "").trim()) {
      throw new NotFoundException("Add a title and workout before publishing.");
    }
    const [wod] = await this.drizzle.db.insert(wods).values({
      id: newId(),
      title: String(body.title),
      date: String(body.date ?? "Today"),
      workout: String(body.workout),
      standards: String(body.standards ?? ""),
      scaling: String(body.scaling ?? ""),
      author: `${user.name} · ${user.role}`,
      content: { standards: body.standards, scaling: body.scaling },
    }).returning();
    await this.log(user, "wod_published", "wod", wod.id, `${wod.title} published to member experience`);
    await this.queue.enqueue("WodPublished", { wodId: wod.id });
    await this.notifications.sendEmail("members@gymx.test", "New WOD", wod.title);
    return wod;
  }

  async cafe() {
    return this.drizzle.db.select().from(cafeOrders);
  }

  async updateCafe(user: AuthUser, id: string, status: string) {
    const allowed = ["New", "Preparing", "Ready", "Collected", "Cancelled"];
    if (!allowed.includes(status)) throw new NotFoundException("Choose a valid order status.");
    const [current] = await this.drizzle.db.select().from(cafeOrders).where(eq(cafeOrders.id, id));
    if (!current) throw new NotFoundException("Café order not found.");
    const transitions: Record<string, string[]> = { New: ["Preparing", "Cancelled"], Preparing: ["Ready", "Cancelled"], Ready: ["Collected"], Collected: [], Cancelled: [] };
    if (!transitions[current.status]?.includes(status)) throw new NotFoundException(`Order cannot move from ${current.status} to ${status}.`);
    const memberStatus = status === "Ready" ? "Ready for pickup" : status === "Preparing" ? "Being prepared" : status;
    const [updated] = await this.drizzle.db.update(cafeOrders).set({
      status,
      memberStatus,
      updatedAt: new Date(),
    }).where(eq(cafeOrders.id, id)).returning();
    await this.log(user, "order_status", "cafe_order", id, `Order #${current.orderNumber} moved to ${status}`, { from: current.status, to: status });
    this.realtime.emitFacility("cafe", "all", "cafe.updated", updated);
    if (status === "Ready") await this.notifications.sendSms("member", `Order #${current.orderNumber} is ready for pickup.`);
    return updated;
  }

  async audit(since?: string) {
    const rows = await this.drizzle.db.select().from(workflowEvents);
    return since ? rows.filter((item) => item.createdAt > new Date(since)) : rows.slice(0, 100);
  }

  markAttendance(user: AuthUser, id: string, status: string) {
    return this.bookings.markAttendance(id, status, user.name);
  }
}

@Controller("workflows")
@UseGuards(JwtAuthGuard, RolesGuard)
export class WorkflowsController {
  constructor(private readonly workflows: WorkflowsService) {}

  @Get("frontdesk")
  @Roles("admin", "manager", "reception")
  frontdesk() { return this.workflows.frontdesk(); }

  @Post("checkins")
  @Roles("admin", "manager", "reception")
  checkIn(@CurrentUser() user: AuthUser, @Body() body: Record<string, unknown>) { return this.workflows.checkIn(user, body); }

  @Post("temporary-passes")
  @Roles("admin", "manager", "reception")
  pass(@CurrentUser() user: AuthUser, @Body() body: Record<string, unknown>) { return this.workflows.issuePass(user, body); }

  @Get("applications")
  @Roles("admin", "manager", "reception")
  applications() { return this.workflows.applications(); }

  @Post("applications/:id/review")
  @Roles("admin", "manager", "reception")
  review(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.workflows.reviewApplication(user, id, String(body.action), body.note ? String(body.note) : undefined);
  }

  @Get("coach")
  @Roles("admin", "manager", "coach", "trainer")
  coach(@CurrentUser() user: AuthUser) { return this.workflows.coach(user); }

  @Post("attendance/:id")
  @Roles("admin", "manager", "coach", "trainer")
  attendance(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.workflows.markAttendance(user, id, String(body.status));
  }

  @Get("wods")
  @Roles("admin", "manager", "coach", "trainer")
  wods() { return this.workflows.programming(); }

  @Post("wods")
  @Roles("admin", "manager", "coach", "trainer")
  publish(@CurrentUser() user: AuthUser, @Body() body: Record<string, unknown>) { return this.workflows.publishWod(user, body); }

  @Get("cafe-orders")
  @Roles("admin", "manager", "bar", "barista")
  cafe() { return this.workflows.cafe(); }

  @Patch("cafe-orders/:id")
  @Roles("admin", "manager", "bar", "barista")
  cafeStatus(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.workflows.updateCafe(user, id, String(body.status));
  }

  @Get("events")
  @Roles("admin", "manager")
  audit(@Query("since") since?: string) { return this.workflows.audit(since); }
}

@Module({
  imports: [BookingsModule],
  controllers: [WorkflowsController],
  providers: [WorkflowsService],
})
export class WorkflowsModule {}
