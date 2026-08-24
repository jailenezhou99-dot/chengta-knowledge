import { describe, expect, it } from "vitest";
import { VisibilityLevel } from "./generated/prisma/enums";

describe("database contracts", () => {
  it("generates all four visibility levels", () => {
    expect(Object.values(VisibilityLevel)).toEqual(["L1", "L2", "L3", "L4"]);
  });
});
