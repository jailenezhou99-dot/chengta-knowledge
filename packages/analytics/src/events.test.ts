import { describe, expect, it } from "vitest";
import { buildAnalyticsReport, type RawAnalyticsEvent } from "./events";

const start = Date.parse("2026-08-24T00:00:00.000Z");

function at(seconds: number) {
  return new Date(start + seconds * 1000).toISOString();
}

function event(
  eventType: RawAnalyticsEvent["eventType"],
  seconds: number,
  overrides: Partial<RawAnalyticsEvent> = {},
): RawAnalyticsEvent {
  return {
    id: `${eventType}-${seconds}-${overrides.issueSessionId ?? "visit"}`,
    eventType,
    userId: "user-1",
    visitSessionId: "visit-1",
    departmentId: "finance",
    occurredAt: at(seconds),
    ...overrides,
  };
}

describe("buildAnalyticsReport", () => {
  it("counts distinct users, visits, and issue starts", () => {
    const events = [
      event("visit", 0),
      event("visit", 1),
      event("visit", 2, { visitSessionId: "visit-2" }),
      event("visit", 3, { userId: "user-2", visitSessionId: "visit-3" }),
      event("issue_start", 5, { issueSessionId: "issue-1", metadata: { question: "付款材料" } }),
      event("query_submit", 6, { issueSessionId: "issue-1" }),
      event("issue_start", 7, { issueSessionId: "issue-2" }),
    ];

    const report = buildAnalyticsReport(events, { departmentId: "finance" }, at(10));
    expect(report.uniqueVisitors).toBe(2);
    expect(report.visitCount).toBe(3);
    expect(report.questionCount).toBe(2);
  });

  it("calculates feedback rates and confirmed average and median", () => {
    const events: RawAnalyticsEvent[] = [];
    for (const [index, outcome, solvedAt] of [
      [1, "solved", 60],
      [2, "solved", 180],
      [3, "unsolved", 90],
      [4, "unrated", 120],
    ] as const) {
      const issueSessionId = `issue-${index}`;
      events.push(event("issue_start", index * 1000, { issueSessionId }));
      events.push(
        event(outcome === "unrated" ? "session_close" : "feedback", index * 1000 + solvedAt, {
          issueSessionId,
          feedbackStatus: outcome,
        }),
      );
    }

    const report = buildAnalyticsReport(events, {}, at(5000));
    expect(report.feedbackCounts).toEqual({ solved: 2, unsolved: 1, unrated: 1 });
    expect(report.evaluationRate).toBe(0.75);
    expect(report.evaluatedResolutionRate).toBeCloseTo(2 / 3);
    expect(report.conservativeResolutionRate).toBe(0.5);
    expect(report.averageConfirmedResolutionSeconds).toBe(120);
    expect(report.medianConfirmedResolutionSeconds).toBe(120);
    expect(report.isKpiQualified).toBe(false);
  });

  it("excludes hidden time and resumes when the page becomes visible", () => {
    const events = [
      event("issue_start", 0, { issueSessionId: "issue-1" }),
      event("page_hidden", 60, { issueSessionId: "issue-1" }),
      event("page_visible", 180, { issueSessionId: "issue-1" }),
      event("feedback", 240, { issueSessionId: "issue-1", feedbackStatus: "solved" }),
    ];

    const report = buildAnalyticsReport(events, {}, at(300));
    expect(report.averageConfirmedResolutionSeconds).toBe(120);
  });

  it("caps visible inactivity at five minutes and resumes from heartbeat interaction metadata", () => {
    const events = [
      event("issue_start", 0, { issueSessionId: "issue-1" }),
      event("heartbeat", 600, {
        issueSessionId: "issue-1",
        metadata: { lastInteractionAt: at(500), visible: true },
      }),
      event("feedback", 620, { issueSessionId: "issue-1", feedbackStatus: "solved" }),
    ];

    const report = buildAnalyticsReport(events, {}, at(700));
    expect(report.averageConfirmedResolutionSeconds).toBe(420);
  });

  it("times out after thirty minutes of inactivity and marks the issue unrated", () => {
    const events = [
      event("issue_start", 0, { issueSessionId: "issue-1" }),
      event("heartbeat", 30, { issueSessionId: "issue-1" }),
    ];

    const report = buildAnalyticsReport(events, {}, at(1801));
    expect(report.feedbackCounts).toEqual({ solved: 0, unsolved: 0, unrated: 1 });
    expect(report.issues[0]).toMatchObject({
      outcome: "unrated",
      endReason: "timeout",
      activeSeconds: 300,
    });
  });

  it("filters departments, spaces, levels, and start dates without mixing data", () => {
    const events = [
      event("visit", 0),
      event("issue_start", 10, {
        issueSessionId: "finance-l1",
        knowledgeSpaceId: "finance-l1",
        visibilityLevel: "L1",
      }),
      event("issue_start", 20, {
        issueSessionId: "finance-l2",
        knowledgeSpaceId: "finance-l2",
        visibilityLevel: "L2",
      }),
      event("issue_start", 30, {
        issueSessionId: "hr-l1",
        departmentId: "hr",
        knowledgeSpaceId: "hr-l1",
        visibilityLevel: "L1",
      }),
    ];

    const report = buildAnalyticsReport(
      events,
      {
        departmentId: "finance",
        knowledgeSpaceId: "finance-l2",
        visibilityLevel: "L2",
        from: at(15),
      },
      at(100),
    );
    expect(report.questionCount).toBe(1);
    expect(report.issues[0]?.issueSessionId).toBe("finance-l2");
  });

  it("returns stable zero values for empty data", () => {
    expect(buildAnalyticsReport([], {}, at(0))).toMatchObject({
      uniqueVisitors: 0,
      visitCount: 0,
      questionCount: 0,
      evaluationRate: 0,
      evaluatedResolutionRate: 0,
      conservativeResolutionRate: 0,
      averageConfirmedResolutionSeconds: 0,
      medianConfirmedResolutionSeconds: 0,
      isKpiQualified: false,
      issues: [],
    });
  });
});
