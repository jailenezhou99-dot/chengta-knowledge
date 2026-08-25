import type {
  ActivityEvent,
  FeedbackStatus as DatabaseFeedbackStatus,
  Prisma,
  PrismaClient,
} from "@chengta/database";
import type { FeedbackStatus } from "@chengta/shared";
import type { AnalyticsRepository } from "./analytics.repository.js";
import type { AnalyticsEventRecord } from "./analytics.types.js";

function databaseFeedback(status: FeedbackStatus | undefined) {
  return status ? (status.toUpperCase() as DatabaseFeedbackStatus) : undefined;
}

function sharedFeedback(status: DatabaseFeedbackStatus | null): FeedbackStatus | undefined {
  return status ? (status.toLowerCase() as FeedbackStatus) : undefined;
}

export class PrismaAnalyticsRepository implements AnalyticsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async append(event: AnalyticsEventRecord) {
    const stored = await this.prisma.activityEvent.upsert({
      where: { id: event.id },
      update: {},
      create: {
        id: event.id,
        eventType: event.eventType,
        userId: event.userId,
        visitSessionId: event.visitSessionId,
        issueSessionId: event.issueSessionId,
        departmentId: event.departmentId,
        knowledgeSpaceId: event.knowledgeSpaceId,
        visibilityLevel: event.visibilityLevel,
        feedbackStatus: databaseFeedback(event.feedbackStatus),
        occurredAt: new Date(event.occurredAt),
        metadata: event.metadata as Prisma.InputJsonValue | undefined,
        createdBy: event.userId,
      },
    });
    return this.map(stored);
  }

  async list() {
    const events = await this.prisma.activityEvent.findMany({ orderBy: { occurredAt: "asc" } });
    return events.map((event: ActivityEvent) => this.map(event));
  }

  private map(event: ActivityEvent) {
    const metadata =
      event.metadata && typeof event.metadata === "object" && !Array.isArray(event.metadata)
        ? (event.metadata as Record<string, unknown>)
        : undefined;
    return {
      id: event.id,
      eventType: event.eventType as AnalyticsEventRecord["eventType"],
      userId: event.userId,
      visitSessionId: event.visitSessionId,
      issueSessionId: event.issueSessionId ?? undefined,
      departmentId: event.departmentId,
      knowledgeSpaceId: event.knowledgeSpaceId ?? undefined,
      visibilityLevel: event.visibilityLevel ?? undefined,
      feedbackStatus: sharedFeedback(event.feedbackStatus),
      occurredAt: event.occurredAt.toISOString(),
      metadata,
    } satisfies AnalyticsEventRecord;
  }
}
