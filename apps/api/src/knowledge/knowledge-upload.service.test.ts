import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { MemoryObjectStorage } from "../storage/memory-object.storage.js";
import { KnowledgeUploadService } from "./knowledge-upload.service.js";

function textFile(overrides: Partial<Express.Multer.File> = {}): Express.Multer.File {
  const buffer = Buffer.from("合同付款材料：合同和发票");
  return {
    fieldname: "file",
    originalname: "../付款制度.txt",
    encoding: "7bit",
    mimetype: "text/plain",
    size: buffer.length,
    buffer,
    stream: undefined as never,
    destination: "",
    filename: "",
    path: "",
    ...overrides,
  };
}

describe("KnowledgeUploadService", () => {
  it("stores a private object with sanitized metadata and extracted text", async () => {
    const storage = new MemoryObjectStorage();
    const result = await new KnowledgeUploadService(storage).upload(textFile());
    expect(result).toMatchObject({
      sourceFileName: "付款制度.txt",
      sourceMimeType: "text/plain",
      content: "合同付款材料：合同和发票",
    });
    expect(result.objectKey).toMatch(/^finance\/uploads\/[a-f0-9-]+\.txt$/);
    expect(await storage.get(result.objectKey)).toMatchObject({ originalName: "付款制度.txt" });
  });

  it("repairs UTF-8 filenames decoded by multipart as latin1", async () => {
    const result = await new KnowledgeUploadService(new MemoryObjectStorage()).upload(
      textFile({ originalname: Buffer.from("测试制度.txt", "utf8").toString("latin1") }),
    );
    expect(result.sourceFileName).toBe("测试制度.txt");
  });

  it("rejects missing and unsupported files", async () => {
    const service = new KnowledgeUploadService(new MemoryObjectStorage());
    await expect(service.upload(undefined)).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.upload(textFile({ originalname: "data.xlsx", mimetype: "application/vnd.ms-excel" })),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.upload(textFile({ size: 10 * 1024 * 1024 + 1 }))).rejects.toThrow(
      "Document file must not exceed 10 MB",
    );
  });

  it("surfaces storage failures without falsely reporting a successful upload", async () => {
    const service = new KnowledgeUploadService({
      put: async () => {
        throw new Error("storage unavailable");
      },
      get: async () => null,
    });
    await expect(service.upload(textFile())).rejects.toThrow("storage unavailable");
  });
});
