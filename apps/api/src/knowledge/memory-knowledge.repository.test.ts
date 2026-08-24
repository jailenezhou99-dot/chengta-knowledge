import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { MemoryKnowledgeRepository } from "./memory-knowledge.repository.js";

async function draft(repository: MemoryKnowledgeRepository) {
  return repository.createDocument(
    {
      departmentId: "finance",
      knowledgeSpaceId: "finance-l1",
      title: "模拟合同付款制度",
      documentType: "POLICY",
      ownerId: "user-finance",
      version: "V1.0",
      content: "仅供测试",
      visibilityLevel: "L1",
    },
    "user-finance-manager",
  );
}

describe("MemoryKnowledgeRepository", () => {
  it("requires both approvals before publishing", async () => {
    const repository = new MemoryKnowledgeRepository();
    const document = await draft(repository);
    const versionId = document.versions[0].id;
    await repository.submitVersion(versionId);
    await repository.reviewVersion(versionId, "CONTENT", "APPROVED", "reviewer");
    await expect(repository.publishVersion(versionId)).rejects.toBeInstanceOf(BadRequestException);
    await repository.reviewVersion(versionId, "PERMISSION", "APPROVED", "reviewer");
    expect((await repository.publishVersion(versionId)).versions[0].status).toBe("PUBLISHED");
  });

  it("keeps rejected versions out of publishing", async () => {
    const repository = new MemoryKnowledgeRepository();
    const document = await draft(repository);
    const versionId = document.versions[0].id;
    await repository.submitVersion(versionId);
    await repository.reviewVersion(versionId, "CONTENT", "REJECTED", "reviewer", "内容冲突");
    await expect(repository.publishVersion(versionId)).rejects.toBeInstanceOf(BadRequestException);
  });
});
