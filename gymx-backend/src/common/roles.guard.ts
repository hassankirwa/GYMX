import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "./roles.decorator";
import type { AuthUser, StaffRole } from "./types";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<StaffRole[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!roles?.length) return true;
    const user = context.switchToHttp().getRequest().user as AuthUser | undefined;
    if (!user || user.type !== "staff" || !user.role) {
      throw new ForbiddenException("Staff access is required.");
    }
    if (user.role === "admin" || user.role === "manager") return true;
    if (!roles.includes(user.role)) {
      throw new ForbiddenException("Your role cannot perform this action.");
    }
    return true;
  }
}

export const StaffAuth = () => {
  return (target: object, key?: string | symbol, descriptor?: PropertyDescriptor) => {
    return descriptor;
  };
};
