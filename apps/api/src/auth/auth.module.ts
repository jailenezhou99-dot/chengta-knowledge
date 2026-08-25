import { DevAuthProvider, SessionTokenService } from "@chengta/auth";
import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { SessionGuard } from "./session.guard.js";
import { AUTH_PROVIDER, AUTH_RUNTIME_OPTIONS, SESSION_TOKEN_SERVICE } from "./tokens.js";

function sessionSecret() {
  const configured = process.env.AUTH_SESSION_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SESSION_SECRET is required in production");
  }
  return "development-only-session-secret";
}

@Module({
  controllers: [AuthController],
  providers: [
    { provide: AUTH_PROVIDER, useFactory: () => new DevAuthProvider() },
    { provide: SESSION_TOKEN_SERVICE, useFactory: () => new SessionTokenService(sessionSecret()) },
    {
      provide: AUTH_RUNTIME_OPTIONS,
      useFactory: () => ({
        nodeEnv: process.env.NODE_ENV ?? "development",
        allowDevelopmentLogin: process.env.AUTH_ALLOW_DEV_LOGIN === "true",
      }),
    },
    AuthService,
    SessionGuard,
  ],
  exports: [AuthService, SessionGuard],
})
export class AuthModule {}
