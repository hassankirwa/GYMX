import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { IsEmail, IsString, MinLength } from "class-validator";
import { CurrentUser } from "../../common/current-user.decorator";
import { JwtAuthGuard } from "../../common/jwt-auth.guard";
import type { AuthUser } from "../../common/types";
import { AuthService } from "./auth.service";

class LoginDto {
  @IsEmail()
  email!: string;
  @IsString()
  @MinLength(1)
  password!: string;
}

class RegisterDto {
  @IsString()
  firstName!: string;
  @IsString()
  lastName!: string;
  @IsEmail()
  email!: string;
  @IsString()
  @MinLength(6)
  password!: string;
}

class RefreshDto {
  @IsString()
  refreshToken!: string;
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("staff/login")
  staffLogin(@Body() body: LoginDto) {
    return this.auth.staffLogin(body.email, body.password);
  }

  @Post("member/register")
  memberRegister(@Body() body: RegisterDto) {
    return this.auth.memberRegister(body);
  }

  @Post("member/login")
  memberLogin(@Body() body: LoginDto) {
    return this.auth.memberLogin(body.email, body.password);
  }

  @Post("refresh")
  refresh(@Body() body: RefreshDto) {
    return this.auth.refresh(body.refreshToken);
  }

  @Post("logout")
  logout(@Body() body: Partial<RefreshDto>) {
    return this.auth.logout(body.refreshToken);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }
}
