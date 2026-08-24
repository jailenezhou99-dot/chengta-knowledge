import type { UserContext } from "@chengta/auth";
import { Body, Controller, Get, Inject, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { SessionGuard } from "../auth/session.guard.js";
import { KnowledgeService } from "./knowledge.service.js";
import type {
  CreateKnowledgeDocumentInput,
  CreateKnowledgeVersionInput,
  KnowledgeReviewDecision,
  KnowledgeReviewType,
} from "./knowledge.types.js";

@UseGuards(SessionGuard)
@Controller("api/knowledge")
export class KnowledgeController {
  constructor(@Inject(KnowledgeService) private readonly service: KnowledgeService) {}

  @Get("spaces")
  spaces(@CurrentUser() user: UserContext) {
    return this.service.listSpaces(user);
  }

  @Get("documents")
  documents(@CurrentUser() user: UserContext) {
    return this.service.listDocuments(user);
  }

  @Get("documents/:documentId")
  document(@CurrentUser() user: UserContext, @Param("documentId") documentId: string) {
    return this.service.getDocument(user, documentId);
  }

  @Post("documents")
  createDocument(@CurrentUser() user: UserContext, @Body() input: CreateKnowledgeDocumentInput) {
    return this.service.createDocument(user, input);
  }

  @Post("documents/:documentId/versions")
  createVersion(
    @CurrentUser() user: UserContext,
    @Param("documentId") documentId: string,
    @Body() input: CreateKnowledgeVersionInput,
  ) {
    return this.service.createVersion(user, documentId, input);
  }

  @Post("versions/:versionId/submit")
  submit(@CurrentUser() user: UserContext, @Param("versionId") versionId: string) {
    return this.service.submitVersion(user, versionId);
  }

  @Post("versions/:versionId/reviews")
  review(
    @CurrentUser() user: UserContext,
    @Param("versionId") versionId: string,
    @Body()
    input: { type: KnowledgeReviewType; decision: KnowledgeReviewDecision; comment?: string },
  ) {
    return this.service.reviewVersion(user, versionId, input.type, input.decision, input.comment);
  }

  @Post("versions/:versionId/publish")
  publish(@CurrentUser() user: UserContext, @Param("versionId") versionId: string) {
    return this.service.publishVersion(user, versionId);
  }

  @Post("versions/:versionId/archive")
  archive(@CurrentUser() user: UserContext, @Param("versionId") versionId: string) {
    return this.service.archiveVersion(user, versionId);
  }
}
