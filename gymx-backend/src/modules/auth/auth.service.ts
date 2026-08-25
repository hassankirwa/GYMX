import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { eq } from "drizzle-orm";
import { hashPassword, hashToken, newId, verifyPassword } from "../../common/crypto";
import type { AuthUser } from "../../common/types";
import { DrizzleService } from "../../database/drizzle.service";
import { members, refreshTokens, staffFacilityAssignments, staffUsers } from "../../database/schema";

@Injectable()
export class AuthService {
  constructor(
    private readonly drizzle: DrizzleService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async staffLogin(email: string, password: string) {
    const [staff] = await this.drizzle.db.select().from(staffUsers).where(eq(staffUsers.email, email.trim().toLowerCase()));
    if (!staff || !verifyPassword(password, staff.passwordHash)) {
      throw new UnauthorizedException("That email or password is not correct.");
    }
    const assignments = await this.drizzle.db.select().from(staffFacilityAssignments).where(eq(staffFacilityAssignments.staffId, staff.id));
    return this.issue({
      id: staff.id,
      email: staff.email,
      name: staff.name,
      type: "staff",
      role: staff.role as AuthUser["role"],
      facilityIds: assignments.map((row) => row.facilityId),
    });
  }

  async memberRegister(input: { firstName: string; lastName: string; email: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    const existing = await this.drizzle.db.select().from(members).where(eq(members.email, email));
    if (existing[0]) throw new UnauthorizedException("An account with that email already exists.");
    const id = newId();
    const name = `${input.firstName} ${input.lastName}`.trim();
    await this.drizzle.db.insert(members).values({ id, email, name, passwordHash: hashPassword(input.password), status: "Active" });
    return this.issue({ id, email, name, type: "member" });
  }

  async memberLogin(email: string, password: string) {
    const [member] = await this.drizzle.db.select().from(members).where(eq(members.email, email.trim().toLowerCase()));
    if (!member) throw new UnauthorizedException("That email or password is not correct.");
    if (member.passwordHash && !verifyPassword(password, member.passwordHash)) {
      throw new UnauthorizedException("That email or password is not correct.");
    }
    if (!member.passwordHash) {
      await this.drizzle.db.update(members).set({ passwordHash: hashPassword(password), updatedAt: new Date() }).where(eq(members.id, member.id));
    }
    return this.issue({ id: member.id, email: member.email, name: member.name, type: "member" });
  }

  async refresh(refreshToken: string) {
    const [row] = await this.drizzle.db.select().from(refreshTokens).where(eq(refreshTokens.tokenHash, hashToken(refreshToken)));
    if (!row || row.expiresAt < new Date()) throw new UnauthorizedException("Session expired. Please sign in again.");
    await this.drizzle.db.delete(refreshTokens).where(eq(refreshTokens.id, row.id));
    if (row.subjectType === "staff") {
      const [staff] = await this.drizzle.db.select().from(staffUsers).where(eq(staffUsers.id, row.subjectId));
      if (!staff) throw new UnauthorizedException("Session expired. Please sign in again.");
      const assignments = await this.drizzle.db.select().from(staffFacilityAssignments).where(eq(staffFacilityAssignments.staffId, staff.id));
      return this.issue({
        id: staff.id,
        email: staff.email,
        name: staff.name,
        type: "staff",
        role: staff.role as AuthUser["role"],
        facilityIds: assignments.map((item) => item.facilityId),
      });
    }
    const [member] = await this.drizzle.db.select().from(members).where(eq(members.id, row.subjectId));
    if (!member) throw new UnauthorizedException("Session expired. Please sign in again.");
    return this.issue({ id: member.id, email: member.email, name: member.name, type: "member" });
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) return { ok: true };
    await this.drizzle.db.delete(refreshTokens).where(eq(refreshTokens.tokenHash, hashToken(refreshToken)));
    return { ok: true };
  }

  me(user: AuthUser) {
    return { user: this.publicUser(user) };
  }

  private async issue(user: AuthUser) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, name: user.name, type: user.type, role: user.role, facilityIds: user.facilityIds },
      { secret: this.config.getOrThrow("JWT_ACCESS_SECRET"), expiresIn: this.config.get("JWT_ACCESS_TTL") ?? "15m" },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, type: user.type },
      { secret: this.config.getOrThrow("JWT_REFRESH_SECRET"), expiresIn: this.config.get("JWT_REFRESH_TTL") ?? "14d" },
    );
    await this.drizzle.db.insert(refreshTokens).values({
      id: newId(),
      subjectId: user.id,
      subjectType: user.type,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 14 * 86400000),
    });
    return { user: this.publicUser(user), accessToken, refreshToken };
  }

  private publicUser(user: AuthUser) {
    return { id: user.id, email: user.email, name: user.name, role: user.role ?? "member", type: user.type };
  }
}
