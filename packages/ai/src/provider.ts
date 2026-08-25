import type { AnswerSections, ChatResponse, Citation, VisibilityLevel } from "@chengta/shared";

export interface SearchInput {
  question: string;
  departmentId: string;
  allowedSpaceIds: string[];
  maxVisibilityLevel: VisibilityLevel;
}

export interface SearchResult {
  documentId: string;
  versionId: string;
  title: string;
  content: string;
  version: string;
  effectiveDate: string;
  departmentId: string;
  knowledgeSpaceId: string;
  visibilityLevel: VisibilityLevel;
}

export interface AnswerInput extends SearchInput {
  results: SearchResult[];
}

export interface ProviderAnswer {
  sections?: AnswerSections;
  citations: Citation[];
  status: ChatResponse["status"];
  clarificationQuestion?: string;
  message?: string;
}

export interface ProviderDocument {
  id: string;
  title: string;
  content: string;
  versionId?: string;
  version?: string;
  effectiveDate?: string;
  departmentId?: string;
  knowledgeSpaceId?: string;
  visibilityLevel?: VisibilityLevel;
}

export interface KnowledgeProvider {
  search(input: SearchInput): Promise<SearchResult[]>;
  answer(input: AnswerInput): Promise<ProviderAnswer>;
  getDocument(id: string): Promise<ProviderDocument>;
}

export class MockKnowledgeProvider implements KnowledgeProvider {
  async search(input: SearchInput): Promise<SearchResult[]> {
    if (!input.question.trim()) return [];
    return [
      {
        documentId: "mock-document",
        versionId: "mock-version",
        title: "模拟财务制度",
        content: "这是仅供开发测试使用的模拟资料。",
        version: "V1.0",
        effectiveDate: "2026-08-01",
        departmentId: input.departmentId,
        knowledgeSpaceId: input.allowedSpaceIds[0] ?? "finance-l1",
        visibilityLevel: "L1",
      },
    ];
  }

  async answer(input: AnswerInput): Promise<ProviderAnswer> {
    if (input.results.length === 0) {
      return { status: "no_evidence", citations: [], message: "当前知识库暂无可靠依据" };
    }
    const result = input.results[0];
    return {
      status: "answered",
      sections: {
        scenario: "模拟适用场景",
        process: "模拟办理流程",
        materials: "模拟所需材料",
        standard: "模拟制度标准",
        exceptions: "模拟异常处理",
        contact: "请咨询财务",
      },
      citations: [
        {
          documentId: result.documentId,
          versionId: result.versionId,
          title: result.title,
          version: result.version,
          effectiveDate: result.effectiveDate,
        },
      ],
    };
  }

  async getDocument(id: string): Promise<ProviderDocument> {
    return {
      id,
      title: "模拟财务制度",
      content: "模拟资料正文",
      versionId: "mock-version",
      version: "V1.0",
      effectiveDate: "2026-08-01",
      departmentId: "finance",
      knowledgeSpaceId: "finance-l1",
      visibilityLevel: "L1",
    };
  }
}
