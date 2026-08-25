import type { ChatResponse, Citation } from "@chengta/shared";
import type { KnowledgeProvider, ProviderDocument, SearchInput, SearchResult } from "./provider.js";

export type AiQuestionResponse = Omit<ChatResponse, "answerId">;

const noEvidence = (): AiQuestionResponse => ({
  status: "no_evidence",
  citations: [],
  message: "当前知识库暂无可验证的制度依据，请联系财务确认。",
});

function canonicalCitation(result: SearchResult, excerpt?: string): Citation {
  return {
    documentId: result.documentId,
    versionId: result.versionId,
    title: result.title,
    version: result.version,
    effectiveDate: result.effectiveDate,
    ...(excerpt ? { excerpt } : {}),
  };
}

export class AiQuestionService {
  constructor(private readonly provider: KnowledgeProvider) {}

  async answer(input: SearchInput): Promise<AiQuestionResponse> {
    const question = input.question.trim();
    if (!question) {
      return {
        status: "needs_clarification",
        citations: [],
        clarificationQuestion: "请补充您想了解的财务事项。",
        message: "问题内容不能为空。",
      };
    }
    if (input.departmentId !== "finance") {
      return {
        status: "out_of_scope",
        citations: [],
        message: "首期仅支持财务制度与流程问题。",
      };
    }

    try {
      const allowedSpaceIds = new Set(input.allowedSpaceIds);
      const searched = await this.provider.search({ ...input, question });
      const results = searched.filter(
        (result) =>
          result.departmentId === input.departmentId &&
          allowedSpaceIds.has(result.knowledgeSpaceId),
      );
      if (results.length === 0) return noEvidence();

      const providerAnswer = await this.provider.answer({ ...input, question, results });
      if (providerAnswer.status !== "answered") {
        if (providerAnswer.status === "needs_clarification") {
          return {
            status: "needs_clarification",
            citations: [],
            clarificationQuestion:
              providerAnswer.clarificationQuestion ?? "请补充业务场景、款项类型或当前办理阶段。",
            message: "需要更多信息才能匹配到准确制度。",
          };
        }
        if (providerAnswer.status === "forbidden") {
          return {
            status: "forbidden",
            citations: [],
            message: "您当前无权查询相关资料。",
          };
        }
        if (providerAnswer.status === "out_of_scope") {
          return {
            status: "out_of_scope",
            citations: [],
            message: "首期仅支持财务制度与流程问题。",
          };
        }
        if (providerAnswer.status === "provider_error") {
          return {
            status: "provider_error",
            citations: [],
            message: "问答服务暂时不可用，请稍后重试。",
          };
        }
        return noEvidence();
      }
      if (!providerAnswer.sections || providerAnswer.citations.length === 0) return noEvidence();

      const evidenceByVersion = new Map(
        results.map((result) => [`${result.documentId}:${result.versionId}`, result]),
      );
      const citations: Citation[] = [];
      for (const citation of providerAnswer.citations) {
        const result = evidenceByVersion.get(`${citation.documentId}:${citation.versionId}`);
        if (!result) return noEvidence();
        citations.push(canonicalCitation(result, citation.excerpt));
      }

      return {
        status: "answered",
        sections: providerAnswer.sections,
        citations,
      };
    } catch {
      return {
        status: "provider_error",
        citations: [],
        message: "问答服务暂时不可用，请稍后重试。",
      };
    }
  }

  async getDocument(input: {
    documentId: string;
    departmentId: string;
    allowedSpaceIds: string[];
  }): Promise<ProviderDocument | null> {
    try {
      const document = await this.provider.getDocument(input.documentId);
      if (
        !document.departmentId ||
        !document.knowledgeSpaceId ||
        document.departmentId !== input.departmentId ||
        !input.allowedSpaceIds.includes(document.knowledgeSpaceId)
      ) {
        return null;
      }
      return document;
    } catch {
      return null;
    }
  }
}
