import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { hashPassword, newId } from "../common/crypto";
import {
  bookings,
  cafeOrders,
  checkIns,
  classSessions,
  classTemplates,
  facilities,
  members,
  membershipApplications,
  memberships,
  payments,
  safetyNotes,
  staffFacilityAssignments,
  staffUsers,
  trainerFacilityAssignments,
  trainers,
  temporaryPasses,
  wods,
} from "./schema";

const password = process.env.SEED_PASSWORD ?? "passwordhere";

async function seed() {
  const url = process.env.DATABASE_URL ?? "postgres://postgres:openpgpwd@localhost:5433/gymx";
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool);

  const westlands = { id: newId(), slug: "westlands", name: "GYMX Westlands", city: "Nairobi", address: "Muthangari Drive, Westlands", status: "Active", capacity: 180, occupancy: 81 };
  const kilimani = { id: newId(), slug: "kilimani", name: "GYMX Kilimani", city: "Nairobi", address: "Argwings Kodhek Rd, Kilimani", status: "Active", capacity: 140, occupancy: 119 };
  const harlequins = { id: newId(), slug: "harlequins", name: "Alpha Fit Harlequins", city: "Nairobi", address: "Kenya Harlequins RFC, Ngong Road", status: "Active", capacity: 220, occupancy: 96 };
  await db.insert(facilities).values([westlands, kilimani, harlequins]).onConflictDoNothing();

  const staff = [
    { id: newId(), email: "rohit@gymx.com", name: "Rohit Sharma", role: "admin" },
    { id: newId(), email: "wouter@gymx.com", name: "Wouter Visser", role: "manager" },
    { id: newId(), email: "brenda@gymx.com", name: "Brenda Njoroge", role: "reception" },
    { id: newId(), email: "elijah@gymx.com", name: "Elijah Ongeri", role: "coach" },
    { id: newId(), email: "sarah.bar@gymx.com", name: "Sarah Otieno", role: "bar" },
    { id: newId(), email: "rahul@gymx.com", name: "Rahul Verma", role: "coach" },
    { id: newId(), email: "emily@gymx.com", name: "Emily Tran", role: "coach" },
    { id: newId(), email: "jordan@gymx.com", name: "Jordan Kim", role: "coach" },
    { id: newId(), email: "nina@gymx.com", name: "Nina Shah", role: "coach" },
  ];
  await db.insert(staffUsers).values(staff.map((item) => ({ ...item, passwordHash: hashPassword(password) }))).onConflictDoNothing();
  const byEmail = (email: string) => staff.find((item) => item.email === email)!;
  await db.insert(staffFacilityAssignments).values([
    { id: newId(), staffId: byEmail("elijah@gymx.com").id, facilityId: westlands.id },
    { id: newId(), staffId: byEmail("rahul@gymx.com").id, facilityId: westlands.id },
    { id: newId(), staffId: byEmail("emily@gymx.com").id, facilityId: kilimani.id },
    { id: newId(), staffId: byEmail("jordan@gymx.com").id, facilityId: westlands.id },
    { id: newId(), staffId: byEmail("nina@gymx.com").id, facilityId: kilimani.id },
    { id: newId(), staffId: byEmail("brenda@gymx.com").id, facilityId: westlands.id },
  ]).onConflictDoNothing();

  const rahul = { id: newId(), name: "Rahul Verma", specialty: "Strength & conditioning", rating: "4.9", sessions: 36, attendance: "92%", bio: "Strength coach based in Westlands.", status: "Active" };
  const emily = { id: newId(), name: "Emily Tran", specialty: "Yoga & mobility", rating: "4.8", sessions: 32, attendance: "88%", bio: "Mobility and yoga coach.", status: "Active" };
  const jordan = { id: newId(), name: "Jordan Kim", specialty: "HIIT & performance", rating: "4.7", sessions: 28, attendance: "85%", bio: "Performance conditioning.", status: "Active" };
  const nina = { id: newId(), name: "Nina Shah", specialty: "Pilates & control", rating: "4.6", sessions: 30, attendance: "82%", bio: "Pilates and control.", status: "Active" };
  await db.insert(trainers).values([rahul, emily, jordan, nina]).onConflictDoNothing();
  await db.insert(trainerFacilityAssignments).values([
    { id: newId(), trainerId: rahul.id, facilityId: westlands.id },
    { id: newId(), trainerId: emily.id, facilityId: kilimani.id },
    { id: newId(), trainerId: jordan.id, facilityId: westlands.id },
    { id: newId(), trainerId: nina.id, facilityId: kilimani.id },
  ]).onConflictDoNothing();

  const strength = { id: newId(), slug: "strength-1", name: "Strength Training", trainerId: rahul.id, facilityId: westlands.id, schedule: "Thu 07:00", capacity: 16, booked: 10, category: "Strength", classType: "included", price: "KES 1500", status: "Active" };
  const yoga = { id: newId(), slug: "yoga-1", name: "Flow Yoga", trainerId: emily.id, facilityId: kilimani.id, schedule: "Thu 08:30", capacity: 18, booked: 6, category: "Mind & Body", classType: "included", price: "KES 1500", status: "Active" };
  const hiit = { id: newId(), slug: "hiit-1", name: "HIIT Express", trainerId: jordan.id, facilityId: westlands.id, schedule: "Fri 18:00", capacity: 12, booked: 9, category: "Conditioning", classType: "included", price: "KES 1200", status: "Active" };
  await db.insert(classTemplates).values([strength, yoga, hiit]).onConflictDoNothing();

  const session = { id: newId(), classId: strength.id, facilityId: westlands.id, trainerId: rahul.id, name: "Strength Training", date: "Today", time: "07:00", capacity: 16, remainingSpots: 6, status: "Scheduled" };
  await db.insert(classSessions).values([session]).onConflictDoNothing();

  const samantha = { id: newId(), email: "samantha.lee@email.com", name: "Samantha Lee", plan: "Unlimited", facilityId: westlands.id, visits: 14, points: 2480, status: "Active", passwordHash: hashPassword(password) };
  const mercy = { id: newId(), email: "mercy.w@email.com", name: "Mercy Wanjiku", plan: "Standard", facilityId: westlands.id, visits: 4, points: 320, status: "Active", passwordHash: hashPassword(password) };
  const guest = { id: newId(), email: "guest.dropin@email.com", name: "Guest Drop-in", plan: "Drop-in", facilityId: westlands.id, visits: 0, points: 0, status: "Active", passwordHash: hashPassword(password) };
  await db.insert(members).values([samantha, mercy, guest]).onConflictDoNothing();
  await db.insert(memberships).values({ id: newId(), memberId: samantha.id, facilityId: westlands.id, planId: "westlands-unlimited", tier: "vip", status: "active", nextBilling: "25 Sep 2026" }).onConflictDoNothing();
  await db.insert(bookings).values({ id: newId(), memberId: samantha.id, classId: strength.id, sessionId: session.id, facilityId: westlands.id, status: "Confirmed" }).onConflictDoNothing();
  await db.insert(payments).values({ id: newId(), memberId: samantha.id, title: "Unlimited membership", clubName: "GYMX Westlands", amount: "KES 12000", status: "paid", kind: "membership" }).onConflictDoNothing();
  await db.insert(membershipApplications).values({ id: newId(), memberName: "Alex Kiprop", email: "alex.kiprop@email.com", plan: "Unlimited", facilityId: westlands.id, status: "Pending review", memberStatus: "Application submitted", kyc: "Pending", documents: [{ type: "National ID", filename: "alex-id.pdf", status: "Uploaded" }] }).onConflictDoNothing();
  await db.insert(safetyNotes).values({ id: newId(), memberId: samantha.id, alert: "Right shoulder", guidance: "Avoid overhead pressing." }).onConflictDoNothing();
  await db.insert(checkIns).values({ id: newId(), memberId: samantha.id, facilityId: westlands.id, method: "QR code", result: "Allowed", reason: "Active Unlimited membership" }).onConflictDoNothing();
  await db.insert(temporaryPasses).values({ id: newId(), memberId: mercy.id, facilityId: westlands.id, passType: "Drop-in", reason: "Paid day pass", expiresAt: new Date(new Date().setHours(23, 59, 59, 999)) }).onConflictDoNothing();
  await db.insert(wods).values({ id: newId(), title: "Ngong Road Burn", date: "Today", workout: "5 rounds: 15 KB swings, 400m run", standards: "Chest to floor on burpees.", scaling: "Step-back burpees.", author: "Elijah Ongeri" }).onConflictDoNothing();
  await db.insert(cafeOrders).values({ id: newId(), orderNumber: "104", memberId: samantha.id, memberName: "Samantha Lee", items: "1x whey smoothie", pickup: "05:45 PM", session: "Post-HIIT", status: "New", memberStatus: "Order received" }).onConflictDoNothing();

  await pool.end();
  console.log("Seed complete. Shared password:", password);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
