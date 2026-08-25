import { Controller, Get, Injectable, Module, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/current-user.decorator";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import { RolesGuard } from "../../common/roles.guard";
import type { AuthUser } from "../../common/types";
import { DrizzleService } from "../../database/drizzle.service";
import { bookings, cafeOrders, checkIns, classTemplates, facilities, members, payments, temporaryPasses } from "../../database/schema";

@Injectable()
export class DashboardService {
  constructor(private readonly drizzle: DrizzleService) {}

  async get(user: AuthUser) {
    const [memberRows, bookingRows, facilityRows, paymentRows, classRows, checkinRows, passRows, cafeRows] = await Promise.all([
      this.drizzle.db.select().from(members),
      this.drizzle.db.select().from(bookings),
      this.drizzle.db.select().from(facilities),
      this.drizzle.db.select().from(payments),
      this.drizzle.db.select().from(classTemplates),
      this.drizzle.db.select().from(checkIns),
      this.drizzle.db.select().from(temporaryPasses),
      this.drizzle.db.select().from(cafeOrders),
    ]);
    if (user.role === "reception") {
      return {
        stats: [
          { label: "Allowed entries", value: String(checkinRows.filter((item) => item.result === "Allowed").length), change: "Live", caption: "entry records" },
          { label: "Active temporary passes", value: String(passRows.filter((item) => item.status === "Active").length), change: "Live", caption: "currently valid" },
        ],
        popularClasses: [],
        recentBookings: [],
        facilities: [],
        membershipTotal: 0,
        memberCount: 0,
      };
    }
    if (user.role === "coach" || user.role === "trainer") {
      return {
        stats: [{ label: "Assigned sessions", value: String(bookingRows.length), change: "Live", caption: "your facilities" }],
        popularClasses: [],
        recentBookings: [],
        facilities: facilityRows.filter((item) => user.facilityIds?.includes(item.id)),
        membershipTotal: 0,
        memberCount: 0,
      };
    }
    if (user.role === "bar" || user.role === "barista") {
      return {
        stats: [{ label: "Open preorders", value: String(cafeRows.filter((item) => ["New", "Preparing", "Ready"].includes(item.status)).length), change: "Live", caption: "café queue" }],
        popularClasses: [],
        recentBookings: [],
        facilities: [],
        membershipTotal: 0,
        memberCount: 0,
      };
    }
    const present = bookingRows.filter((item) => item.status === "Present").length;
    const revenue = paymentRows.reduce((sum, item) => sum + Number(String(item.amount).replace(/[^\d.]/g, "") || 0), 0);
    return {
      stats: [
        { label: "Total bookings", value: String(bookingRows.length), change: "Live", caption: "stored bookings" },
        { label: "Active members", value: String(memberRows.length), change: "Live", caption: "member records" },
        { label: "Attendance rate", value: `${bookingRows.length ? Math.round((present / bookingRows.length) * 100) : 0}%`, change: "Live", caption: "checked-in bookings" },
        { label: "Revenue", value: `KES ${revenue.toLocaleString("en-KE")}`, change: "Live", caption: "recorded payments" },
      ],
      popularClasses: classRows.slice(0, 5),
      recentBookings: bookingRows.slice(0, 8),
      facilities: facilityRows,
      membershipTotal: memberRows.length,
      memberCount: memberRows.length,
    };
  }
}

@Controller("dashboard")
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}
  @Get() get(@CurrentUser() user: AuthUser) { return this.dashboard.get(user); }
}

@Module({ controllers: [DashboardController], providers: [DashboardService] })
export class DashboardModule {}
