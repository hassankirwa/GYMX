import { createInsertSchema } from "drizzle-zod";
import { integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";

export const gymClassAvailabilityTable = pgTable("gym_class_availability", {
  classId: text("class_id").primaryKey(),
  clubId: text("club_id").notNull(),
  availableSpots: integer("available_spots").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const memberBookingsTable = pgTable(
  "member_bookings",
  {
    id: text("id").primaryKey(),
    memberEmail: text("member_email").notNull(),
    classId: text("class_id").notNull(),
    clubId: text("club_id").notNull(),
    bookedAt: timestamp("booked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("member_bookings_member_class_unique").on(table.memberEmail, table.classId)],
);

export const memberMembershipsTable = pgTable(
  "member_memberships",
  {
    id: text("id").primaryKey(),
    memberEmail: text("member_email").notNull(),
    clubId: text("club_id").notNull(),
    planId: text("plan_id").notNull(),
    tier: text("tier").notNull(),
    status: text("status").notNull(),
    purchasedAt: timestamp("purchased_at", { withTimezone: true }).notNull().defaultNow(),
    nextBilling: text("next_billing").notNull(),
  },
  (table) => [uniqueIndex("member_memberships_active_club_unique").on(table.memberEmail, table.clubId).where(sql`${table.status} = 'active'`)],
);

export const memberPaymentsTable = pgTable("member_payments", {
  id: text("id").primaryKey(),
  memberEmail: text("member_email").notNull(),
  title: text("title").notNull(),
  clubName: text("club_name").notNull(),
  amount: text("amount").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  kind: text("kind").notNull(),
});

export const insertGymClassAvailabilitySchema = createInsertSchema(gymClassAvailabilityTable);
export const insertMemberBookingSchema = createInsertSchema(memberBookingsTable);
export const insertMemberMembershipSchema = createInsertSchema(memberMembershipsTable);
export const insertMemberPaymentSchema = createInsertSchema(memberPaymentsTable);

export type GymClassAvailability = z.infer<typeof insertGymClassAvailabilitySchema>;
export type MemberBooking = z.infer<typeof insertMemberBookingSchema>;
export type MemberMembership = z.infer<typeof insertMemberMembershipSchema>;
export type MemberPayment = z.infer<typeof insertMemberPaymentSchema>;