import { describe, expect, it } from "vitest";
import { MockChatService } from "./chat.service.js";

describe("MockChatService", () => {
  it("returns a shared ChatResponse", async () => {
    const response = await new MockChatService().answer({
      sessionId: "session-1",
      departmentId: "finance",
      question: "合同付款需要什么材料？",
    });
    expect(response.status).toBe("answered");
    expect(response.citations).toHaveLength(1);
  });
});
