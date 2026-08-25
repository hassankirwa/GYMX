import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const gymRecordKinds = ["facility", "member", "trainer", "class", "booking", "membership", "pass", "program", "package", "transaction", "access", "notification", "reward", "staff", "application", "session", "checkin", "temporary_pass", "wod", "safety_note", "cafe_order", "workflow_event"] as const;
export type GymRecordKind = typeof gymRecordKinds[number];

export const gymRecordsTable = pgTable("gym_records", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  kind: text("kind").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminUsersTable = pgTable("gym_admin_users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  email: text("email").notNull().unique("gym_admin_users_email_key"),
  name: text("name").notNull(),
  role: text("role").notNull().default("admin"),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminSessionsTable = pgTable("gym_admin_sessions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  tokenHash: text("token_hash").notNull().unique("gym_admin_sessions_token_hash_key"),
  adminId: integer("admin_id").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InsertGymRecord = typeof gymRecordsTable.$inferInsert;
export type GymRecord = typeof gymRecordsTable.$inferSelect;