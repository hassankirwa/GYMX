import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import { Roles } from "../../common/roles.decorator";
import { RolesGuard } from "../../common/roles.guard";
import { FacilitiesService } from "./facilities.service";

@Controller("facilities")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin", "manager")
export class FacilitiesController {
  constructor(private readonly facilities: FacilitiesService) {}

  @Get()
  @Roles("admin", "manager", "reception", "coach", "trainer")
  list(@Query("search") search?: string) {
    return this.facilities.list(search);
  }

  @Get(":id")
  @Roles("admin", "manager", "reception", "coach", "trainer")
  get(@Param("id") id: string) {
    return this.facilities.get(id);
  }

  @Post()
  create(@Body() body: Record<string, unknown>) {
    return this.facilities.create(body);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.facilities.update(id, body);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.facilities.remove(id);
  }
}
