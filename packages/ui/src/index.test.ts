import { describe, expect, it } from "vitest";
import { colors } from "./index";

describe("design tokens", () => {
  it("keeps the approved blue visual system", () => {
    expect(colors.blue).toBe("#0879D1");
    expect(colors.deepBlue).toBe("#174A73");
  });
});
