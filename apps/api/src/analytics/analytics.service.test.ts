import type { UserContext } from "@chengta/auth";
import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { AnalyticsService } from "./analytics.service.js";
import { MemoryAnalyticsRepository } from "./memory-analytics.repository.js";

const general: UserContext = {
  id: "user-general",
  email: "general@example.invalid",
  name: "普通员工",
  homeDepartmentId: "sales",
  access: [{ departmentId: "finance", maxLevel: "L1" }],
};

const manager: UserContext = {
  ...general,
  id: "user-manager",
  access: [{ departmentId: "finance", maxLevel: "L3" }],
};

function input(
  eventType: "visit" | "issue_start" | "session_close",
  overrides: Record<string, unknown> = {},
) {
  return {
    eventId: `${eventType}-1`,
    eventType,
    visitSessionId: "visit-1",
    departmentId: "finance",
    occurredAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("AnalyticsService", () => {
  it("attributes events to the authenticated user and deduplicates event IDs", async () => {
    const repository = new MemoryAnalyticsRepository();
    const service = new AnalyticsService(repository);
    await service.recordEvent(general, input("visit"));
    await service.recordEvent(general, input("visit"));

    expect(await repository.list()).toEqual([
      expect.objectContaining({ id: "visit-1", userId: "user-general" }),
    ]);
  });

  it("rejects issue lifecycle events without a matching issue start", async () => {
    const service = new AnalyticsService(new MemoryAnalyticsRepository());
    await expect(
      service.recordEvent(
        general,
        input("session_close", { eventId: "close-1", issueSessionId: "missing" }),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.recordEvent(general, input("issue_start", { issueSessionId: "" })),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("records optional feedback once and calculates a manager report", async () => {
    const repository = new MemoryAnalyticsRepository();
    const service = new AnalyticsService(repository);
    await service.recordEvent(general, input("visit"));
    await service.recordEvent(
      general,
      input("issue_start", {
        eventId: "issue-start-1",
        issueSessionId: "issue-1",
        metadata: { question: "付款材料" },
      }),
    );
    await service.recordFeedback(general, { sessionId: "issue-1", status: "solved" });
    await service.recordFeedback(general, { sessionId: "issue-1", status: "solved" });

    const report = await service.summary(manager, { departmentId: "finance" });
    expect(report).toMatchObject({
      uniqueVisitors: 1,
      visitCount: 1,
      questionCount: 1,
      feedbackCounts: { solved: 1, unsolved: 0, unrated: 0 },
    });
    expect(
      (await repository.list()).filter((event) => event.eventType === "feedback"),
    ).toHaveLength(1);
  });

  it("denies report access below finance L3", async () => {
    const service = new AnalyticsService(new MemoryAnalyticsRepository());
    await expect(service.summary(general, { departmentId: "finance" })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("rejects an event scope above the authenticated user's permission", async () => {
    const service = new AnalyticsService(new MemoryAnalyticsRepository());
    await expect(
      service.recordEvent(
        general,
        input("visit", {
          knowledgeSpaceId: "finance-l4",
          visibilityLevel: "L4",
        }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
