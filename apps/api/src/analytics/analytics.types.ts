import type { AnalyticsEventType, AnalyticsFilter, RawAnalyticsEvent } from "@chengta/analytics";
import type { FeedbackStatus, VisibilityLevel } from "@chengta/shared";

export interface CreateAnalyticsEventInput {
  eventId: string;
  eventType: AnalyticsEventType;
  visitSessionId: string;
  issueSessionId?: string;
  departmentId: string;
  knowledgeSpaceId?: string;
  visibilityLevel?: VisibilityLevel;
  feedbackStatus?: FeedbackStatus;
  occurredAt?: string;
  metadata?: Record<string, unknown>;
}

export interface CreateFeedbackInput {
  sessionId: string;
  status: Exclude<FeedbackStatus, "unrated">;
  reason?: string;
}

export type AnalyticsEventRecord = RawAnalyticsEvent;
export type AnalyticsSummaryFilter = AnalyticsFilter;
