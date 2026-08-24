import { describe, expect, it, vi } from "vitest";
import { MockKnowledgeProvider } from "./index";
import { createKnowledgeProvider, SaasKnowledgeProvider } from "./saas-provider";

const result = {
  documentId: "doc-1",
  versionId: "version-1",
  title: "付款制度",
  content: "制度正文",
  version: "V1.0",
  effectiveDate: "2026-08-01",
  departmentId: "finance",
  knowledgeSpaceId: "finance-l1",
  visibilityLevel: "L1" as const,
};

function jsonResponse(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("SaasKnowledgeProvider", () => {
  it("sends credentials and permission filters to search", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ results: [result] }));
    const provider = new SaasKnowledgeProvider(
      {
        baseUrl: "https://knowledge.example.test/",
        apiKey: "test-key",
        knowledgeBaseId: "kb-finance",
        timeoutMs: 5000,
      },
      fetcher,
    );

    await expect(
      provider.search({
        question: "付款材料",
        departmentId: "finance",
        allowedSpaceIds: ["finance-l1"],
        maxVisibilityLevel: "L1",
      }),
    ).resolves.toEqual([result]);

    expect(fetcher).toHaveBeenCalledWith(
      "https://knowledge.example.test/search",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ authorization: "Bearer test-key" }),
        body: expect.stringContaining('"allowedSpaceIds":["finance-l1"]'),
      }),
    );
  });

  it("loads answers and documents through the same adapter", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ status: "no_evidence", citations: [] }))
      .mockResolvedValueOnce(jsonResponse({ id: "doc-1", title: "付款制度", content: "正文" }));
    const provider = new SaasKnowledgeProvider(
      {
        baseUrl: "https://knowledge.example.test",
        apiKey: "test-key",
        knowledgeBaseId: "kb-finance",
        timeoutMs: 5000,
      },
      fetcher,
    );

    await expect(
      provider.answer({
        question: "付款材料",
        departmentId: "finance",
        allowedSpaceIds: ["finance-l1"],
        maxVisibilityLevel: "L1",
        results: [result],
      }),
    ).resolves.toEqual({ status: "no_evidence", citations: [] });
    await expect(provider.getDocument("doc-1")).resolves.toEqual({
      id: "doc-1",
      title: "付款制度",
      content: "正文",
    });
  });

  it("rejects non-success and malformed responses", async () => {
    const failed = new SaasKnowledgeProvider(
      {
        baseUrl: "https://knowledge.example.test",
        apiKey: "test-key",
        knowledgeBaseId: "kb",
        timeoutMs: 5000,
      },
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ error: "private detail" }, 503)),
    );
    await expect(
      failed.search({
        question: "付款",
        departmentId: "finance",
        allowedSpaceIds: ["finance-l1"],
        maxVisibilityLevel: "L1",
      }),
    ).rejects.toThrow("Knowledge provider request failed");

    const malformed = new SaasKnowledgeProvider(
      {
        baseUrl: "https://knowledge.example.test",
        apiKey: "test-key",
        knowledgeBaseId: "kb",
        timeoutMs: 5000,
      },
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ results: "wrong" })),
    );
    await expect(
      malformed.search({
        question: "付款",
        departmentId: "finance",
        allowedSpaceIds: ["finance-l1"],
        maxVisibilityLevel: "L1",
      }),
    ).rejects.toThrow("Malformed knowledge provider response");
  });

  it("aborts a provider request after the configured timeout", async () => {
    const fetcher = vi.fn<typeof fetch>((_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    });
    const provider = new SaasKnowledgeProvider(
      {
        baseUrl: "https://knowledge.example.test",
        apiKey: "test-key",
        knowledgeBaseId: "kb",
        timeoutMs: 10,
      },
      fetcher,
    );

    await expect(
      provider.search({
        question: "付款",
        departmentId: "finance",
        allowedSpaceIds: ["finance-l1"],
        maxVisibilityLevel: "L1",
      }),
    ).rejects.toThrow();
    expect(fetcher.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });

  it("uses mock unless all SaaS settings are configured", () => {
    expect(createKnowledgeProvider({})).toBeInstanceOf(MockKnowledgeProvider);
    expect(
      createKnowledgeProvider({
        SAAS_KNOWLEDGE_BASE_URL: "https://knowledge.example.test",
        SAAS_KNOWLEDGE_BASE_API_KEY: "key",
        SAAS_KNOWLEDGE_BASE_ID: "kb",
      }),
    ).toBeInstanceOf(SaasKnowledgeProvider);
    expect(() => createKnowledgeProvider({ KNOWLEDGE_PROVIDER: "saas" })).toThrow(
      "SaaS knowledge provider configuration is incomplete",
    );
  });
});
