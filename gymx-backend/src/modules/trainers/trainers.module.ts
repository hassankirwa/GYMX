import { Injectable, Module, NotFoundException, Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { newId } from "../../common/crypto";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import { Roles } from "../../common/roles.decorator";
import { RolesGuard } from "../../common/roles.guard";
import { DrizzleService } from "../../database/drizzle.service";
import { facilities, trainerFacilityAssignments, trainers } from "../../database/schema";

@Injectable()
export class TrainersService {
  constructor(private readonly drizzle: DrizzleService) {}

  async list(search?: string) {
    const rows = await this.drizzle.db.select().from(trainers);
    const assignments = await this.drizzle.db.select().from(trainerFacilityAssignments);
    const facilityRows = await this.drizzle.db.select().from(facilities);
    return rows
      .filter((row) => !search || `${row.name} ${row.specialty}`.toLowerCase().includes(search.toLowerCase()))
      .map((row) => {
        const ids = assignments.filter((item) => item.trainerId === row.id).map((item) => item.facilityId);
        const names = facilityRows.filter((facility) => ids.includes(facility.id)).map((item) => item.name);
        return { ...this.toRecord(row), facilities: names.join(" · "), facilityIds: ids };
      });
  }

  async get(id: string) {
    const [row] = await this.drizzle.db.select().from(trainers).where(eq(trainers.id, id));
    if (!row) throw new NotFoundException("Trainer not found.");
    return this.toRecord(row);
  }

  async create(body: Record<string, unknown>) {
    const id = newId();
    const [row] = await this.drizzle.db
      .insert(trainers)
      .values({
        id,
        name: String(body.name ?? ""),
        specialty: String(body.specialty ?? body.speciality ?? "Coach"),
        rating: String(body.rating ?? "4.8"),
        sessions: Number(body.sessions ?? 0),
        attendance: String(body.attendance ?? "90%"),
        bio: body.bio ? String(body.bio) : null,
        status: String(body.status ?? "Active"),
      })
      .returning();
    return this.toRecord(row);
  }

  async update(id: string, body: Record<string, unknown>) {
    const current = await this.get(id);
    const [row] = await this.drizzle.db
      .update(trainers)
      .set({
        name: body.name ? String(body.name) : current.name,
        specialty: body.specialty || body.speciality ? String(body.specialty ?? body.speciality) : current.specialty,
        status: body.status ? String(body.status) : current.status,
        bio: body.bio !== undefined ? String(body.bio) : current.bio,
        updatedAt: new Date(),
      })
      .where(eq(trainers.id, id))
      .returning();
    return this.toRecord(row);
  }

  async remove(id: string) {
    await this.get(id);
    await this.drizzle.db.delete(trainers).where(eq(trainers.id, id));
  }

  toRecord(row: typeof trainers.$inferSelect) {
    return {
      id: row.id,
      kind: "trainer",
      name: row.name,
      speciality: row.specialty,
      specialty: row.specialty,
      rating: row.rating,
      sessions: row.sessions,
      attendance: row.attendance,
      bio: row.bio,
      status: row.status,
    };
  }
}

@Controller("trainers")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin", "manager", "coach", "trainer")
export class TrainersController {
  constructor(private readonly trainers: TrainersService) {}
  @Get() list(@Query("search") search?: string) { return this.trainers.list(search); }
  @Get(":id") get(@Param("id") id: string) { return this.trainers.get(id); }
  @Post() @Roles("admin", "manager") create(@Body() body: Record<string, unknown>) { return this.trainers.create(body); }
  @Patch(":id") @Roles("admin", "manager") update(@Param("id") id: string, @Body() body: Record<string, unknown>) { return this.trainers.update(id, body); }
  @Delete(":id") @Roles("admin", "manager") remove(@Param("id") id: string) { return this.trainers.remove(id); }
}

@Module({ controllers: [TrainersController], providers: [TrainersService], exports: [TrainersService] })
export class TrainersModule {}
