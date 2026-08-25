import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { newId, slugify } from "../../common/crypto";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import { Roles } from "../../common/roles.decorator";
import { RolesGuard } from "../../common/roles.guard";
import { DrizzleService } from "../../database/drizzle.service";
import { classTemplates, facilities, trainers } from "../../database/schema";

@Injectable()
export class ClassesService {
  constructor(private readonly drizzle: DrizzleService) {}

  async list(search?: string) {
    const rows = await this.drizzle.db.select().from(classTemplates);
    const trainerRows = await this.drizzle.db.select().from(trainers);
    const facilityRows = await this.drizzle.db.select().from(facilities);
    return rows
      .filter((row) => !search || row.name.toLowerCase().includes(search.toLowerCase()))
      .map((row) => ({
        ...this.toRecord(row),
        trainer: trainerRows.find((item) => item.id === row.trainerId)?.name ?? "",
        facility: facilityRows.find((item) => item.id === row.facilityId)?.name ?? "",
      }));
  }

  async get(id: string) {
    const [row] = await this.drizzle.db.select().from(classTemplates).where(eq(classTemplates.id, id));
    if (!row) throw new NotFoundException("Class not found.");
    return this.toRecord(row);
  }

  async create(body: Record<string, unknown>) {
    const name = String(body.name ?? "");
    const [row] = await this.drizzle.db.insert(classTemplates).values({
      id: newId(),
      slug: String(body.slug ?? slugify(name)),
      name,
      trainerId: body.trainerId ? String(body.trainerId) : null,
      facilityId: body.facilityId ? String(body.facilityId) : null,
      schedule: body.schedule ? String(body.schedule) : null,
      capacity: Number(body.capacity ?? 20),
      category: String(body.category ?? "Functional Fitness"),
      classType: String(body.classType ?? "included"),
      price: String(body.price ?? "KES 0"),
      addonPrice: body.addonPrice ? String(body.addonPrice) : null,
      guestPrice: body.guestPrice ? String(body.guestPrice) : null,
      status: String(body.status ?? "Active"),
    }).returning();
    return this.toRecord(row);
  }

  async update(id: string, body: Record<string, unknown>) {
    const current = await this.get(id);
    const [row] = await this.drizzle.db.update(classTemplates).set({
      name: body.name ? String(body.name) : current.name,
      schedule: body.schedule ? String(body.schedule) : current.schedule,
      capacity: body.capacity ? Number(body.capacity) : current.capacity,
      status: body.status ? String(body.status) : current.status,
      updatedAt: new Date(),
    }).where(eq(classTemplates.id, id)).returning();
    return this.toRecord(row);
  }

  async remove(id: string) {
    await this.get(id);
    await this.drizzle.db.delete(classTemplates).where(eq(classTemplates.id, id));
  }

  toRecord(row: typeof classTemplates.$inferSelect) {
    return { id: row.id, kind: "class", slug: row.slug, name: row.name, trainerId: row.trainerId, facilityId: row.facilityId, schedule: row.schedule, capacity: row.capacity, booked: row.booked, category: row.category, classType: row.classType, price: row.price, addonPrice: row.addonPrice, guestPrice: row.guestPrice, status: row.status };
  }
}

@Controller("classes")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin", "manager", "coach", "trainer", "reception")
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}
  @Get() list(@Query("search") search?: string) { return this.classes.list(search); }
  @Get(":id") get(@Param("id") id: string) { return this.classes.get(id); }
  @Post() @Roles("admin", "manager", "coach") create(@Body() body: Record<string, unknown>) { return this.classes.create(body); }
  @Patch(":id") @Roles("admin", "manager", "coach") update(@Param("id") id: string, @Body() body: Record<string, unknown>) { return this.classes.update(id, body); }
  @Delete(":id") @Roles("admin", "manager") remove(@Param("id") id: string) { return this.classes.remove(id); }
}

@Module({ controllers: [ClassesController], providers: [ClassesService], exports: [ClassesService] })
export class ClassesModule {}
