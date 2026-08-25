import type { AiQuestionResponse, SearchInput } from "@chengta/ai";
import type { UserContext } from "@chengta/auth";
import { describe, expect, it } from "vitest";
import { ChatService } from "./chat.service.js";

class FakeAiQuestionService {
  readonly inputs: SearchInput[] = [];

  async answer(input: SearchInput): Promise<AiQuestionResponse> {
    this.inputs.push(structuredClone(input));
    return { status: "no_evidence", citations: [] };
  }

  async getDocument() {
    return null;
  }
}

const request = {
  sessionId: "session-1",
  departmentId: "finance",
  question: "合同付款需要什么材料？",
};

function user(access: UserContext["access"]): UserContext {
  return {
    id: "user-1",
    email: "user@example.invalid",
    name: "测试用户",
    homeDepartmentId: "sales",
    access,
  };
}

describe("ChatService", () => {
  it("grants company-wide L1 to a user without finance access", async () => {
    const ai = new FakeAiQuestionService();
    const response = await new ChatService(ai).answer(
      user([{ departmentId: "hr", maxLevel: "L2" }]),
      request,
    );

    expect(response.answerId).toBeTruthy();
    expect(ai.inputs[0]?.allowedSpaceIds).toEqual(["finance-l1"]);
    expect(ai.inputs[0]?.maxVisibilityLevel).toBe("L1");
  });

  it("derives cumulative finance spaces through L3", async () => {
    const ai = new FakeAiQuestionService();
    await new ChatService(ai).answer(user([{ departmentId: "finance", maxLevel: "L3" }]), request);

    expect(ai.inputs[0]).toMatchObject({
      departmentId: "finance",
      allowedSpaceIds: ["finance-l1", "finance-l2", "finance-l3"],
      maxVisibilityLevel: "L3",
    });
  });

  it("adds explicit space grants without raising the cumulative level", async () => {
    const ai = new FakeAiQuestionService();
    await new ChatService(ai).answer(
      user([
        {
          departmentId: "finance",
          maxLevel: "L1",
          extraAuthorizedSpaceIds: ["finance-special-contracts"],
        },
      ]),
      request,
    );

    expect(ai.inputs[0]?.allowedSpaceIds).toEqual(["finance-l1", "finance-special-contracts"]);
    expect(ai.inputs[0]?.maxVisibilityLevel).toBe("L1");
  });

  it("passes non-finance requests to the deterministic out-of-scope policy", async () => {
    const ai = new FakeAiQuestionService();
    await new ChatService(ai).answer(user([]), { ...request, departmentId: "hr" });

    expect(ai.inputs[0]).toMatchObject({ departmentId: "hr", allowedSpaceIds: ["hr-l1"] });
  });
});
