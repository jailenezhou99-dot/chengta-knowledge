import { describe, expect, it, vi } from "vitest";
import { DocumentParser } from "./document-parser.js";

describe("DocumentParser", () => {
  it("decodes UTF-8 text and markdown", async () => {
    const parser = new DocumentParser();
    await expect(
      parser.parse(Buffer.from("付款制度\r\n材料清单"), "policy.txt", "text/plain"),
    ).resolves.toEqual({
      content: "付款制度\n材料清单",
      mimeType: "text/plain",
    });
    await expect(
      parser.parse(Buffer.from("# 报销制度"), "policy.md", "application/octet-stream"),
    ).resolves.toMatchObject({
      content: "# 报销制度",
      mimeType: "text/markdown",
    });
  });

  it("dispatches PDF and DOCX buffers to isolated extractors", async () => {
    const pdf = vi.fn().mockResolvedValue("PDF付款正文");
    const docx = vi.fn().mockResolvedValue("Word报销正文");
    const parser = new DocumentParser(pdf, docx);
    await expect(
      parser.parse(Buffer.from("pdf"), "policy.pdf", "application/pdf"),
    ).resolves.toMatchObject({ content: "PDF付款正文" });
    await expect(
      parser.parse(
        Buffer.from("docx"),
        "policy.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ),
    ).resolves.toMatchObject({ content: "Word报销正文" });
    expect(pdf).toHaveBeenCalledOnce();
    expect(docx).toHaveBeenCalledOnce();
  });

  it("rejects unsupported and empty documents", async () => {
    const parser = new DocumentParser();
    await expect(
      parser.parse(Buffer.from("x"), "sheet.xlsx", "application/vnd.ms-excel"),
    ).rejects.toThrow("UNSUPPORTED_DOCUMENT_TYPE");
    await expect(parser.parse(Buffer.from("  "), "empty.txt", "text/plain")).rejects.toThrow(
      "EMPTY_DOCUMENT_CONTENT",
    );
  });
});
