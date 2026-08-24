import { type CanActivate, type ExecutionContext, Inject, Injectable } from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import type { RequestWithUser } from "./request-user.js";
import { AUTH_COOKIE_NAME } from "./tokens.js";

function readCookie(cookieHeader: string | undefined, name: string): string | undefined {
  return cookieHeader
    ?.split(";")
    .map((part) => part.trim().split("="))
    .find(([key]) => key === name)
    ?.slice(1)
    .join("=");
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = readCookie(request.headers.cookie, AUTH_COOKIE_NAME);
    request.user = await this.authService.authenticate(token);
    return true;
  }
}
