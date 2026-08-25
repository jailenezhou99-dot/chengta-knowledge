import type { UserContext } from "@chengta/auth";
import { Body, Controller, Get, Inject, Param, Post, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { AuthService } from "./auth.service.js";
import { CurrentUser } from "./current-user.decorator.js";
import { SessionGuard } from "./session.guard.js";
import { AUTH_COOKIE_NAME } from "./tokens.js";

function secureCookie() {
  const configured = process.env.AUTH_COOKIE_SECURE;
  return configured === undefined ? process.env.NODE_ENV === "production" : configured === "true";
}

@Controller("api/auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Get("dev-users")
  listDevelopmentUsers() {
    return this.authService.listDevelopmentUsers();
  }

  @Post("dev-login")
  async developmentLogin(
    @Body() body: { userId: string },
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.authService.createDevelopmentSession(body.userId);
    response.cookie(AUTH_COOKIE_NAME, session.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookie(),
      maxAge: 8 * 60 * 60 * 1000,
      path: "/",
    });
    return { user: session.user };
  }

  @UseGuards(SessionGuard)
  @Get("me")
  me(@CurrentUser() user: UserContext) {
    return { user };
  }

  @UseGuards(SessionGuard)
  @Get("scopes/:departmentId")
  scopes(@CurrentUser() user: UserContext, @Param("departmentId") departmentId: string) {
    return this.authService.getDepartmentScopes(user, departmentId);
  }

  @Post("logout")
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookie(),
      path: "/",
    });
  }
}
