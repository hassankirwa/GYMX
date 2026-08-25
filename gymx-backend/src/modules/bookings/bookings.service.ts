import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq, sql } from "drizzle-orm";
import { newId } from "../../common/crypto";
import { DrizzleService } from "../../database/drizzle.service";
import { bookings, classSessions, classTemplates, facilities, members, payments } from "../../database/schema";
import { QueueService } from "../queue/queue.service";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { NotificationsService } from "../notifications/notifications.service";

@Injectable()
export class BookingsService {
  constructor(
    private readonly drizzle: DrizzleService,
    private readonly queue: QueueService,
    private readonly realtime: RealtimeGateway,
    private readonly notifications: NotificationsService,
  ) {}

  async list() {
    const rows = await this.drizzle.db.select().from(bookings);
    const memberRows = await this.drizzle.db.select().from(members);
    const classRows = await this.drizzle.db.select().from(classTemplates);
    const sessionRows = await this.drizzle.db.select().from(classSessions);
    const facilityRows = await this.drizzle.db.select().from(facilities);
    return rows.map((row) => {
      const session = sessionRows.find((item) => item.id === row.sessionId);
      return {
        id: row.id,
        kind: "booking",
        member: memberRows.find((item) => item.id === row.memberId)?.name ?? "",
        memberId: row.memberId,
        class: classRows.find((item) => item.id === row.classId)?.name ?? "",
        classId: row.classId,
        sessionId: row.sessionId,
        facility: facilityRows.find((item) => item.id === row.facilityId)?.name ?? "",
        date: session?.date,
        time: session?.time,
        status: row.status,
        dropIn: row.dropIn === "true",
        addOnPass: row.addOnPass === "true",
      };
    });
  }

  async createStaff(body: Record<string, unknown>) {
    const member = await this.findMember(body.member ?? body.memberId);
    const cls = await this.findClass(body.class ?? body.classId);
    if (!member || !cls) throw new NotFoundException("Choose an existing client and class before creating a booking.");
    const session = await this.findOrCreateSession(cls, String(body.date ?? "Today"), String(body.time ?? "Scheduled"));
    return this.reserve(member.id, session.id, { dropIn: Boolean(body.dropIn), addOnPass: Boolean(body.addOnPass) });
  }

  async reserve(memberId: string, sessionId: string, extras: { dropIn?: boolean; addOnPass?: boolean; payment?: { title?: string; clubName?: string; amount?: string } } = {}) {
    return this.drizzle.db.transaction(async (tx) => {
      const [session] = await tx.select().from(classSessions).where(eq(classSessions.id, sessionId));
      if (!session) throw new NotFoundException("This class is not published by a connected gym.");
      const [existing] = await tx.select().from(bookings).where(and(eq(bookings.memberId, memberId), eq(bookings.sessionId, sessionId)));
      if (existing) {
        return { status: "confirmed" as const, message: "This reservation is already confirmed.", booking: existing, remainingSpots: session.remainingSpots };
      }
      const [updated] = await tx
        .update(classSessions)
        .set({ remainingSpots: sql`${classSessions.remainingSpots} - 1`, updatedAt: new Date() })
        .where(and(eq(classSessions.id, sessionId), sql`${classSessions.remainingSpots} > 0`))
        .returning();
      if (!updated) throw new ConflictException("This session is already at capacity.");
      const booking = {
        id: newId(),
        memberId,
        classId: session.classId,
        sessionId,
        facilityId: session.facilityId,
        status: "Confirmed",
        dropIn: extras.dropIn ? "true" : "false",
        addOnPass: extras.addOnPass ? "true" : "false",
      };
      await tx.insert(bookings).values(booking);
      await tx.update(classTemplates).set({ booked: sql`${classTemplates.booked} + 1` }).where(eq(classTemplates.id, session.classId));
      if (extras.payment?.title && extras.payment.clubName && extras.payment.amount) {
        await tx.insert(payments).values({
          id: newId(),
          memberId,
          title: extras.payment.title,
          clubName: extras.payment.clubName,
          amount: extras.payment.amount,
          status: "paid",
          kind: "class",
        });
      }
      return { status: "confirmed" as const, message: "Your reservation is confirmed.", booking, remainingSpots: updated.remainingSpots };
    }).then(async (result) => {
      await this.queue.enqueue("BookingCreated", { bookingId: result.booking.id, sessionId, memberId });
      this.realtime.emitFacility("coach", result.booking.facilityId, "booking.created", result);
      this.realtime.emitFacility("frontdesk", result.booking.facilityId, "booking.created", result);
      await this.notifications.sendEmail("ops@gymx.test", "Booking created", `Booking ${result.booking.id}`);
      return result;
    });
  }

  async cancel(bookingId: string, memberId?: string) {
    return this.drizzle.db.transaction(async (tx) => {
      const [booking] = await tx.select().from(bookings).where(eq(bookings.id, bookingId));
      if (!booking || (memberId && booking.memberId !== memberId)) throw new NotFoundException("This reservation was not found.");
      await tx.delete(bookings).where(eq(bookings.id, bookingId));
      const [session] = await tx
        .update(classSessions)
        .set({ remainingSpots: sql`${classSessions.remainingSpots} + 1`, updatedAt: new Date() })
        .where(eq(classSessions.id, booking.sessionId))
        .returning();
      return { status: "cancelled" as const, message: "Your reservation was cancelled.", remainingSpots: session?.remainingSpots ?? 0, classId: booking.classId, sessionId: booking.sessionId };
    });
  }

  async markAttendance(id: string, status: string, actor: string) {
    if (!["Present", "No-show", "Cancelled"].includes(status)) throw new ConflictException("Attendance must be Present, No-show, or Cancelled.");
    const [booking] = await this.drizzle.db.select().from(bookings).where(eq(bookings.id, id));
    if (!booking) throw new NotFoundException("Roster booking not found.");
    const [updated] = await this.drizzle.db.update(bookings).set({ status, updatedAt: new Date() }).where(eq(bookings.id, id)).returning();
    if (status === "Present") {
      await this.drizzle.db.update(members).set({ visits: sql`${members.visits} + 1`, updatedAt: new Date() }).where(eq(members.id, booking.memberId));
    }
    await this.queue.enqueue("SendNotification", { type: "attendance", bookingId: id, actor, status });
    return { ...updated, member: (await this.drizzle.db.select().from(members).where(eq(members.id, booking.memberId)))[0]?.name };
  }

  private async findMember(value: unknown) {
    const key = String(value ?? "");
    const [byId] = await this.drizzle.db.select().from(members).where(eq(members.id, key));
    if (byId) return byId;
    const rows = await this.drizzle.db.select().from(members);
    return rows.find((row) => row.name.toLowerCase() === key.toLowerCase()) ?? null;
  }

  private async findClass(value: unknown) {
    const key = String(value ?? "");
    const [byId] = await this.drizzle.db.select().from(classTemplates).where(eq(classTemplates.id, key));
    if (byId) return byId;
    const rows = await this.drizzle.db.select().from(classTemplates);
    return rows.find((row) => row.name.toLowerCase() === key.toLowerCase()) ?? null;
  }

  private async findOrCreateSession(cls: typeof classTemplates.$inferSelect, date: string, time: string) {
    const rows = await this.drizzle.db.select().from(classSessions);
    const existing = rows.find((row) => row.classId === cls.id && row.date === date && row.time === time && row.facilityId === cls.facilityId);
    if (existing) return existing;
    const [created] = await this.drizzle.db.insert(classSessions).values({
      id: newId(),
      classId: cls.id,
      facilityId: cls.facilityId ?? "",
      trainerId: cls.trainerId,
      name: cls.name,
      date,
      time,
      capacity: cls.capacity,
      remainingSpots: cls.capacity,
      status: "Scheduled",
    }).returning();
    return created;
  }
}
