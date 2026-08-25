import type { AnswerStatus, FeedbackStatus, VisibilityLevel } from "@chengta/shared";
import {
  averageConfirmedResolutionSeconds,
  conservativeResolutionRate,
  evaluatedResolutionRate,
  evaluationRate,
  type FeedbackCounts,
  medianConfirmedResolutionSeconds,
} from "./formulas.js";

export const analyticsEventTypes = [
  "visit",
  "issue_start",
  "query_submit",
  "answer_rendered",
  "feedback",
  "heartbeat",
  "page_hidden",
  "page_visible",
  "session_close",
] as const;

export type AnalyticsEventType = (typeof analyticsEventTypes)[number];

export interface RawAnalyticsEvent {
  id: string;
  eventType: AnalyticsEventType;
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

export interface AnalyticsFilter {
  departmentId?: string;
  knowledgeSpaceId?: string;
  visibilityLevel?: VisibilityLevel;
  from?: string;
  to?: string;
}

export interface AnalyticsIssueRow {
  issueSessionId: string;
  startedAt: string;
  endedAt?: string;
  departmentId: string;
  knowledgeSpaceId?: string;
  visibilityLevel?: VisibilityLevel;
  question?: string;
  answerStatus?: AnswerStatus;
  outcome: FeedbackStatus | "open";
  endReason: "feedback" | "close" | "timeout" | "open";
  activeSeconds: number;
}

export interface AnalyticsReport {
  uniqueVisitors: number;
  visitCount: number;
  questionCount: number;
  feedbackCounts: FeedbackCounts;
  evaluationRate: number;
  evaluatedResolutionRate: number;
  conservativeResolutionRate: number;
  averageConfirmedResolutionSeconds: number;
  medianConfirmedResolutionSeconds: number;
  isKpiQualified: boolean;
  issues: AnalyticsIssueRow[];
}

const IDLE_LIMIT_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 30 * 60 * 1000;
const userActivityEvents = new Set<AnalyticsEventType>([
  "issue_start",
  "query_submit",
  "feedback",
  "page_visible",
]);

function timestamp(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function matchesFilter(event: RawAnalyticsEvent, filter: AnalyticsFilter): boolean {
  const occurredAt = timestamp(event.occurredAt);
  if (occurredAt === undefined) return false;
  const from = timestamp(filter.from);
  const to = timestamp(filter.to);
  return (
    (!filter.departmentId || event.departmentId === filter.departmentId) &&
    (!filter.knowledgeSpaceId || event.knowledgeSpaceId === filter.knowledgeSpaceId) &&
    (!filter.visibilityLevel || event.visibilityLevel === filter.visibilityLevel) &&
    (from === undefined || occurredAt >= from) &&
    (to === undefined || occurredAt <= to)
  );
}

function metadataString(event: RawAnalyticsEvent, key: string): string | undefined {
  const value = event.metadata?.[key];
  return typeof value === "string" ? value : undefined;
}

interface TimelineItem {
  at: number;
  kind: "event" | "interaction";
  event: RawAnalyticsEvent;
}

function buildIssueRow(events: RawAnalyticsEvent[], nowMs: number): AnalyticsIssueRow | undefined {
  const ordered = [...events].sort(
    (left, right) => (timestamp(left.occurredAt) ?? 0) - (timestamp(right.occurredAt) ?? 0),
  );
  const startEvent = ordered.find((event) => event.eventType === "issue_start");
  const startMs = timestamp(startEvent?.occurredAt);
  if (!startEvent?.issueSessionId || startMs === undefined) return undefined;

  const timeline: TimelineItem[] = [];
  for (const current of ordered) {
    const at = timestamp(current.occurredAt);
    if (at === undefined || at < startMs) continue;
    const reportedInteraction = timestamp(metadataString(current, "lastInteractionAt"));
    if (
      reportedInteraction !== undefined &&
      reportedInteraction >= startMs &&
      reportedInteraction <= at
    ) {
      timeline.push({ at: reportedInteraction, kind: "interaction", event: current });
    }
    timeline.push({ at, kind: "event", event: current });
  }
  timeline.sort((left, right) => left.at - right.at || (left.kind === "interaction" ? -1 : 1));

  let cursor = startMs;
  let lastInteraction = startMs;
  let visible = true;
  let activeMs = 0;
  let outcome: AnalyticsIssueRow["outcome"] = "open";
  let endReason: AnalyticsIssueRow["endReason"] = "open";
  let endedAt: number | undefined;

  const accumulate = (until: number) => {
    if (visible) {
      const activeUntil = Math.min(until, lastInteraction + IDLE_LIMIT_MS);
      if (activeUntil > cursor) activeMs += activeUntil - cursor;
    }
    cursor = Math.max(cursor, until);
  };

  for (const item of timeline) {
    const timeoutAt = lastInteraction + TIMEOUT_MS;
    if (item.at >= timeoutAt) {
      accumulate(timeoutAt);
      outcome = "unrated";
      endReason = "timeout";
      endedAt = timeoutAt;
      break;
    }

    accumulate(item.at);
    if (item.kind === "interaction") {
      if (visible) lastInteraction = Math.max(lastInteraction, item.at);
      continue;
    }

    const current = item.event;
    if (current.eventType === "page_hidden") visible = false;
    if (current.eventType === "page_visible") visible = true;
    if (userActivityEvents.has(current.eventType) && visible) {
      lastInteraction = Math.max(lastInteraction, item.at);
    }
    if (current.eventType === "feedback" && current.feedbackStatus) {
      outcome = current.feedbackStatus;
      endReason = "feedback";
      endedAt = item.at;
      break;
    }
    if (current.eventType === "session_close") {
      outcome = current.feedbackStatus ?? "unrated";
      endReason = "close";
      endedAt = item.at;
      break;
    }
  }

  if (endedAt === undefined) {
    const timeoutAt = lastInteraction + TIMEOUT_MS;
    if (nowMs >= timeoutAt) {
      accumulate(timeoutAt);
      outcome = "unrated";
      endReason = "timeout";
      endedAt = timeoutAt;
    } else {
      accumulate(Math.max(cursor, nowMs));
    }
  }

  const answerEvent = ordered.findLast((event) => event.eventType === "answer_rendered");
  const answerStatus = metadataString(answerEvent ?? startEvent, "answerStatus") as
    | AnswerStatus
    | undefined;
  return {
    issueSessionId: startEvent.issueSessionId,
    startedAt: new Date(startMs).toISOString(),
    ...(endedAt === undefined ? {} : { endedAt: new Date(endedAt).toISOString() }),
    departmentId: startEvent.departmentId,
    knowledgeSpaceId: startEvent.knowledgeSpaceId,
    visibilityLevel: startEvent.visibilityLevel,
    question: metadataString(startEvent, "question"),
    answerStatus,
    outcome,
    endReason,
    activeSeconds: Math.max(0, Math.floor(activeMs / 1000)),
  };
}

export function buildAnalyticsReport(
  events: RawAnalyticsEvent[],
  filter: AnalyticsFilter = {},
  now = new Date().toISOString(),
): AnalyticsReport {
  const nowMs = timestamp(now) ?? Date.now();
  const matchingVisits = events.filter(
    (event) => event.eventType === "visit" && matchesFilter(event, filter),
  );

  const grouped = new Map<string, RawAnalyticsEvent[]>();
  for (const event of events) {
    if (!event.issueSessionId) continue;
    const group = grouped.get(event.issueSessionId) ?? [];
    group.push(event);
    grouped.set(event.issueSessionId, group);
  }

  const issues = [...grouped.values()]
    .filter((group) => {
      const issueStart = group.find((event) => event.eventType === "issue_start");
      return issueStart ? matchesFilter(issueStart, filter) : false;
    })
    .map((group) => buildIssueRow(group, nowMs))
    .filter((issue): issue is AnalyticsIssueRow => Boolean(issue))
    .sort((left, right) => right.startedAt.localeCompare(left.startedAt));

  const feedbackCounts: FeedbackCounts = { solved: 0, unsolved: 0, unrated: 0 };
  for (const issue of issues) {
    if (issue.outcome !== "open") feedbackCounts[issue.outcome] += 1;
  }
  const solvedSeconds = issues
    .filter((issue) => issue.outcome === "solved")
    .map((issue) => issue.activeSeconds);
  const computedEvaluationRate = evaluationRate(feedbackCounts);

  return {
    uniqueVisitors: new Set(matchingVisits.map((event) => event.userId)).size,
    visitCount: new Set(matchingVisits.map((event) => event.visitSessionId)).size,
    questionCount: issues.length,
    feedbackCounts,
    evaluationRate: computedEvaluationRate,
    evaluatedResolutionRate: evaluatedResolutionRate(feedbackCounts),
    conservativeResolutionRate: conservativeResolutionRate(feedbackCounts),
    averageConfirmedResolutionSeconds: averageConfirmedResolutionSeconds(solvedSeconds),
    medianConfirmedResolutionSeconds: medianConfirmedResolutionSeconds(solvedSeconds),
    isKpiQualified: feedbackCounts.solved >= 30 && computedEvaluationRate >= 0.5,
    issues,
  };
}
