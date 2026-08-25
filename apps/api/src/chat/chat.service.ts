import { randomUUID } from "node:crypto";
import type { AiQuestionService } from "@chengta/ai";
import { resolveAllowedLevels, type UserContext } from "@chengta/auth";
import type { ChatRequest, ChatResponse } from "@chengta/shared";
import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { AI_QUESTION_SERVICE } from "./chat.tokens.js";

@Injectable()
export class ChatService {
  constructor(
    @Inject(AI_QUESTION_SERVICE)
    private readonly ai: Pick<AiQuestionService, "answer" | "getDocument">,
  ) {}

  async answer(user: UserContext, request: ChatRequest): Promise<ChatResponse> {
    if (
      !request ||
      typeof request.sessionId !== "string" ||
      !request.sessionId.trim() ||
      typeof request.departmentId !== "string" ||
      !request.departmentId.trim() ||
      typeof request.question !== "string" ||
      request.question.length > 1000
    ) {
      throw new BadRequestException("Invalid chat request");
    }
    const { allowedSpaceIds, maxVisibilityLevel } = this.scopeFor(user, request.departmentId);
    const response = await this.ai.answer({
      question: request.question,
      departmentId: request.departmentId,
      allowedSpaceIds,
      maxVisibilityLevel,
    });
    return { answerId: randomUUID(), ...response };
  }

  async getDocument(user: UserContext, documentId: string) {
    if (!documentId.trim()) throw new BadRequestException("Document ID is required");
    const { allowedSpaceIds } = this.scopeFor(user, "finance");
    const document = await this.ai.getDocument({
      documentId,
      departmentId: "finance",
      allowedSpaceIds,
    });
    if (!document) throw new NotFoundException("Published document not found or not authorized");
    return document;
  }

  private scopeFor(user: UserContext, departmentId: string) {
    const access = user.access.find((entry) => entry.departmentId === departmentId);
    const maxVisibilityLevel = access?.maxLevel ?? "L1";
    const cumulativeSpaces = resolveAllowedLevels(maxVisibilityLevel).map(
      (level) => `${departmentId}-${level.toLowerCase()}`,
    );
    return {
      maxVisibilityLevel,
      allowedSpaceIds: [
        ...new Set([...cumulativeSpaces, ...(access?.extraAuthorizedSpaceIds ?? [])]),
      ],
    };
  }
}
