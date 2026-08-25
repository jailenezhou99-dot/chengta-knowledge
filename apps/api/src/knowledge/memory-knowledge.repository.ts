import { randomUUID } from "node:crypto";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { KnowledgeRepository } from "./knowledge.repository.js";
import type {
  CreateKnowledgeDocumentInput,
  CreateKnowledgeVersionInput,
  KnowledgeDocumentRecord,
  KnowledgeReviewDecision,
  KnowledgeReviewType,
  KnowledgeSpaceRecord,
  KnowledgeVersionRecord,
} from "./knowledge.types.js";

const spaces: KnowledgeSpaceRecord[] = [
  { id: "finance-l1", departmentId: "finance", name: "财务－L1 公司通用", visibilityLevel: "L1" },
  { id: "finance-l2", departmentId: "finance", name: "财务－L2 部门内部", visibilityLevel: "L2" },
  { id: "finance-l3", departmentId: "finance", name: "财务－L3 管理层", visibilityLevel: "L3" },
  { id: "finance-l4", departmentId: "finance", name: "财务－L4 受限", visibilityLevel: "L4" },
];

function clone<T>(value: T): T {
  return structuredClone(value);
}

export class MemoryKnowledgeRepository implements KnowledgeRepository {
  private readonly documents = new Map<string, KnowledgeDocumentRecord>();

  async listSpaces() {
    return clone(spaces);
  }

  async listDocuments() {
    return clone([...this.documents.values()]);
  }

  async getDocument(documentId: string) {
    const document = this.documents.get(documentId);
    return document ? clone(document) : null;
  }

  async createDocument(input: CreateKnowledgeDocumentInput, actorId: string) {
    const space = spaces.find((item) => item.id === input.knowledgeSpaceId);
    if (!space || space.departmentId !== input.departmentId) {
      throw new BadRequestException("Knowledge space does not belong to department");
    }
    if (space.visibilityLevel !== input.visibilityLevel) {
      throw new BadRequestException("Version level must match knowledge space level");
    }
    const now = new Date().toISOString();
    const document: KnowledgeDocumentRecord = {
      id: randomUUID(),
      departmentId: input.departmentId,
      knowledgeSpaceId: input.knowledgeSpaceId,
      title: input.title,
      documentType: input.documentType,
      ownerId: input.ownerId,
      createdAt: now,
      createdBy: actorId,
      versions: [this.newVersion(input, actorId, now)],
    };
    this.documents.set(document.id, document);
    return clone(document);
  }

  async createVersion(documentId: string, input: CreateKnowledgeVersionInput, actorId: string) {
    const document = this.requireDocument(documentId);
    if (document.versions.some((version) => version.version === input.version)) {
      throw new BadRequestException("Version already exists");
    }
    const space = spaces.find((item) => item.id === document.knowledgeSpaceId);
    if (!space || space.visibilityLevel !== input.visibilityLevel) {
      throw new BadRequestException("Version level must match knowledge space level");
    }
    document.versions.push(this.newVersion(input, actorId));
    return clone(document);
  }

  async submitVersion(versionId: string) {
    const { document, version } = this.requireVersion(versionId);
    if (!["DRAFT", "REJECTED"].includes(version.status)) {
      throw new BadRequestException("Only draft or rejected versions can be submitted");
    }
    version.status = "PENDING_REVIEW";
    version.reviews = [];
    return clone(document);
  }

  async reviewVersion(
    versionId: string,
    type: KnowledgeReviewType,
    decision: KnowledgeReviewDecision,
    reviewerId: string,
    comment?: string,
  ) {
    const { document, version } = this.requireVersion(versionId);
    if (version.status !== "PENDING_REVIEW") {
      throw new BadRequestException("Only pending versions can be reviewed");
    }
    version.reviews = version.reviews.filter((review) => review.type !== type);
    version.reviews.push({
      type,
      decision,
      reviewerId,
      comment,
      reviewedAt: new Date().toISOString(),
    });
    if (decision === "REJECTED") version.status = "REJECTED";
    return clone(document);
  }

  async publishVersion(versionId: string) {
    const { document, version } = this.requireVersion(versionId);
    if (version.status !== "PENDING_REVIEW") {
      throw new BadRequestException("Only pending versions can be published");
    }
    const approved = new Set(
      version.reviews
        .filter((review) => review.decision === "APPROVED")
        .map((review) => review.type),
    );
    if (!approved.has("CONTENT") || !approved.has("PERMISSION")) {
      throw new BadRequestException("Content and permission approvals are required");
    }
    for (const other of document.versions) {
      if (other.status === "PUBLISHED") other.status = "ARCHIVED";
    }
    version.status = "PUBLISHED";
    return clone(document);
  }

  async archiveVersion(versionId: string) {
    const { document, version } = this.requireVersion(versionId);
    if (version.status !== "PUBLISHED") {
      throw new BadRequestException("Only published versions can be archived");
    }
    version.status = "ARCHIVED";
    return clone(document);
  }

  private newVersion(
    input: Pick<
      CreateKnowledgeDocumentInput,
      | "version"
      | "content"
      | "visibilityLevel"
      | "objectKey"
      | "sourceFileName"
      | "sourceMimeType"
      | "sourceSize"
    >,
    actorId: string,
    createdAt = new Date().toISOString(),
  ): KnowledgeVersionRecord {
    return {
      id: randomUUID(),
      version: input.version,
      content: input.content,
      objectKey: input.objectKey,
      sourceFileName: input.sourceFileName,
      sourceMimeType: input.sourceMimeType,
      sourceSize: input.sourceSize,
      visibilityLevel: input.visibilityLevel,
      status: "DRAFT",
      reviews: [],
      createdAt,
      createdBy: actorId,
    };
  }

  private requireDocument(documentId: string) {
    const document = this.documents.get(documentId);
    if (!document) throw new NotFoundException("Document not found");
    return document;
  }

  private requireVersion(versionId: string) {
    for (const document of this.documents.values()) {
      const version = document.versions.find((item) => item.id === versionId);
      if (version) return { document, version };
    }
    throw new NotFoundException("Document version not found");
  }
}
