import { describe, expect, it } from "vitest";
import { SessionTokenService } from "./session.js";

describe("SessionTokenService", () => {
  const service = new SessionTokenService("development-test-secret");
  const now = Date.UTC(2026, 7, 24, 8, 0, 0);

  it("signs and verifies an unexpired session", () => {
    const token = service.sign("user-general", 3600, now);
    expect(service.verify(token, now + 30_000)?.userId).toBe("user-general");
  });

  it("rejects an expired session", () => {
    const token = service.sign("user-general", 60, now);
    expect(service.verify(token, now + 61_000)).toBeNull();
  });

  it("rejects a modified token", () => {
    const token = service.sign("user-general", 3600, now);
    expect(service.verify(`${token}tampered`, now)).toBeNull();
  });

  it("rejects weak signing secrets", () => {
    expect(() => new SessionTokenService("too-short")).toThrow(/at least 16/);
  });
});
