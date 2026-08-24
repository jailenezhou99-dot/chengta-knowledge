import type { FeedbackStatus, VisibilityLevel } from "./contracts.js";

export const activityEventTypes = [
  "visit_start",
  "issue_start",
  "query_submit",
  "answer_rendered",
  "feedback",
  "heartbeat",
  "page_hidden",
  "page_visible",
  "session_close",
] as const;

export type ActivityEventType = (typeof activityEventTypes)[number];

export interface ActivityEventInput {
  eventType: ActivityEventType;
  userId: string;
  visitSessionId: string;
  issueSessionId?: string;
  departmentId: string;
  knowledgeSpaceId?: string;
  visibilityLevel?: VisibilityLevel;
  feedbackStatus?: FeedbackStatus;
  occurredAt: string;
  metadata?: Record<string, unknown>;
}
