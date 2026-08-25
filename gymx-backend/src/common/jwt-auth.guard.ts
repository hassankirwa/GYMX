import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import type { AuthUser } from "./types";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization as string | undefined;
    const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException("Please sign in to continue.");
    try {
      const payload = this.jwt.verify<AuthUser & { sub: string }>(token, {
        secret: this.config.getOrThrow("JWT_ACCESS_SECRET"),
      });
      request.user = {
        id: payload.sub ?? payload.id,
        email: payload.email,
        name: payload.name,
        type: payload.type,
        role: payload.role,
        facilityIds: payload.facilityIds,
      } satisfies AuthUser;
      return true;
    } catch {
      throw new UnauthorizedException("Please sign in to continue.");
    }
  }
}

