import type { UserContext } from "@chengta/auth";
import type { Request } from "express";

export interface RequestWithUser extends Request {
  user?: UserContext;
}
