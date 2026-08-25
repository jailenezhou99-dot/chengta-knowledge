import type { VisibilityLevel } from "@chengta/shared";

export type KnowledgeVersionStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "REJECTED"
  | "PUBLISHED"
  | "ARCHIVED";

export type KnowledgeReviewType = "CONTENT" | "PERMISSION";
export type KnowledgeReviewDecision = "APPROVED" | "REJECTED";

export interface KnowledgeSpaceRecord {
  id: string;
  departmentId: string;
  name: string;
  visibilityLevel: VisibilityLevel;
}

export interface KnowledgeReviewRecord {
  type: KnowledgeReviewType;
  decision: KnowledgeReviewDecision;
  reviewerId: string;
  comment?: string;
  reviewedAt: string;
}

export interface KnowledgeVersionRecord {
  id: string;
  version: string;
  content: string;
  visibilityLevel: VisibilityLevel;
  status: KnowledgeVersionStatus;
  effectiveDate?: string;
  reviewDate?: string;
  objectKey?: string;
  sourceFileName?: string;
  sourceMimeType?: string;
  sourceSize?: number;
  reviews: KnowledgeReviewRecord[];
  createdAt: string;
  createdBy: string;
}

export interface KnowledgeDocumentRecord {
  id: string;
  departmentId: string;
  knowledgeSpaceId: string;
  title: string;
  documentType: string;
  ownerId: string;
  versions: KnowledgeVersionRecord[];
  createdAt: string;
  createdBy: string;
}

export interface CreateKnowledgeDocumentInput {
  departmentId: string;
  knowledgeSpaceId: string;
  title: string;
  documentType: string;
  ownerId: string;
  version: string;
  content: string;
  visibilityLevel: VisibilityLevel;
  objectKey?: string;
  sourceFileName?: string;
  sourceMimeType?: string;
  sourceSize?: number;
}

export interface CreateKnowledgeVersionInput {
  version: string;
  content: string;
  visibilityLevel: VisibilityLevel;
  objectKey?: string;
  sourceFileName?: string;
  sourceMimeType?: string;
  sourceSize?: number;
}
