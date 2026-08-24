import { describe, expect, it, vi } from "vitest";
import { createAdminApi } from "./api";

describe("admin API client", () => {
  it("uses credentialed knowledge requests", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    await createAdminApi(fetcher as typeof fetch, "http://api.test").documents();
    expect(fetcher).toHaveBeenCalledWith(
      "http://api.test/api/knowledge/documents",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("serializes analytics dashboard filters", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ issues: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    await createAdminApi(fetcher, "http://api.test").analytics({
      departmentId: "finance",
      knowledgeSpaceId: "finance-l2",
      visibilityLevel: "L2",
      from: "2026-08-01T00:00:00.000Z",
    });

    expect(fetcher).toHaveBeenCalledWith(
      "http://api.test/api/analytics/summary?departmentId=finance&knowledgeSpaceId=finance-l2&visibilityLevel=L2&from=2026-08-01T00%3A00%3A00.000Z",
      expect.objectContaining({ credentials: "include" }),
    );
  });
});
