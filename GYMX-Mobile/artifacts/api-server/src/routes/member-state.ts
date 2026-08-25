import { and, desc, eq, gt, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CancelMemberBookingQueryParams,
  CancelMemberBookingResponse,
  CreateMemberBookingBody,
  CreateMemberBookingResponse,
  CreateMemberMembershipBody,
  CreateMemberMembershipResponse,
  GetMemberStateQueryParams,
  GetMemberStateResponse,
} from "@workspace/api-zod";
import {
  db,
  gymClassAvailabilityTable,
  memberBookingsTable,
  memberMembershipsTable,
  memberPaymentsTable,
} from "@workspace/db";
import { nextBillingLabel, publishedClasses } from "../lib/gym-catalog";

const router: IRouter = Router();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidMemberEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function ensurePublishedClassAvailability(): Promise<void> {
  await db
    .insert(gymClassAvailabilityTable)
    .values(publishedClasses.map((item) => ({ ...item })))
    .onConflictDoNothing();
}

async function getAvailability(classId: string) {
  const [availability] = await db
    .select()
    .from(gymClassAvailabilityTable)
    .where(eq(gymClassAvailabilityTable.classId, classId));
  return availability;
}

function isUniqueConstraintError(error: unknown): boolean {
  let current = error;
  while (current && typeof current === "object") {
    if ("code" in current && current.code === "23505") return true;
    current = "cause" in current ? current.cause : null;
  }
  return false;
}

async function getMemberState(email: string) {
  await ensurePublishedClassAvailability();
  const [availability, bookings, memberships, payments] = await Promise.all([
    db.select().from(gymClassAvailabilityTable).orderBy(gymClassAvailabilityTable.classId),
    db
      .select()
      .from(memberBookingsTable)
      .where(eq(memberBookingsTable.memberEmail, email))
      .orderBy(desc(memberBookingsTable.bookedAt)),
    db
      .select()
      .from(memberMembershipsTable)
      .where(eq(memberMembershipsTable.memberEmail, email))
      .orderBy(desc(memberMembershipsTable.purchasedAt)),
    db
      .select()
      .from(memberPaymentsTable)
      .where(eq(memberPaymentsTable.memberEmail, email))
      .orderBy(desc(memberPaymentsTable.createdAt)),
  ]);

  return GetMemberStateResponse.parse({
    syncedAt: new Date(),
    availability: availability.map((item) => ({
      classId: item.classId,
      clubId: item.clubId,
      availableSpots: item.availableSpots,
      updatedAt: item.updatedAt,
    })),
    bookings: bookings.map((item) => ({
      id: item.id,
      classId: item.classId,
      clubId: item.clubId,
      bookedAt: item.bookedAt,
    })),
    memberships: memberships.map((item) => ({
      id: item.id,
      clubId: item.clubId,
      planId: item.planId,
      tier: item.tier,
      status: item.status,
      purchasedAt: item.purchasedAt,
      nextBilling: item.nextBilling,
    })),
    payments: payments.map((item) => ({
      id: item.id,
      title: item.title,
      clubName: item.clubName,
      amount: item.amount,
      status: item.status,
      createdAt: item.createdAt,
      kind: item.kind,
    })),
  });
}

router.get("/member-state", async (req, res): Promise<void> => {
  const parsed = GetMemberStateQueryParams.safeParse(req.query);
  if (!parsed.success || !isValidMemberEmail(parsed.success ? parsed.data.email : "")) {
    req.log.warn("Rejected member-state request with invalid email");
    res.status(400).json({ error: "A valid member email is required." });
    return;
  }

  const state = await getMemberState(normalizeEmail(parsed.data.email));
  res.json(state);
});

router.post("/member-state/bookings", async (req, res): Promise<void> => {
  const parsed = CreateMemberBookingBody.safeParse(req.body);
  if (!parsed.success || !isValidMemberEmail(parsed.success ? parsed.data.email : "")) {
    req.log.warn("Rejected class booking with invalid input");
    res.status(400).json({ error: "A valid member email and class are required." });
    return;
  }

  const input = { ...parsed.data, email: normalizeEmail(parsed.data.email) };
  await ensurePublishedClassAvailability();
  const now = new Date();
  let outcome: {
    httpStatus: number;
    body: { error: string } | ReturnType<typeof CreateMemberBookingResponse.parse>;
  };
  try {
    outcome = await db.transaction(async (tx) => {
    const [availability] = await tx
      .select()
      .from(gymClassAvailabilityTable)
      .where(eq(gymClassAvailabilityTable.classId, input.classId));
    if (!availability) return { httpStatus: 400, body: { error: "This class is not published by a connected gym." } };

    const [existingBooking] = await tx
      .select()
      .from(memberBookingsTable)
      .where(and(eq(memberBookingsTable.memberEmail, input.email), eq(memberBookingsTable.classId, input.classId)));
    if (existingBooking) {
      return {
        httpStatus: 200,
        body: CreateMemberBookingResponse.parse({
          status: "confirmed",
          message: "This reservation is already confirmed with the gym.",
          classId: availability.classId,
          clubId: availability.clubId,
          availableSpots: availability.availableSpots,
          booking: existingBooking,
        }),
      };
    }

    const [updatedAvailability] = await tx
      .update(gymClassAvailabilityTable)
      .set({
        availableSpots: sql`${gymClassAvailabilityTable.availableSpots} - 1`,
        updatedAt: now,
      })
      .where(and(eq(gymClassAvailabilityTable.classId, input.classId), gt(gymClassAvailabilityTable.availableSpots, 0)))
      .returning();

    if (!updatedAvailability) {
      const [latestAvailability] = await tx
        .select()
        .from(gymClassAvailabilityTable)
        .where(eq(gymClassAvailabilityTable.classId, input.classId));
      return {
        httpStatus: 409,
        body: CreateMemberBookingResponse.parse({
          status: "unavailable",
          message: "The publishing gym no longer has a space in this class.",
          classId: availability.classId,
          clubId: availability.clubId,
          availableSpots: latestAvailability?.availableSpots ?? 0,
          booking: null,
        }),
      };
    }

    const booking = {
      id: `booking-${crypto.randomUUID()}`,
      memberEmail: input.email,
      classId: updatedAvailability.classId,
      clubId: updatedAvailability.clubId,
      bookedAt: now,
    };
    await tx.insert(memberBookingsTable).values(booking);
    if (input.paymentTitle && input.clubName && input.amount) {
      await tx.insert(memberPaymentsTable).values({
        id: `payment-${crypto.randomUUID()}`,
        memberEmail: input.email,
        title: input.paymentTitle,
        clubName: input.clubName,
        amount: input.amount,
        status: "paid",
        createdAt: now,
        kind: "class",
      });
    }
      return {
        httpStatus: 201,
        body: CreateMemberBookingResponse.parse({
          status: "confirmed",
          message: "Your reservation is confirmed with the publishing gym.",
          classId: updatedAvailability.classId,
          clubId: updatedAvailability.clubId,
          availableSpots: updatedAvailability.availableSpots,
          booking,
        }),
      };
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;

    const [existingBooking] = await db
      .select()
      .from(memberBookingsTable)
      .where(and(eq(memberBookingsTable.memberEmail, input.email), eq(memberBookingsTable.classId, input.classId)));
    const availability = await getAvailability(input.classId);
    if (!existingBooking || !availability) throw error;
    outcome = {
      httpStatus: 200,
      body: CreateMemberBookingResponse.parse({
        status: "confirmed",
        message: "This reservation is already confirmed with the gym.",
        classId: availability.classId,
        clubId: availability.clubId,
        availableSpots: availability.availableSpots,
        booking: existingBooking,
      }),
    };
  }

  if ("error" in outcome.body) {
    req.log.warn({ classId: input.classId }, "Rejected booking for unknown published class");
    res.status(outcome.httpStatus).json(outcome.body);
    return;
  }
  if (outcome.body.status === "unavailable") {
    req.log.info({ classId: input.classId, memberEmail: input.email }, "Gym reported class unavailable");
  } else if (outcome.httpStatus === 201 && outcome.body.booking) {
    req.log.info({ classId: input.classId, bookingId: outcome.body.booking.id }, "Gym reservation confirmed");
  }
  res.status(outcome.httpStatus).json(outcome.body);
});

router.delete("/member-state/bookings", async (req, res): Promise<void> => {
  const parsed = CancelMemberBookingQueryParams.safeParse(req.query);
  if (!parsed.success || !isValidMemberEmail(parsed.success ? parsed.data.email : "")) {
    req.log.warn("Rejected booking cancellation with invalid input");
    res.status(400).json({ error: "A valid member email and booking are required." });
    return;
  }

  const input = { ...parsed.data, email: normalizeEmail(parsed.data.email) };
  await ensurePublishedClassAvailability();
  const result = await db.transaction(async (tx) => {
    const [booking] = await tx
      .delete(memberBookingsTable)
      .where(and(eq(memberBookingsTable.id, input.bookingId), eq(memberBookingsTable.memberEmail, input.email)))
      .returning();
    if (!booking) return null;

    const [availability] = await tx
      .update(gymClassAvailabilityTable)
      .set({
        availableSpots: sql`${gymClassAvailabilityTable.availableSpots} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(gymClassAvailabilityTable.classId, booking.classId))
      .returning();
    if (!availability) throw new Error("Published class availability is missing for an existing booking.");

    return {
      booking,
      body: CancelMemberBookingResponse.parse({
        status: "cancelled",
        message: "Your reservation was cancelled with the publishing gym.",
        classId: booking.classId,
        clubId: booking.clubId,
        availableSpots: availability.availableSpots,
      }),
    };
  });
  if (!result) {
    res.status(404).json({ error: "This reservation was not found in the gym system." });
    return;
  }
  req.log.info({ bookingId: result.booking.id, classId: result.booking.classId }, "Gym reservation cancelled");
  res.json(result.body);
});

router.post("/member-state/memberships", async (req, res): Promise<void> => {
  const parsed = CreateMemberMembershipBody.safeParse(req.body);
  if (!parsed.success || !isValidMemberEmail(parsed.success ? parsed.data.email : "")) {
    req.log.warn("Rejected membership purchase with invalid input");
    res.status(400).json({ error: "A valid member email and membership details are required." });
    return;
  }

  const input = { ...parsed.data, email: normalizeEmail(parsed.data.email) };
  const now = new Date();
  const result = await db.transaction(async (tx) => {
    await tx
      .update(memberMembershipsTable)
      .set({ status: "cancelled" })
      .where(and(eq(memberMembershipsTable.memberEmail, input.email), eq(memberMembershipsTable.clubId, input.clubId), eq(memberMembershipsTable.status, "active")));

    const membership = {
      id: `membership-${crypto.randomUUID()}`,
      memberEmail: input.email,
      clubId: input.clubId,
      planId: input.planId,
      tier: input.tier,
      status: "active",
      purchasedAt: now,
      nextBilling: nextBillingLabel(),
    };
    const payment = {
      id: `payment-${crypto.randomUUID()}`,
      memberEmail: input.email,
      title: `${input.planName} membership`,
      clubName: input.clubName,
      amount: `${input.amount} / month`,
      status: "paid",
      createdAt: now,
      kind: "membership",
    };
    await tx.insert(memberMembershipsTable).values(membership);
    await tx.insert(memberPaymentsTable).values(payment);
    return CreateMemberMembershipResponse.parse({
      status: "confirmed",
      membership,
      payment,
    });
  });
  req.log.info({ clubId: result.membership.clubId, membershipId: result.membership.id }, "Gym membership confirmed");
  res.status(201).json(result);
});

export default router;