import { describe, expect, it } from "vitest";
import { answerStatuses, feedbackStatuses, visibilityLevels } from "./contracts";

describe("frozen public contracts", () => {
  it("keeps the four visibility levels", () => {
    expect(visibilityLevels).toEqual(["L1", "L2", "L3", "L4"]);
  });

  it("keeps optional feedback non-coercive", () => {
    expect(feedbackStatuses).toEqual(["solved", "unsolved", "unrated"]);
  });

  it("contains safe answer outcomes", () => {
    expect(answerStatuses).toContain("no_evidence");
    expect(answerStatuses).toContain("forbidden");
    expect(answerStatuses).toContain("out_of_scope");
  });
});
