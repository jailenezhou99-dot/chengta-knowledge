"use client";

import type { AnswerStatus, VisibilityLevel } from "@chengta/shared";
import { useCallback, useEffect, useRef } from "react";
import { type AnalyticsEventType, api, type TrackEventInput } from "./api";

interface ActiveIssue {
  id: string;
  knowledgeSpaceId: string;
  visibilityLevel: VisibilityLevel;
}

function now() {
  return new Date().toISOString();
}

export function useAnalyticsTracking() {
  const visitSessionId = useRef(crypto.randomUUID());
  const activeIssue = useRef<ActiveIssue | null>(null);
  const lastInteractionAt = useRef(now());
  const visitRecorded = useRef(false);

  const track = useCallback(
    async (
      eventType: AnalyticsEventType,
      issue: ActiveIssue | null,
      additions: Partial<TrackEventInput> = {},
      keepalive = false,
    ) => {
      const occurredAt = now();
      try {
        await api.track(
          {
            eventId: crypto.randomUUID(),
            eventType,
            visitSessionId: visitSessionId.current,
            issueSessionId: issue?.id,
            departmentId: "finance",
            knowledgeSpaceId: issue?.knowledgeSpaceId,
            visibilityLevel: issue?.visibilityLevel,
            occurredAt,
            ...additions,
          },
          keepalive,
        );
      } catch {
        // Analytics must never interrupt the employee's question flow.
      }
    },
    [],
  );

  const closeCurrent = useCallback(async () => {
    const issue = activeIssue.current;
    if (!issue) return;
    activeIssue.current = null;
    await track("session_close", issue, {
      feedbackStatus: "unrated",
      metadata: { lastInteractionAt: lastInteractionAt.current },
    });
  }, [track]);

  useEffect(() => {
    if (!visitRecorded.current) {
      visitRecorded.current = true;
      void track("visit", null);
    }

    const markInteraction = () => {
      lastInteractionAt.current = now();
    };
    const visibilityChanged = () => {
      const issue = activeIssue.current;
      if (!issue) return;
      if (document.visibilityState === "visible") markInteraction();
      void track(document.visibilityState === "hidden" ? "page_hidden" : "page_visible", issue, {
        metadata: { lastInteractionAt: lastInteractionAt.current },
      });
    };
    const closeOnUnload = () => {
      const issue = activeIssue.current;
      if (!issue) return;
      activeIssue.current = null;
      void track(
        "session_close",
        issue,
        {
          feedbackStatus: "unrated",
          metadata: { lastInteractionAt: lastInteractionAt.current },
        },
        true,
      );
    };

    for (const eventName of ["pointerdown", "keydown", "scroll"] as const) {
      window.addEventListener(eventName, markInteraction, { passive: true });
    }
    document.addEventListener("visibilitychange", visibilityChanged);
    window.addEventListener("pagehide", closeOnUnload);
    const heartbeat = window.setInterval(() => {
      const issue = activeIssue.current;
      if (!issue) return;
      void track("heartbeat", issue, {
        metadata: {
          lastInteractionAt: lastInteractionAt.current,
          visible: document.visibilityState === "visible",
        },
      });
    }, 30_000);

    return () => {
      for (const eventName of ["pointerdown", "keydown", "scroll"] as const) {
        window.removeEventListener(eventName, markInteraction);
      }
      document.removeEventListener("visibilitychange", visibilityChanged);
      window.removeEventListener("pagehide", closeOnUnload);
      window.clearInterval(heartbeat);
      closeOnUnload();
    };
  }, [track]);

  return {
    async startIssue(question: string, visibilityLevel: VisibilityLevel) {
      await closeCurrent();
      lastInteractionAt.current = now();
      const issue: ActiveIssue = {
        id: crypto.randomUUID(),
        knowledgeSpaceId: `finance-${visibilityLevel.toLowerCase()}`,
        visibilityLevel,
      };
      activeIssue.current = issue;
      await track("issue_start", issue, { metadata: { question } });
      await track("query_submit", issue, {
        metadata: { lastInteractionAt: lastInteractionAt.current },
      });
      return issue.id;
    },
    async answerRendered(answerStatus: AnswerStatus, citationCount: number) {
      const issue = activeIssue.current;
      if (!issue) return;
      await track("answer_rendered", issue, { metadata: { answerStatus, citationCount } });
    },
    async submitFeedback(status: "solved" | "unsolved") {
      const issue = activeIssue.current;
      if (!issue) return false;
      lastInteractionAt.current = now();
      try {
        await api.feedback({ sessionId: issue.id, status });
        activeIssue.current = null;
        return true;
      } catch {
        return false;
      }
    },
    closeCurrent,
  };
}
