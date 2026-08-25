import { Injectable, NotFoundException } from "@nestjs/common";
import { eq, ilike, or } from "drizzle-orm";
import { newId, slugify } from "../../common/crypto";
import { DrizzleService } from "../../database/drizzle.service";
import { facilities } from "../../database/schema";

@Injectable()
export class FacilitiesService {
  constructor(private readonly drizzle: DrizzleService) {}

  async list(search?: string) {
    const rows = await this.drizzle.db.select().from(facilities);
    return rows
      .filter((row) => !search || `${row.name} ${row.city} ${row.slug}`.toLowerCase().includes(search.toLowerCase()))
      .map((row) => this.toRecord(row));
  }

  async get(id: string) {
    const [row] = await this.drizzle.db.select().from(facilities).where(eq(facilities.id, id));
    if (!row) throw new NotFoundException("Facility not found.");
    return this.toRecord(row);
  }

  async bySlug(slug: string) {
    const [row] = await this.drizzle.db.select().from(facilities).where(eq(facilities.slug, slug));
    if (!row) throw new NotFoundException("Facility not found.");
    return row;
  }

  async create(body: Record<string, unknown>) {
    const name = String(body.name ?? "");
    const id = newId();
    const [row] = await this.drizzle.db
      .insert(facilities)
      .values({
        id,
        slug: String(body.slug ?? slugify(name)),
        name,
        city: String(body.city ?? "Nairobi"),
        address: body.address ? String(body.address) : null,
        status: String(body.status ?? "Active"),
        capacity: Number(body.capacity ?? 100),
      })
      .returning();
    return this.toRecord(row);
  }

  async update(id: string, body: Record<string, unknown>) {
    const current = await this.get(id);
    const [row] = await this.drizzle.db
      .update(facilities)
      .set({
        name: body.name ? String(body.name) : current.name,
        city: body.city ? String(body.city) : current.city,
        status: body.status ? String(body.status) : current.status,
        capacity: body.capacity ? Number(body.capacity) : current.capacity,
        address: body.address !== undefined ? String(body.address) : current.address,
        updatedAt: new Date(),
      })
      .where(eq(facilities.id, id))
      .returning();
    return this.toRecord(row);
  }

  async remove(id: string) {
    await this.get(id);
    await this.drizzle.db.delete(facilities).where(eq(facilities.id, id));
  }

  toRecord(row: typeof facilities.$inferSelect) {
    return {
      id: row.id,
      kind: "facility",
      name: row.name,
      slug: row.slug,
      city: row.city,
      address: row.address,
      status: row.status,
      capacity: row.capacity,
      occupancy: row.occupancy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
