import { DocumentStatus, type PrismaClient } from "@chengta/database";
import { describe, expect, it, vi } from "vitest";
import {
  DatabaseKnowledgeProvider,
  evidenceScore,
  searchTerms,
} from "./database-knowledge.provider.js";

describe("database knowledge provider", () => {
  it("extracts Chinese finance terms and ranks matching evidence", () => {
    expect(searchTerms("合同付款需要哪些材料？")).toEqual(
      expect.arrayContaining(["合同", "付款", "材料"]),
    );
    expect(evidenceScore("合同付款材料", "合同付款制度", "需要发票")).toBeGreaterThan(
      evidenceScore("合同付款材料", "报销制度", "差旅报销"),
    );
  });

  it("queries only published documents in allowed spaces and returns structured citations", async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: "version-1",
        documentId: "doc-1",
        version: "V1.0",
        content: "适用场景：合同付款。所需材料：合同、发票。",
        visibilityLevel: "L1",
        effectiveDate: new Date("2026-08-01"),
        createdAt: new Date("2026-08-01"),
        document: {
          id: "doc-1",
          title: "合同付款制度",
          departmentId: "finance",
          knowledgeSpaceId: "finance-l1",
        },
      },
    ]);
    const prisma = { documentVersion: { findMany } } as unknown as PrismaClient;
    const provider = new DatabaseKnowledgeProvider(prisma);
    const input = {
      question: "合同付款材料",
      departmentId: "finance",
      allowedSpaceIds: ["finance-l1"],
      maxVisibilityLevel: "L1" as const,
    };
    const results = await provider.search(input);
    const answer = await provider.answer({ ...input, results });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: DocumentStatus.PUBLISHED,
          document: expect.objectContaining({ knowledgeSpaceId: { in: ["finance-l1"] } }),
        }),
      }),
    );
    expect(answer.status).toBe("answered");
    expect(answer.sections?.materials).toContain("合同、发票");
    expect(answer.citations[0]).toMatchObject({ documentId: "doc-1", versionId: "version-1" });
  });
});
