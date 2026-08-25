import {
  analyticsEventTypes,
  buildAnalyticsReport,
  type RawAnalyticsEvent,
} from "@chengta/analytics";
import { resolveAllowedLevels, type UserContext } from "@chengta/auth";
import { feedbackStatuses, visibilityLevels } from "@chengta/shared";
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ANALYTICS_REPOSITORY, type AnalyticsRepository } from "./analytics.repository.js";
import type {
  AnalyticsSummaryFilter,
  CreateAnalyticsEventInput,
  CreateFeedbackInput,
} from "./analytics.types.js";

const MAX_CLOCK_DRIFT_MS = 5 * 60 * 1000;

@Injectable()
export class AnalyticsService {
  constructor(@Inject(ANALYTICS_REPOSITORY) private readonly repository: AnalyticsRepository) {}

  async recordEvent(user: UserContext, input: CreateAnalyticsEventInput) {
    this.validateEventInput(input);
    this.requireEventScope(user, input);
    const existingEvents = await this.repository.list();
    const existing = existingEvents.find((event) => event.id === input.eventId);
    if (existing) return existing;

    if (
      input.eventType === "issue_start" &&
      existingEvents.some((event) => event.issueSessionId === input.issueSessionId)
    ) {
      throw new BadRequestException("Issue session already belongs to another event stream");
    }

    if (!["visit", "issue_start"].includes(input.eventType)) {
      const issueStart = existingEvents.find(
        (event) =>
          event.eventType === "issue_start" &&
          event.issueSessionId === input.issueSessionId &&
          event.userId === user.id,
      );
      if (!issueStart) throw new NotFoundException("Issue session not found");
    }

    const occurredAt = input.occurredAt ?? new Date().toISOString();
    const event: RawAnalyticsEvent = {
      id: input.eventId,
      eventType: input.eventType,
      userId: user.id,
      visitSessionId: input.visitSessionId,
      issueSessionId: input.issueSessionId,
      departmentId: input.departmentId,
      knowledgeSpaceId: input.knowledgeSpaceId,
      visibilityLevel: input.visibilityLevel,
      feedbackStatus: input.feedbackStatus,
      occurredAt,
      metadata: input.metadata,
    };
    return this.repository.append(event);
  }

  async recordFeedback(user: UserContext, input: CreateFeedbackInput) {
    if (
      !input ||
      typeof input.sessionId !== "string" ||
      !input.sessionId.trim() ||
      !["solved", "unsolved"].includes(input.status) ||
      (input.reason !== undefined && typeof input.reason !== "string")
    ) {
      throw new BadRequestException("Invalid feedback");
    }
    const events = await this.repository.list();
    const issueStart = events.find(
      (event) =>
        event.eventType === "issue_start" &&
        event.issueSessionId === input.sessionId &&
        event.userId === user.id,
    );
    if (!issueStart) throw new NotFoundException("Issue session not found");
    const existing = events.find(
      (event) => event.eventType === "feedback" && event.issueSessionId === input.sessionId,
    );
    if (existing) return existing;

    return this.repository.append({
      id: `feedback-${input.sessionId}`,
      eventType: "feedback",
      userId: user.id,
      visitSessionId: issueStart.visitSessionId,
      issueSessionId: input.sessionId,
      departmentId: issueStart.departmentId,
      knowledgeSpaceId: issueStart.knowledgeSpaceId,
      visibilityLevel: issueStart.visibilityLevel,
      feedbackStatus: input.status,
      occurredAt: new Date().toISOString(),
      metadata: input.reason ? { reason: input.reason } : undefined,
    });
  }

  async summary(user: UserContext, filter: AnalyticsSummaryFilter, now?: string) {
    const finance = this.requireFinanceManager(user);
    this.validateFilter(filter);
    const allowedLevels = resolveAllowedLevels(finance.maxLevel);
    const explicitlyAllowed = new Set(finance.extraAuthorizedSpaceIds ?? []);
    if (
      filter.visibilityLevel &&
      !allowedLevels.includes(filter.visibilityLevel) &&
      !(filter.knowledgeSpaceId && explicitlyAllowed.has(filter.knowledgeSpaceId))
    ) {
      throw new ForbiddenException("Analytics filter exceeds user access");
    }
    const authorizedEvents = (await this.repository.list()).filter(
      (event) =>
        !event.visibilityLevel ||
        allowedLevels.includes(event.visibilityLevel) ||
        Boolean(event.knowledgeSpaceId && explicitlyAllowed.has(event.knowledgeSpaceId)),
    );
    return buildAnalyticsReport(authorizedEvents, filter, now);
  }

  private validateEventInput(input: CreateAnalyticsEventInput) {
    if (
      !input ||
      typeof input.eventId !== "string" ||
      !input.eventId.trim() ||
      !analyticsEventTypes.includes(input.eventType) ||
      typeof input.visitSessionId !== "string" ||
      !input.visitSessionId.trim() ||
      typeof input.departmentId !== "string" ||
      !input.departmentId.trim() ||
      (input.eventType !== "visit" &&
        (typeof input.issueSessionId !== "string" || !input.issueSessionId.trim())) ||
      (input.knowledgeSpaceId !== undefined && input.visibilityLevel === undefined) ||
      (input.visibilityLevel !== undefined && !visibilityLevels.includes(input.visibilityLevel)) ||
      (input.feedbackStatus !== undefined && !feedbackStatuses.includes(input.feedbackStatus))
    ) {
      throw new BadRequestException("Invalid analytics event");
    }
    if (input.metadata && JSON.stringify(input.metadata).length > 10_000) {
      throw new BadRequestException("Analytics metadata is too large");
    }
    if (input.occurredAt) {
      const eventTime = Date.parse(input.occurredAt);
      if (!Number.isFinite(eventTime) || Math.abs(Date.now() - eventTime) > MAX_CLOCK_DRIFT_MS) {
        throw new BadRequestException("Analytics event time is invalid");
      }
    }
  }

  private validateFilter(filter: AnalyticsSummaryFilter) {
    for (const value of [filter.from, filter.to]) {
      if (value && !Number.isFinite(Date.parse(value))) {
        throw new BadRequestException("Invalid analytics date filter");
      }
    }
    if (filter.visibilityLevel && !visibilityLevels.includes(filter.visibilityLevel)) {
      throw new BadRequestException("Invalid visibility filter");
    }
  }

  private requireFinanceManager(user: UserContext) {
    const finance = user.access.find((entry) => entry.departmentId === "finance");
    if (!finance || !resolveAllowedLevels(finance.maxLevel).includes("L3")) {
      throw new ForbiddenException("Finance L3 access is required");
    }
    return finance;
  }

  private requireEventScope(user: UserContext, input: CreateAnalyticsEventInput) {
    if (!input.visibilityLevel) return;
    const access = user.access.find((entry) => entry.departmentId === input.departmentId);
    const allowedLevels = resolveAllowedLevels(access?.maxLevel ?? "L1");
    const hasExplicitSpace = Boolean(
      input.knowledgeSpaceId && access?.extraAuthorizedSpaceIds?.includes(input.knowledgeSpaceId),
    );
    if (!allowedLevels.includes(input.visibilityLevel) && !hasExplicitSpace) {
      throw new ForbiddenException("Event scope exceeds user access");
    }
  }
}
