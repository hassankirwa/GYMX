import { Body, Controller, Delete, Get, Injectable, Module, Param, Post, Query, UseGuards } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { CurrentUser } from "../../common/current-user.decorator";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import type { AuthUser } from "../../common/types";
import { DrizzleService } from "../../database/drizzle.service";
import { bookings, classSessions, classTemplates, facilities, members, memberships, payments, trainers } from "../../database/schema";
import { BookingsModule } from "../bookings/bookings.module";
import { BookingsService } from "../bookings/bookings.service";
import { FacilitiesModule } from "../facilities/facilities.module";
import { FacilitiesService } from "../facilities/facilities.service";
import { MembersModule, MembersService } from "../members/members.module";
import { newId } from "../../common/crypto";

@Injectable()
export class CatalogService {
  constructor(
    private readonly drizzle: DrizzleService,
    private readonly facilities: FacilitiesService,
    private readonly bookings: BookingsService,
    private readonly members: MembersService,
  ) {}

  async facilitiesList() {
    const rows = await this.drizzle.db.select().from(facilities);
    return rows.map((row) => ({
      id: row.slug,
      slug: row.slug,
      name: row.name,
      location: row.address ?? `${row.city}, Nairobi`,
      city: row.city,
      status: row.status,
      capacity: row.capacity,
      occupancy: row.occupancy,
    }));
  }

  async schedule(slug: string) {
    const facility = await this.facilities.bySlug(slug);
    const classes = await this.drizzle.db.select().from(classTemplates);
    const sessions = await this.drizzle.db.select().from(classSessions);
    const trainerRows = await this.drizzle.db.select().from(trainers);
    return {
      facility: { id: facility.slug, name: facility.name, city: facility.city, occupancy: rowOccupancy(facility.occupancy, facility.capacity) },
      classes: classes.filter((item) => item.facilityId === facility.id).map((item) => ({
        id: item.slug,
        classId: item.id,
        title: item.name,
        category: item.category,
        classType: item.classType,
        price: item.price,
        addonPrice: item.addonPrice,
        guestPrice: item.guestPrice,
        coach: trainerRows.find((trainer) => item.trainerId === trainer.id)?.name ?? "",
        spots: sessions.find((session) => session.classId === item.id)?.remainingSpots ?? item.capacity - item.booked,
        clubId: facility.slug,
      })),
    };
  }

  async trainers() {
    const rows = await this.drizzle.db.select().from(trainers);
    return rows.map((row) => ({ id: row.id, name: row.name, specialty: row.specialty, bio: row.bio, rating: row.rating }));
  }

  async memberState(user: AuthUser) {
    const member = await this.members.byEmail(user.email);
    if (!member) return { syncedAt: new Date().toISOString(), availability: [], bookings: [], memberships: [], payments: [] };
    const [availability, bookingRows, membershipRows, paymentRows, classRows, facilityRows] = await Promise.all([
      this.drizzle.db.select().from(classSessions),
      this.drizzle.db.select().from(bookings).where(eq(bookings.memberId, member.id)),
      this.drizzle.db.select().from(memberships).where(eq(memberships.memberId, member.id)),
      this.drizzle.db.select().from(payments).where(eq(payments.memberId, member.id)),
      this.drizzle.db.select().from(classTemplates),
      this.drizzle.db.select().from(facilities),
    ]);
    return {
      syncedAt: new Date().toISOString(),
      availability: availability.map((item) => {
        const cls = classRows.find((row) => row.id === item.classId);
        const facility = facilityRows.find((row) => row.id === item.facilityId);
        return { classId: cls?.slug ?? item.classId, clubId: facility?.slug ?? item.facilityId, availableSpots: item.remainingSpots, updatedAt: item.updatedAt };
      }),
      bookings: bookingRows.map((item) => {
        const cls = classRows.find((row) => row.id === item.classId);
        const facility = facilityRows.find((row) => row.id === item.facilityId);
        return { id: item.id, classId: cls?.slug ?? item.classId, clubId: facility?.slug ?? item.facilityId, bookedAt: item.createdAt };
      }),
      memberships: membershipRows.map((item) => ({
        id: item.id,
        clubId: facilityRows.find((row) => row.id === item.facilityId)?.slug ?? item.facilityId,
        planId: item.planId,
        tier: item.tier,
        status: item.status,
        purchasedAt: item.purchasedAt,
        nextBilling: item.nextBilling,
      })),
      payments: paymentRows.map((item) => ({
        id: item.id,
        title: item.title,
        clubName: item.clubName,
        amount: item.amount,
        status: item.status,
        createdAt: item.createdAt,
        kind: item.kind === "class" ? "class" : "membership",
      })),
    };
  }

  async memberBook(user: AuthUser, classSlug: string, payment?: { title?: string; clubName?: string; amount?: string }) {
    const member = await this.ensureMember(user);
    const [cls] = await this.drizzle.db.select().from(classTemplates).where(eq(classTemplates.slug, classSlug));
    if (!cls) return { status: "unavailable", message: "This class is not published by a connected gym." };
    const sessions = await this.drizzle.db.select().from(classSessions);
    const session = sessions.find((item) => item.classId === cls.id);
    if (!session) return { status: "unavailable", message: "This class is not published by a connected gym." };
    const result = await this.bookings.reserve(member.id, session.id, { payment });
    const facility = (await this.drizzle.db.select().from(facilities).where(eq(facilities.id, session.facilityId)))[0];
    return {
      status: result.status,
      message: result.message,
      classId: cls.slug,
      clubId: facility?.slug,
      availableSpots: result.remainingSpots,
      booking: { id: result.booking.id, classId: cls.slug, clubId: facility?.slug, bookedAt: new Date().toISOString() },
    };
  }

  async memberCancel(user: AuthUser, bookingId: string) {
    const member = await this.ensureMember(user);
    const result = await this.bookings.cancel(bookingId, member.id);
    const [cls] = await this.drizzle.db.select().from(classTemplates).where(eq(classTemplates.id, result.classId));
    return { status: result.status, message: result.message, classId: cls?.slug, availableSpots: result.remainingSpots };
  }

  async memberMembership(user: AuthUser, body: { clubId: string; planId: string; tier: string; amount: string; clubName: string; planName: string }) {
    const member = await this.ensureMember(user);
    const facility = await this.facilities.bySlug(body.clubId);
    await this.drizzle.db.update(memberships).set({ status: "cancelled" }).where(eq(memberships.memberId, member.id));
    const membership = {
      id: newId(),
      memberId: member.id,
      facilityId: facility.id,
      planId: body.planId,
      tier: body.tier,
      status: "active" as const,
      nextBilling: nextBilling(),
    };
    await this.drizzle.db.insert(memberships).values(membership);
    const payment = {
      id: newId(),
      memberId: member.id,
      title: `${body.planName} membership`,
      clubName: body.clubName,
      amount: `${body.amount} / month`,
      status: "paid",
      kind: "membership",
    };
    await this.drizzle.db.insert(payments).values(payment);
    await this.drizzle.db.update(members).set({ plan: body.planName, facilityId: facility.id, status: "Active", updatedAt: new Date() }).where(eq(members.id, member.id));
    return { status: "confirmed", membership: { ...membership, clubId: facility.slug, purchasedAt: new Date().toISOString() }, payment };
  }

  private async ensureMember(user: AuthUser) {
    const existing = await this.members.byEmail(user.email);
    if (existing) return existing;
    return this.members.create({ email: user.email, name: user.name });
  }
}

function rowOccupancy(occupancy: number, capacity: number) {
  return capacity ? Math.round((occupancy / capacity) * 100) : 0;
}

function nextBilling() {
  return new Date(Date.now() + 30 * 86400000).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

@Controller("catalog")
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get("facilities") facilities() { return this.catalog.facilitiesList(); }
  @Get("facilities/:slug/schedule") schedule(@Param("slug") slug: string) { return this.catalog.schedule(slug); }
  @Get("trainers") trainers() { return this.catalog.trainers(); }
}

@Controller("member")
@UseGuards(JwtAuthGuard)
export class MemberController {
  constructor(private readonly catalog: CatalogService) {}
  @Get("state") state(@CurrentUser() user: AuthUser) { return this.catalog.memberState(user); }
  @Post("bookings") book(@CurrentUser() user: AuthUser, @Body() body: { classId: string; paymentTitle?: string; clubName?: string; amount?: string }) {
    return this.catalog.memberBook(user, body.classId, { title: body.paymentTitle, clubName: body.clubName, amount: body.amount });
  }
  @Delete("bookings/:id") cancel(@CurrentUser() user: AuthUser, @Param("id") id: string) { return this.catalog.memberCancel(user, id); }
  @Post("memberships") membership(@CurrentUser() user: AuthUser, @Body() body: { clubId: string; planId: string; tier: string; amount: string; clubName: string; planName: string }) {
    return this.catalog.memberMembership(user, body);
  }
}

@Module({
  imports: [FacilitiesModule, BookingsModule, MembersModule],
  controllers: [CatalogController, MemberController],
  providers: [CatalogService],
})
export class CatalogModule {}
