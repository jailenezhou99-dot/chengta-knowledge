import type { UserContext } from "@chengta/auth";
import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { RequestWithUser } from "./request-user.js";

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserContext => {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    if (!request.user) throw new Error("CurrentUser used without SessionGuard");
    return request.user;
  },
);
