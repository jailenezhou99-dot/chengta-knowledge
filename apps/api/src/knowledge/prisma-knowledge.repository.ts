import {
  type DocumentReview,
  DocumentStatus,
  type DocumentVersion,
  type KnowledgeSpace,
  type Prisma,
  type PrismaClient,
  ReviewDecision,
  ReviewType,
} from "@chengta/database";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { KnowledgeRepository } from "./knowledge.repository.js";
import type {
  CreateKnowledgeDocumentInput,
  CreateKnowledgeVersionInput,
  KnowledgeDocumentRecord,
  KnowledgeReviewDecision,
  KnowledgeReviewType,
  KnowledgeVersionStatus,
} from "./knowledge.types.js";

const documentInclude = {
  versions: {
    include: { reviews: true },
    orderBy: { createdAt: "asc" as const },
  },
} satisfies Prisma.DocumentInclude;

type LoadedReview = DocumentReview;
type LoadedVersion = DocumentVersion & { reviews: LoadedReview[] };
type LoadedDocument = {
  id: string;
  departmentId: string;
  knowledgeSpaceId: string;
  title: string;
  documentType: string;
  ownerId: string | null;
  createdAt: Date;
  createdBy: string | null;
  versions: LoadedVersion[];
};

function versionStatus(status: DocumentStatus): KnowledgeVersionStatus {
  return status === DocumentStatus.EXPIRED ? "ARCHIVED" : status;
}

function mapDocument(document: LoadedDocument): KnowledgeDocumentRecord {
  return {
    id: document.id,
    departmentId: document.departmentId,
    knowledgeSpaceId: document.knowledgeSpaceId,
    title: document.title,
    documentType: document.documentType,
    ownerId: document.ownerId ?? "",
    createdAt: document.createdAt.toISOString(),
    createdBy: document.createdBy ?? "",
    versions: document.versions.map((version: LoadedVersion) => ({
      id: version.id,
      version: version.version,
      content: version.content ?? "",
      visibilityLevel: version.visibilityLevel,
      status: versionStatus(version.status),
      effectiveDate: version.effectiveDate?.toISOString(),
      reviewDate: version.reviewDate?.toISOString(),
      objectKey: version.objectKey ?? undefined,
      sourceFileName: version.sourceFileName ?? undefined,
      sourceMimeType: version.sourceMimeType ?? undefined,
      sourceSize: version.sourceSize ?? undefined,
      createdAt: version.createdAt.toISOString(),
      createdBy: version.createdBy ?? "",
      reviews: version.reviews.map((review: LoadedReview) => ({
        type: review.reviewType,
        decision: review.decision,
        reviewerId: review.reviewerId,
        comment: review.comment ?? undefined,
        reviewedAt: review.createdAt.toISOString(),
      })),
    })),
  };
}

export class PrismaKnowledgeRepository implements KnowledgeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listSpaces() {
    const spaces = await this.prisma.knowledgeSpace.findMany({
      where: { departmentId: "finance" },
      orderBy: { visibilityLevel: "asc" },
    });
    return spaces.map((space: KnowledgeSpace) => ({
      id: space.id,
      departmentId: space.departmentId,
      name: space.name,
      visibilityLevel: space.visibilityLevel,
    }));
  }

  async listDocuments() {
    const documents = await this.prisma.document.findMany({
      where: { departmentId: "finance" },
      include: documentInclude,
      orderBy: { createdAt: "desc" },
    });
    return documents.map(mapDocument);
  }

  async getDocument(documentId: string) {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
      include: documentInclude,
    });
    return document ? mapDocument(document) : null;
  }

  async createDocument(input: CreateKnowledgeDocumentInput, actorId: string) {
    await this.assertSpace(input.knowledgeSpaceId, input.departmentId, input.visibilityLevel);
    const document = await this.prisma.document.create({
      data: {
        departmentId: input.departmentId,
        knowledgeSpaceId: input.knowledgeSpaceId,
        title: input.title,
        documentType: input.documentType,
        ownerId: input.ownerId,
        status: DocumentStatus.DRAFT,
        createdBy: actorId,
        versions: {
          create: {
            version: input.version,
            content: input.content,
            objectKey: input.objectKey,
            sourceFileName: input.sourceFileName,
            sourceMimeType: input.sourceMimeType,
            sourceSize: input.sourceSize,
            visibilityLevel: input.visibilityLevel,
            status: DocumentStatus.DRAFT,
            createdBy: actorId,
          },
        },
      },
      include: documentInclude,
    });
    return mapDocument(document);
  }

  async createVersion(documentId: string, input: CreateKnowledgeVersionInput, actorId: string) {
    const document = await this.requireDocument(documentId);
    await this.assertSpace(document.knowledgeSpaceId, document.departmentId, input.visibilityLevel);
    const duplicate = await this.prisma.documentVersion.findUnique({
      where: { documentId_version: { documentId, version: input.version } },
    });
    if (duplicate) throw new BadRequestException("Version already exists");
    await this.prisma.documentVersion.create({
      data: {
        documentId,
        version: input.version,
        content: input.content,
        objectKey: input.objectKey,
        sourceFileName: input.sourceFileName,
        sourceMimeType: input.sourceMimeType,
        sourceSize: input.sourceSize,
        visibilityLevel: input.visibilityLevel,
        status: DocumentStatus.DRAFT,
        createdBy: actorId,
      },
    });
    return (await this.getDocument(documentId)) as KnowledgeDocumentRecord;
  }

  async submitVersion(versionId: string) {
    const version = await this.requireVersion(versionId);
    if (version.status !== DocumentStatus.DRAFT && version.status !== DocumentStatus.REJECTED) {
      throw new BadRequestException("Only draft or rejected versions can be submitted");
    }
    await this.prisma.$transaction([
      this.prisma.documentReview.deleteMany({ where: { documentVersionId: versionId } }),
      this.prisma.documentVersion.update({
        where: { id: versionId },
        data: { status: DocumentStatus.PENDING_REVIEW },
      }),
      this.prisma.document.update({
        where: { id: version.documentId },
        data: { status: DocumentStatus.PENDING_REVIEW },
      }),
    ]);
    return (await this.getDocument(version.documentId)) as KnowledgeDocumentRecord;
  }

  async reviewVersion(
    versionId: string,
    type: KnowledgeReviewType,
    decision: KnowledgeReviewDecision,
    reviewerId: string,
    comment?: string,
  ) {
    const version = await this.requireVersion(versionId);
    if (version.status !== DocumentStatus.PENDING_REVIEW) {
      throw new BadRequestException("Only pending versions can be reviewed");
    }
    await this.prisma.$transaction(async (transaction: Prisma.TransactionClient) => {
      await transaction.documentReview.deleteMany({
        where: { documentVersionId: versionId, reviewType: type as ReviewType },
      });
      await transaction.documentReview.create({
        data: {
          documentVersionId: versionId,
          reviewType: type as ReviewType,
          decision: decision as ReviewDecision,
          reviewerId,
          comment,
          createdBy: reviewerId,
        },
      });
      if (decision === "REJECTED") {
        await transaction.documentVersion.update({
          where: { id: versionId },
          data: { status: DocumentStatus.REJECTED },
        });
        await transaction.document.update({
          where: { id: version.documentId },
          data: { status: DocumentStatus.REJECTED },
        });
      }
    });
    return (await this.getDocument(version.documentId)) as KnowledgeDocumentRecord;
  }

  async publishVersion(versionId: string) {
    const version = await this.requireVersion(versionId);
    if (version.status !== DocumentStatus.PENDING_REVIEW) {
      throw new BadRequestException("Only pending versions can be published");
    }
    const reviews = await this.prisma.documentReview.findMany({
      where: { documentVersionId: versionId, decision: ReviewDecision.APPROVED },
    });
    const approved = new Set(reviews.map((review: DocumentReview) => review.reviewType));
    if (!approved.has(ReviewType.CONTENT) || !approved.has(ReviewType.PERMISSION)) {
      throw new BadRequestException("Content and permission approvals are required");
    }
    await this.prisma.$transaction([
      this.prisma.documentVersion.updateMany({
        where: { documentId: version.documentId, status: DocumentStatus.PUBLISHED },
        data: { status: DocumentStatus.ARCHIVED },
      }),
      this.prisma.documentVersion.update({
        where: { id: versionId },
        data: { status: DocumentStatus.PUBLISHED, effectiveDate: new Date() },
      }),
      this.prisma.document.update({
        where: { id: version.documentId },
        data: { status: DocumentStatus.PUBLISHED },
      }),
    ]);
    return (await this.getDocument(version.documentId)) as KnowledgeDocumentRecord;
  }

  async archiveVersion(versionId: string) {
    const version = await this.requireVersion(versionId);
    if (version.status !== DocumentStatus.PUBLISHED) {
      throw new BadRequestException("Only published versions can be archived");
    }
    await this.prisma.$transaction([
      this.prisma.documentVersion.update({
        where: { id: versionId },
        data: { status: DocumentStatus.ARCHIVED },
      }),
      this.prisma.document.update({
        where: { id: version.documentId },
        data: { status: DocumentStatus.ARCHIVED },
      }),
    ]);
    return (await this.getDocument(version.documentId)) as KnowledgeDocumentRecord;
  }

  private async assertSpace(spaceId: string, departmentId: string, visibilityLevel: string) {
    const space = await this.prisma.knowledgeSpace.findUnique({ where: { id: spaceId } });
    if (!space || space.departmentId !== departmentId) {
      throw new BadRequestException("Knowledge space does not belong to department");
    }
    if (space.visibilityLevel !== visibilityLevel) {
      throw new BadRequestException("Version level must match knowledge space level");
    }
  }

  private async requireDocument(documentId: string) {
    const document = await this.prisma.document.findUnique({ where: { id: documentId } });
    if (!document) throw new NotFoundException("Document not found");
    return document;
  }

  private async requireVersion(versionId: string) {
    const version = await this.prisma.documentVersion.findUnique({ where: { id: versionId } });
    if (!version) throw new NotFoundException("Document version not found");
    return version;
  }
}
