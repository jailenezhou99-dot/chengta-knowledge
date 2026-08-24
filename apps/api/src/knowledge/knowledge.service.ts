import { resolveAllowedLevels, type UserContext } from "@chengta/auth";
import { ForbiddenException, Inject, Injectable } from "@nestjs/common";
import { KNOWLEDGE_REPOSITORY, type KnowledgeRepository } from "./knowledge.repository.js";
import type {
  CreateKnowledgeDocumentInput,
  CreateKnowledgeVersionInput,
  KnowledgeReviewDecision,
  KnowledgeReviewType,
} from "./knowledge.types.js";

@Injectable()
export class KnowledgeService {
  constructor(@Inject(KNOWLEDGE_REPOSITORY) private readonly repository: KnowledgeRepository) {}

  listSpaces(user: UserContext) {
    this.requireFinanceManager(user);
    return this.repository.listSpaces();
  }

  listDocuments(user: UserContext) {
    this.requireFinanceManager(user);
    return this.repository.listDocuments();
  }

  getDocument(user: UserContext, documentId: string) {
    this.requireFinanceManager(user);
    return this.repository.getDocument(documentId);
  }

  createDocument(user: UserContext, input: CreateKnowledgeDocumentInput) {
    this.requireFinanceManager(user);
    return this.repository.createDocument(input, user.id);
  }

  createVersion(user: UserContext, documentId: string, input: CreateKnowledgeVersionInput) {
    this.requireFinanceManager(user);
    return this.repository.createVersion(documentId, input, user.id);
  }

  submitVersion(user: UserContext, versionId: string) {
    this.requireFinanceManager(user);
    return this.repository.submitVersion(versionId);
  }

  reviewVersion(
    user: UserContext,
    versionId: string,
    type: KnowledgeReviewType,
    decision: KnowledgeReviewDecision,
    comment?: string,
  ) {
    this.requireFinanceManager(user);
    return this.repository.reviewVersion(versionId, type, decision, user.id, comment);
  }

  publishVersion(user: UserContext, versionId: string) {
    this.requireFinanceManager(user);
    return this.repository.publishVersion(versionId);
  }

  archiveVersion(user: UserContext, versionId: string) {
    this.requireFinanceManager(user);
    return this.repository.archiveVersion(versionId);
  }

  private requireFinanceManager(user: UserContext) {
    const access = user.access.find((entry) => entry.departmentId === "finance");
    if (!access || !resolveAllowedLevels(access.maxLevel).includes("L3")) {
      throw new ForbiddenException("Finance L3 access is required");
    }
  }
}
