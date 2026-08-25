export type StaffRole = "admin" | "manager" | "reception" | "coach" | "trainer" | "bar" | "barista";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  type: "staff" | "member";
  role?: StaffRole;
  facilityIds?: string[];
};

export const STAFF_ROLES: StaffRole[] = ["admin", "manager", "reception", "coach", "trainer", "bar", "barista"];
