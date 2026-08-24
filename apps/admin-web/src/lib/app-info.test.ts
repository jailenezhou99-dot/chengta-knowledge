import { describe, expect, it } from "vitest";
import { adminSections } from "./app-info";

describe("admin application", () => {
  it("includes permission and audit administration", () => {
    expect(adminSections).toContain("四级权限");
    expect(adminSections).toContain("权限审计");
  });
});
