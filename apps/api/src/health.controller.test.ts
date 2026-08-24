import { describe, expect, it } from "vitest";
import { HealthController } from "./health.controller.js";

describe("HealthController", () => {
  it("returns the API health contract", () => {
    expect(new HealthController().getHealth()).toEqual({ status: "ok", service: "api" });
  });
});
