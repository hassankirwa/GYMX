import { integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const facilities = pgTable("facilities", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  address: text("address"),
  status: text("status").notNull().default("Active"),
  capacity: integer("capacity").notNull().default(100),
  occupancy: integer("occupancy").notNull().default(0),
  ...timestamps,
});

export const staffUsers = pgTable("staff_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  passwordHash: text("password_hash").notNull(),
  status: text("status").notNull().default("Active"),
  ...timestamps,
});

export const staffFacilityAssignments = pgTable("staff_facility_assignments", {
  id: text("id").primaryKey(),
  staffId: text("staff_id").notNull().references(() => staffUsers.id, { onDelete: "cascade" }),
  facilityId: text("facility_id").notNull().references(() => facilities.id, { onDelete: "cascade" }),
});

export const trainers = pgTable("trainers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  specialty: text("speciality").notNull(),
  rating: text("rating").notNull().default("4.8"),
  sessions: integer("sessions").notNull().default(0),
  attendance: text("attendance").notNull().default("90%"),
  bio: text("bio"),
  status: text("status").notNull().default("Active"),
  ...timestamps,
});

export const trainerFacilityAssignments = pgTable("trainer_facility_assignments", {
  id: text("id").primaryKey(),
  trainerId: text("trainer_id").notNull().references(() => trainers.id, { onDelete: "cascade" }),
  facilityId: text("facility_id").notNull().references(() => facilities.id, { onDelete: "cascade" }),
});

export const classTemplates = pgTable("class_templates", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  trainerId: text("trainer_id").references(() => trainers.id),
  facilityId: text("facility_id").references(() => facilities.id),
  schedule: text("schedule"),
  capacity: integer("capacity").notNull().default(20),
  booked: integer("booked").notNull().default(0),
  category: text("category").notNull().default("Functional Fitness"),
  classType: text("class_type").notNull().default("included"),
  price: text("price").notNull().default("KES 0"),
  addonPrice: text("addon_price"),
  guestPrice: text("guest_price"),
  status: text("status").notNull().default("Active"),
  ...timestamps,
});

export const classSessions = pgTable("class_sessions", {
  id: text("id").primaryKey(),
  classId: text("class_id").notNull().references(() => classTemplates.id),
  facilityId: text("facility_id").notNull().references(() => facilities.id),
  trainerId: text("trainer_id").references(() => trainers.id),
  name: text("name").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  capacity: integer("capacity").notNull().default(20),
  remainingSpots: integer("remaining_spots").notNull().default(20),
  status: text("status").notNull().default("Scheduled"),
  ...timestamps,
});

export const members = pgTable("members", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  plan: text("plan").notNull().default("Standard"),
  facilityId: text("facility_id").references(() => facilities.id),
  visits: integer("visits").notNull().default(0),
  points: integer("points").notNull().default(0),
  status: text("status").notNull().default("Active"),
  ...timestamps,
});

export const memberships = pgTable(
  "memberships",
  {
    id: text("id").primaryKey(),
    memberId: text("member_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    facilityId: text("facility_id").notNull().references(() => facilities.id),
    planId: text("plan_id").notNull(),
    tier: text("tier").notNull(),
    status: text("status").notNull().default("active"),
    purchasedAt: timestamp("purchased_at", { withTimezone: true }).notNull().defaultNow(),
    nextBilling: text("next_billing").notNull(),
  },
  (table) => [uniqueIndex("memberships_active_facility").on(table.memberId, table.facilityId)],
);

export const bookings = pgTable(
  "bookings",
  {
    id: text("id").primaryKey(),
    memberId: text("member_id").notNull().references(() => members.id),
    classId: text("class_id").notNull().references(() => classTemplates.id),
    sessionId: text("session_id").notNull().references(() => classSessions.id),
    facilityId: text("facility_id").notNull().references(() => facilities.id),
    status: text("status").notNull().default("Confirmed"),
    dropIn: text("drop_in").notNull().default("false"),
    addOnPass: text("add_on_pass").notNull().default("false"),
    firstClass: text("first_class").notNull().default("false"),
    ...timestamps,
  },
  (table) => [uniqueIndex("bookings_member_session").on(table.memberId, table.sessionId)],
);

export const payments = pgTable("payments", {
  id: text("id").primaryKey(),
  memberId: text("member_id").notNull().references(() => members.id),
  title: text("title").notNull(),
  clubName: text("club_name").notNull(),
  amount: text("amount").notNull(),
  status: text("status").notNull().default("paid"),
  kind: text("kind").notNull(),
  method: text("method").notNull().default("M-Pesa"),
  ...timestamps,
});

export const refreshTokens = pgTable("refresh_tokens", {
  id: text("id").primaryKey(),
  subjectId: text("subject_id").notNull(),
  subjectType: text("subject_type").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const membershipApplications = pgTable("membership_applications", {
  id: text("id").primaryKey(),
  memberName: text("member_name").notNull(),
  email: text("email").notNull(),
  plan: text("plan").notNull(),
  facilityId: text("facility_id").references(() => facilities.id),
  memberId: text("member_id").references(() => members.id),
  status: text("status").notNull().default("Pending review"),
  memberStatus: text("member_status").notNull().default("Application submitted"),
  kyc: text("kyc").notNull().default("Pending"),
  documents: jsonb("documents").$type<Array<{ type: string; filename: string; status: string }>>().notNull().default([]),
  notes: text("notes"),
  ...timestamps,
});

export const checkIns = pgTable("check_ins", {
  id: text("id").primaryKey(),
  memberId: text("member_id").notNull().references(() => members.id),
  facilityId: text("facility_id").references(() => facilities.id),
  method: text("method").notNull().default("Manual lookup"),
  result: text("result").notNull(),
  reason: text("reason").notNull(),
  override: text("override").notNull().default("false"),
  ...timestamps,
});

export const temporaryPasses = pgTable("temporary_passes", {
  id: text("id").primaryKey(),
  memberId: text("member_id").notNull().references(() => members.id),
  facilityId: text("facility_id").references(() => facilities.id),
  passType: text("pass_type").notNull().default("Drop-in"),
  reason: text("reason"),
  status: text("status").notNull().default("Active"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...timestamps,
});

export const wods = pgTable("wods", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  date: text("date").notNull(),
  workout: text("workout").notNull(),
  standards: text("standards"),
  scaling: text("scaling"),
  content: jsonb("content").$type<Record<string, unknown>>(),
  status: text("status").notNull().default("Published"),
  author: text("author").notNull(),
  ...timestamps,
});

export const safetyNotes = pgTable("safety_notes", {
  id: text("id").primaryKey(),
  memberId: text("member_id").notNull().references(() => members.id),
  alert: text("alert").notNull(),
  guidance: text("guidance").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>(),
  status: text("status").notNull().default("Active"),
  ...timestamps,
});

export const cafeOrders = pgTable("cafe_orders", {
  id: text("id").primaryKey(),
  orderNumber: text("order_number").notNull(),
  memberId: text("member_id").references(() => members.id),
  memberName: text("member_name").notNull(),
  items: text("items").notNull(),
  pickup: text("pickup"),
  session: text("session"),
  payment: text("payment").notNull().default("Paid in app"),
  status: text("status").notNull().default("New"),
  memberStatus: text("member_status").notNull().default("Order received"),
  ...timestamps,
});

export const workflowEvents = pgTable("workflow_events", {
  id: text("id").primaryKey(),
  eventType: text("event_type").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  summary: text("summary").notNull(),
  actor: text("actor").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const schema = {
  facilities,
  staffUsers,
  staffFacilityAssignments,
  trainers,
  trainerFacilityAssignments,
  classTemplates,
  classSessions,
  members,
  memberships,
  bookings,
  payments,
  refreshTokens,
  membershipApplications,
  checkIns,
  temporaryPasses,
  wods,
  safetyNotes,
  cafeOrders,
  workflowEvents,
};
