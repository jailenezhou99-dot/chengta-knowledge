import type {
  CreateKnowledgeDocumentInput,
  CreateKnowledgeVersionInput,
  KnowledgeDocumentRecord,
  KnowledgeReviewDecision,
  KnowledgeReviewType,
  KnowledgeSpaceRecord,
} from "./knowledge.types.js";

export interface KnowledgeRepository {
  listSpaces(): Promise<KnowledgeSpaceRecord[]>;
  listDocuments(): Promise<KnowledgeDocumentRecord[]>;
  getDocument(documentId: string): Promise<KnowledgeDocumentRecord | null>;
  createDocument(
    input: CreateKnowledgeDocumentInput,
    actorId: string,
  ): Promise<KnowledgeDocumentRecord>;
  createVersion(
    documentId: string,
    input: CreateKnowledgeVersionInput,
    actorId: string,
  ): Promise<KnowledgeDocumentRecord>;
  submitVersion(versionId: string): Promise<KnowledgeDocumentRecord>;
  reviewVersion(
    versionId: string,
    type: KnowledgeReviewType,
    decision: KnowledgeReviewDecision,
    reviewerId: string,
    comment?: string,
  ): Promise<KnowledgeDocumentRecord>;
  publishVersion(versionId: string): Promise<KnowledgeDocumentRecord>;
  archiveVersion(versionId: string): Promise<KnowledgeDocumentRecord>;
}

export const KNOWLEDGE_REPOSITORY = Symbol("KNOWLEDGE_REPOSITORY");
