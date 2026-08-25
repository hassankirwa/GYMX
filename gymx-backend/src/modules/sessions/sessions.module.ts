import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { newId } from "../../common/crypto";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import { Roles } from "../../common/roles.decorator";
import { RolesGuard } from "../../common/roles.guard";
import { DrizzleService } from "../../database/drizzle.service";
import { classSessions, classTemplates, facilities, trainers } from "../../database/schema";

@Injectable()
export class SessionsService {
  constructor(private readonly drizzle: DrizzleService) {}

  async list() {
    const rows = await this.drizzle.db.select().from(classSessions);
    const classes = await this.drizzle.db.select().from(classTemplates);
    const trainerRows = await this.drizzle.db.select().from(trainers);
    const facilityRows = await this.drizzle.db.select().from(facilities);
    return rows.map((row) => ({
      ...this.toRecord(row),
      class: classes.find((item) => item.id === row.classId)?.name ?? row.name,
      trainer: trainerRows.find((item) => item.id === row.trainerId)?.name ?? "",
      facility: facilityRows.find((item) => item.id === row.facilityId)?.name ?? "",
    }));
  }

  async get(id: string) {
    const [row] = await this.drizzle.db.select().from(classSessions).where(eq(classSessions.id, id));
    if (!row) throw new NotFoundException("Session not found.");
    return this.toRecord(row);
  }

  async create(body: Record<string, unknown>) {
    const classId = String(body.classId ?? "");
    const [cls] = await this.drizzle.db.select().from(classTemplates).where(eq(classTemplates.id, classId));
    const capacity = Number(body.capacity ?? cls?.capacity ?? 20);
    const [row] = await this.drizzle.db.insert(classSessions).values({
      id: newId(),
      classId,
      facilityId: String(body.facilityId ?? cls?.facilityId ?? ""),
      trainerId: body.trainerId ? String(body.trainerId) : cls?.trainerId,
      name: String(body.name ?? cls?.name ?? "Session"),
      date: String(body.date ?? "Today"),
      time: String(body.time ?? "07:00"),
      capacity,
      remainingSpots: capacity,
      status: String(body.status ?? "Scheduled"),
    }).returning();
    return this.toRecord(row);
  }

  async update(id: string, body: Record<string, unknown>) {
    await this.get(id);
    const [row] = await this.drizzle.db.update(classSessions).set({
      date: body.date ? String(body.date) : undefined,
      time: body.time ? String(body.time) : undefined,
      status: body.status ? String(body.status) : undefined,
      updatedAt: new Date(),
    }).where(eq(classSessions.id, id)).returning();
    return this.toRecord(row);
  }

  async remove(id: string) {
    await this.get(id);
    await this.drizzle.db.delete(classSessions).where(eq(classSessions.id, id));
  }

  toRecord(row: typeof classSessions.$inferSelect) {
    return { id: row.id, kind: "session", classId: row.classId, facilityId: row.facilityId, trainerId: row.trainerId, name: row.name, date: row.date, time: row.time, capacity: row.capacity, remainingSpots: row.remainingSpots, booked: row.capacity - row.remainingSpots, status: row.status };
  }
}

@Controller("sessions")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin", "manager", "coach", "trainer", "reception")
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}
  @Get() list() { return this.sessions.list(); }
  @Get(":id") get(@Param("id") id: string) { return this.sessions.get(id); }
  @Post() @Roles("admin", "manager", "coach") create(@Body() body: Record<string, unknown>) { return this.sessions.create(body); }
  @Patch(":id") @Roles("admin", "manager", "coach") update(@Param("id") id: string, @Body() body: Record<string, unknown>) { return this.sessions.update(id, body); }
  @Delete(":id") @Roles("admin", "manager") remove(@Param("id") id: string) { return this.sessions.remove(id); }
}

@Module({ controllers: [SessionsController], providers: [SessionsService], exports: [SessionsService] })
export class SessionsModule {}
