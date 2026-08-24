import { MockKnowledgeProvider } from "@chengta/ai";
import type { ChatRequest, ChatResponse } from "@chengta/shared";
import { Injectable } from "@nestjs/common";

@Injectable()
export class MockChatService {
  private readonly provider = new MockKnowledgeProvider();

  async answer(request: ChatRequest): Promise<ChatResponse> {
    const results = await this.provider.search({
      question: request.question,
      departmentId: request.departmentId,
      allowedSpaceIds: [`${request.departmentId}-l1`],
      maxVisibilityLevel: "L1",
    });
    const answer = await this.provider.answer({
      question: request.question,
      departmentId: request.departmentId,
      allowedSpaceIds: [`${request.departmentId}-l1`],
      maxVisibilityLevel: "L1",
      results,
    });
    return {
      answerId: crypto.randomUUID(),
      status: answer.status,
      sections: answer.sections,
      citations: answer.citations,
      message: answer.message,
    };
  }
}
