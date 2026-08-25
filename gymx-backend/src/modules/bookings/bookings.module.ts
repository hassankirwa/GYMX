import { Body, Controller, Get, Module, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/current-user.decorator";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import { Roles } from "../../common/roles.decorator";
import { RolesGuard } from "../../common/roles.guard";
import type { AuthUser } from "../../common/types";
import { BookingsService } from "./bookings.service";

@Controller("bookings")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin", "manager", "reception", "coach", "trainer")
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  list() {
    return this.bookings.list();
  }

  @Post()
  @Roles("admin", "manager", "reception")
  create(@Body() body: Record<string, unknown>) {
    return this.bookings.createStaff(body);
  }

  @Patch(":id")
  @Roles("admin", "manager", "coach", "trainer")
  update(@Param("id") id: string, @Body() body: Record<string, unknown>, @CurrentUser() user: AuthUser) {
    return this.bookings.markAttendance(id, String(body.status ?? "Present"), user.name);
  }
}

@Module({ controllers: [BookingsController], providers: [BookingsService], exports: [BookingsService] })
export class BookingsModule {}
