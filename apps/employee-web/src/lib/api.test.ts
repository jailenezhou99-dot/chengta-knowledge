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
});
