import { DevAuthProvider, SessionTokenService } from "@chengta/auth";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { AuthService } from "./auth.service.js";

function createService(nodeEnv = "development", allowDevelopmentLogin = false) {
  return new AuthService(
    new DevAuthProvider(),
    new SessionTokenService("development-test-secret"),
    { nodeEnv, allowDevelopmentLogin },
  );
}

describe("AuthService", () => {
  it("creates and authenticates a development session", async () => {
    const service = createService();
    const session = await service.createDevelopmentSession("user-finance-manager");
    const user = await service.authenticate(session.token);
    expect(user.id).toBe("user-finance-manager");
    expect(service.getDepartmentScopes(user, "finance").allowedLevels).toEqual(["L1", "L2", "L3"]);
  });

  it("rejects development login in production", async () => {
    await expect(createService("production").listDevelopmentUsers()).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("allows fixture login in production only with the explicit UAT gate", async () => {
    await expect(createService("production", true).listDevelopmentUsers()).resolves.toHaveLength(5);
  });

  it("rejects missing sessions", async () => {
    await expect(createService().authenticate(undefined)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
