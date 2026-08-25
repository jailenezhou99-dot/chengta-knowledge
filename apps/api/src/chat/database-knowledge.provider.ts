import type {
  AnswerInput,
  KnowledgeProvider,
  ProviderAnswer,
  ProviderDocument,
  SearchInput,
  SearchResult,
} from "@chengta/ai";
import {
  type Document,
  DocumentStatus,
  type DocumentVersion,
  type PrismaClient,
} from "@chengta/database";

type SearchableVersion = DocumentVersion & { document: Document };
type ScoredResult = { score: number; result: SearchResult };

const labels = {
  scenario: "适用场景",
  process: "操作步骤",
  materials: "所需材料",
  standard: "判断标准",
  exceptions: "异常处理",
  contact: "协助对象",
} as const;

function normalized(value: string) {
  return value.toLowerCase().replace(/[\s，。！？、：；,.!?;:（）()《》]/g, "");
}

export function searchTerms(question: string): string[] {
  const value = normalized(question);
  const terms = new Set<string>();
  for (const keyword of [
    "报销",
    "付款",
    "发票",
    "借款",
    "核销",
    "预算",
    "合同",
    "结算",
    "材料",
    "流程",
  ]) {
    if (value.includes(keyword)) terms.add(keyword);
  }
  for (let size = 2; size <= Math.min(4, value.length); size += 1) {
    for (let index = 0; index + size <= value.length; index += 1) {
      terms.add(value.slice(index, index + size));
    }
  }
  return [...terms].filter((term) => term.length >= 2);
}

export function evidenceScore(question: string, title: string, content: string): number {
  const titleValue = normalized(title);
  const contentValue = normalized(content);
  return searchTerms(question).reduce(
    (score, term) =>
      score + (titleValue.includes(term) ? 5 : 0) + (contentValue.includes(term) ? 1 : 0),
    0,
  );
}

function section(content: string, label: string): string | undefined {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = content.match(new RegExp(`${escaped}[：:]([^。\\n]+)`));
  return match?.[1]?.trim();
}

export class DatabaseKnowledgeProvider implements KnowledgeProvider {
  constructor(private readonly prisma: PrismaClient) {}

  async search(input: SearchInput): Promise<SearchResult[]> {
    const versions = await this.prisma.documentVersion.findMany({
      where: {
        status: DocumentStatus.PUBLISHED,
        document: {
          departmentId: input.departmentId,
          knowledgeSpaceId: { in: input.allowedSpaceIds },
          status: DocumentStatus.PUBLISHED,
        },
      },
      include: { document: true },
    });
    return versions
      .map(
        (version: SearchableVersion): ScoredResult => ({
          score: evidenceScore(input.question, version.document.title, version.content ?? ""),
          result: {
            documentId: version.documentId,
            versionId: version.id,
            title: version.document.title,
            content: version.content ?? "",
            version: version.version,
            effectiveDate: (version.effectiveDate ?? version.createdAt).toISOString().slice(0, 10),
            departmentId: version.document.departmentId,
            knowledgeSpaceId: version.document.knowledgeSpaceId,
            visibilityLevel: version.visibilityLevel,
          } satisfies SearchResult,
        }),
      )
      .filter((item: ScoredResult) => item.score > 0 && item.result.content.trim())
      .sort((left: ScoredResult, right: ScoredResult) => right.score - left.score)
      .slice(0, 5)
      .map((item: ScoredResult) => item.result);
  }

  async answer(input: AnswerInput): Promise<ProviderAnswer> {
    const evidence = input.results[0];
    if (!evidence) return { status: "no_evidence", citations: [] };
    const excerpt = evidence.content.slice(0, 800);
    const fallback = `请参照《${evidence.title}》：${excerpt}`;
    return {
      status: "answered",
      sections: {
        scenario: section(evidence.content, labels.scenario) ?? fallback,
        process: section(evidence.content, labels.process) ?? fallback,
        materials: section(evidence.content, labels.materials) ?? fallback,
        standard: section(evidence.content, labels.standard) ?? fallback,
        exceptions:
          section(evidence.content, labels.exceptions) ?? "资料未单列异常规则，请咨询财务确认。",
        contact: section(evidence.content, labels.contact) ?? "请咨询财务制度负责人。",
      },
      citations: [
        {
          documentId: evidence.documentId,
          versionId: evidence.versionId,
          title: evidence.title,
          version: evidence.version,
          effectiveDate: evidence.effectiveDate,
          excerpt: excerpt.slice(0, 240),
        },
      ],
    };
  }

  async getDocument(id: string): Promise<ProviderDocument> {
    const version = await this.prisma.documentVersion.findFirst({
      where: {
        documentId: id,
        status: DocumentStatus.PUBLISHED,
        document: { status: DocumentStatus.PUBLISHED },
      },
      include: { document: true },
      orderBy: { effectiveDate: "desc" },
    });
    if (!version) throw new Error("Published document not found");
    return {
      id: version.documentId,
      title: version.document.title,
      content: version.content ?? "",
      versionId: version.id,
      version: version.version,
      effectiveDate: (version.effectiveDate ?? version.createdAt).toISOString().slice(0, 10),
      departmentId: version.document.departmentId,
      knowledgeSpaceId: version.document.knowledgeSpaceId,
      visibilityLevel: version.visibilityLevel,
    };
  }
}
