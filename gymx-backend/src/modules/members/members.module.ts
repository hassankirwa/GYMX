import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { newId } from "../../common/crypto";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import { Roles } from "../../common/roles.decorator";
import { RolesGuard } from "../../common/roles.guard";
import { DrizzleService } from "../../database/drizzle.service";
import { facilities, members, memberships } from "../../database/schema";

@Injectable()
export class MembersService {
  constructor(private readonly drizzle: DrizzleService) {}

  async list(search?: string) {
    const rows = await this.drizzle.db.select().from(members);
    const facilityRows = await this.drizzle.db.select().from(facilities);
    return rows
      .filter((row) => !search || `${row.name} ${row.email}`.toLowerCase().includes(search.toLowerCase()))
      .map((row) => ({
        ...this.toRecord(row),
        facility: facilityRows.find((item) => item.id === row.facilityId)?.name ?? "",
      }));
  }

  async get(id: string) {
    const [row] = await this.drizzle.db.select().from(members).where(eq(members.id, id));
    if (!row) throw new NotFoundException("Member not found.");
    return this.toRecord(row);
  }

  async byEmail(email: string) {
    const [row] = await this.drizzle.db.select().from(members).where(eq(members.email, email.trim().toLowerCase()));
    return row ?? null;
  }

  async create(body: Record<string, unknown>) {
    const [row] = await this.drizzle.db.insert(members).values({
      id: newId(),
      email: String(body.email ?? "").trim().toLowerCase(),
      name: String(body.name ?? ""),
      plan: String(body.plan ?? "Standard"),
      facilityId: body.facilityId ? String(body.facilityId) : null,
      status: String(body.status ?? "Active"),
    }).returning();
    return this.toRecord(row);
  }

  async update(id: string, body: Record<string, unknown>) {
    const current = await this.get(id);
    const [row] = await this.drizzle.db.update(members).set({
      name: body.name ? String(body.name) : current.name,
      plan: body.plan ? String(body.plan) : current.plan,
      status: body.status ? String(body.status) : current.status,
      updatedAt: new Date(),
    }).where(eq(members.id, id)).returning();
    return this.toRecord(row);
  }

  async membershipsFor(memberId: string) {
    return this.drizzle.db.select().from(memberships).where(eq(memberships.memberId, memberId));
  }

  toRecord(row: typeof members.$inferSelect) {
    return {
      id: row.id,
      kind: "member",
      name: row.name,
      email: row.email,
      plan: row.plan,
      facilityId: row.facilityId,
      visits: row.visits,
      points: row.points,
      status: row.status,
    };
  }
}

@Controller("members")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin", "manager", "reception")
export class MembersController {
  constructor(private readonly members: MembersService) {}
  @Get() list(@Query("search") search?: string) { return this.members.list(search); }
  @Get(":id") get(@Param("id") id: string) { return this.members.get(id); }
  @Post() create(@Body() body: Record<string, unknown>) { return this.members.create(body); }
  @Patch(":id") update(@Param("id") id: string, @Body() body: Record<string, unknown>) { return this.members.update(id, body); }
}

@Module({ controllers: [MembersController], providers: [MembersService], exports: [MembersService] })
export class MembersModule {}
