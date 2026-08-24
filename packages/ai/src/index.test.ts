import { describe, expect, it } from "vitest";
import { MockKnowledgeProvider } from "./index";

describe("MockKnowledgeProvider", () => {
  it("returns the frozen answer shape", async () => {
    const provider = new MockKnowledgeProvider();
    const results = await provider.search({
      question: "合同付款需要什么材料？",
      departmentId: "finance",
      allowedSpaceIds: ["finance-l1"],
      maxVisibilityLevel: "L1",
    });
    const answer = await provider.answer({
      question: "合同付款需要什么材料？",
      departmentId: "finance",
      allowedSpaceIds: ["finance-l1"],
      maxVisibilityLevel: "L1",
      results,
    });
    expect(answer.status).toBe("answered");
    expect(answer.sections?.materials).toBeTruthy();
    expect(answer.citations).toHaveLength(1);
  });
});
