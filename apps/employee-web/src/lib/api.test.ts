import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "./api";

describe("employee API client", () => {
  it("always sends credentials to the shared API", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(JSON.stringify({ user: { id: "user-general" } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const client = createApiClient(fetcher as typeof fetch, "http://api.test");
    await client.me();
    expect(fetcher).toHaveBeenCalledWith(
      "http://api.test/api/auth/me",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("uses the frozen chat request route", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(JSON.stringify({ answerId: "a1", status: "answered", citations: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const client = createApiClient(fetcher as typeof fetch, "http://api.test");
    await client.ask({ sessionId: "s1", departmentId: "finance", question: "付款流程" });
    expect(fetcher).toHaveBeenCalledWith(
      "http://api.test/api/chat/messages",
      expect.objectContaining({ method: "POST", credentials: "include" }),
    );
  });

  it("loads cited source documents through the guarded chat route", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ id: "doc-1", title: "制度", content: "原文" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    await createApiClient(fetcher, "http://api.test").document("doc/1");
    expect(fetcher).toHaveBeenCalledWith(
      "http://api.test/api/chat/documents/doc%2F1",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("records server-attributed events and feedback with unload keepalive", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    const client = createApiClient(fetcher, "http://api.test");
    await client.track(
      {
        eventId: "event-1",
        eventType: "session_close",
        visitSessionId: "visit-1",
        issueSessionId: "issue-1",
        departmentId: "finance",
        feedbackStatus: "unrated",
        occurredAt: "2026-08-24T00:00:00.000Z",
      },
      true,
    );
    await client.feedback({ sessionId: "issue-1", status: "solved" });

    expect(fetcher).toHaveBeenNthCalledWith(
      1,
      "http://api.test/api/events",
      expect.objectContaining({ method: "POST", keepalive: true, credentials: "include" }),
    );
    expect(fetcher.mock.calls[0]?.[1]?.body).not.toContain("userId");
    expect(fetcher).toHaveBeenNthCalledWith(
      2,
      "http://api.test/api/feedback",
      expect.objectContaining({ method: "POST", credentials: "include" }),
    );
  });
});
