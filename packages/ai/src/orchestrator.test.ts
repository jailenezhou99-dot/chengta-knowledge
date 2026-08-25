import { describe, expect, it } from "vitest";
import type {
  AnswerInput,
  KnowledgeProvider,
  ProviderAnswer,
  ProviderDocument,
  SearchInput,
  SearchResult,
} from "./index";
import { AiQuestionService } from "./orchestrator";

const l1Result: SearchResult = {
  documentId: "doc-l1",
  versionId: "version-l1",
  title: "公司付款制度",
  content: "付款须提交合同和发票。",
  version: "V1.0",
  effectiveDate: "2026-08-01",
  departmentId: "finance",
  knowledgeSpaceId: "finance-l1",
  visibilityLevel: "L1",
};

const l4Result: SearchResult = {
  ...l1Result,
  documentId: "doc-l4",
  versionId: "version-l4",
  title: "受限资金制度",
  departmentId: "finance",
  knowledgeSpaceId: "finance-l4",
  visibilityLevel: "L4",
};

class FakeProvider implements KnowledgeProvider {
  readonly answerInputs: AnswerInput[] = [];

  constructor(
    private readonly results: SearchResult[],
    private readonly providerAnswer: ProviderAnswer = {
      status: "answered",
      sections: {
        scenario: "合同付款",
        process: "提交后复核",
        materials: "合同和发票",
        standard: "按制度执行",
        exceptions: "退回补充",
        contact: "财务部",
      },
      citations: [
        {
          documentId: l1Result.documentId,
          versionId: l1Result.versionId,
          title: "供应商伪造标题",
          version: "wrong",
          effectiveDate: "1900-01-01",
        },
      ],
    },
  ) {}

  async search(_input: SearchInput) {
    return structuredClone(this.results);
  }

  async answer(input: AnswerInput) {
    this.answerInputs.push(structuredClone(input));
    return structuredClone(this.providerAnswer);
  }

  async getDocument(id: string): Promise<ProviderDocument> {
    return {
      id,
      title: "制度",
      content: "正文",
      departmentId: "finance",
      knowledgeSpaceId: "finance-l1",
      visibilityLevel: "L1",
    };
  }
}

const question = {
  question: "合同付款需要什么材料？",
  departmentId: "finance",
  allowedSpaceIds: ["finance-l1"],
  maxVisibilityLevel: "L1" as const,
};

describe("AiQuestionService", () => {
  it("filters search results before answering and canonicalizes valid citations", async () => {
    const provider = new FakeProvider([l1Result, l4Result]);
    const response = await new AiQuestionService(provider).answer(question);

    expect(provider.answerInputs[0]?.results).toEqual([l1Result]);
    expect(response.status).toBe("answered");
    expect(response.citations).toEqual([
      {
        documentId: l1Result.documentId,
        versionId: l1Result.versionId,
        title: l1Result.title,
        version: l1Result.version,
        effectiveDate: l1Result.effectiveDate,
      },
    ]);
  });

  it("refuses an answer containing an unknown citation", async () => {
    const provider = new FakeProvider([l1Result], {
      status: "answered",
      sections: {
        scenario: "x",
        process: "x",
        materials: "x",
        standard: "x",
        exceptions: "x",
        contact: "x",
      },
      citations: [
        {
          documentId: "unknown",
          versionId: "unknown",
          title: "越权资料",
          version: "V9",
          effectiveDate: "2026-01-01",
        },
      ],
    });

    await expect(new AiQuestionService(provider).answer(question)).resolves.toEqual({
      status: "no_evidence",
      citations: [],
      message: "当前知识库暂无可验证的制度依据，请联系财务确认。",
    });
  });

  it("does not call answer generation when no allowed evidence remains", async () => {
    const provider = new FakeProvider([l4Result]);
    const response = await new AiQuestionService(provider).answer(question);

    expect(provider.answerInputs).toHaveLength(0);
    expect(response.status).toBe("no_evidence");
    expect(response.citations).toEqual([]);
  });

  it("returns deterministic preflight responses", async () => {
    const provider = new FakeProvider([l1Result]);
    await expect(
      new AiQuestionService(provider).answer({ ...question, question: "  " }),
    ).resolves.toMatchObject({
      status: "needs_clarification",
    });
    await expect(
      new AiQuestionService(provider).answer({ ...question, departmentId: "hr" }),
    ).resolves.toEqual({
      status: "out_of_scope",
      citations: [],
      message: "首期仅支持财务制度与流程问题。",
    });
  });

  it("maps provider exceptions to a safe error", async () => {
    const provider = new FakeProvider([]);
    provider.search = async () => {
      throw new Error("secret upstream details");
    };

    await expect(new AiQuestionService(provider).answer(question)).resolves.toEqual({
      status: "provider_error",
      citations: [],
      message: "问答服务暂时不可用，请稍后重试。",
    });
  });

  it("returns source content only when its department and space are authorized", async () => {
    const service = new AiQuestionService(new FakeProvider([l1Result]));
    await expect(
      service.getDocument({
        documentId: "doc-l1",
        departmentId: "finance",
        allowedSpaceIds: ["finance-l1"],
      }),
    ).resolves.toMatchObject({ content: "正文", knowledgeSpaceId: "finance-l1" });
    await expect(
      service.getDocument({
        documentId: "doc-l1",
        departmentId: "finance",
        allowedSpaceIds: ["finance-l2"],
      }),
    ).resolves.toBeNull();
  });
});
