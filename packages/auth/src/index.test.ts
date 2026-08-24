import { describe, expect, it } from "vitest";
import { canAccessDocument, resolveAllowedLevels } from "./index";

describe("four-level access", () => {
  it("inherits lower levels inside the same department", () => {
    expect(resolveAllowedLevels("L3")).toEqual(["L1", "L2", "L3"]);
  });

  it("does not inherit another department's internal access", () => {
    expect(
      canAccessDocument([{ departmentId: "hr", maxLevel: "L3" }], {
        departmentId: "finance",
        knowledgeSpaceId: "finance-l2",
        visibilityLevel: "L2",
      }),
    ).toBe(false);
  });

  it("allows company-wide L1 documents", () => {
    expect(
      canAccessDocument([], {
        departmentId: "finance",
        knowledgeSpaceId: "finance-l1",
        visibilityLevel: "L1",
      }),
    ).toBe(true);
  });
});
