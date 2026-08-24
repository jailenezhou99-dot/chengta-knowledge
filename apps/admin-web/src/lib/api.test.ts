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
});
