import { randomUUID } from "node:crypto";
import { basename, extname } from "node:path";
import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { OBJECT_STORAGE, type ObjectStorage } from "../storage/object-storage.js";
import { DocumentParser } from "./document-parser.js";

function safeDisplayName(value: string) {
  const base = basename(value);
  const decoded =
    !/[\u3400-\u9fff]/u.test(base) && /[\u0080-\u00ff]/u.test(base)
      ? Buffer.from(base, "latin1").toString("utf8")
      : base;
  const clean = [...decoded]
    .filter((character) => {
      const code = character.codePointAt(0) ?? 0;
      return code >= 32 && code !== 127;
    })
    .join("")
    .slice(0, 180);
  return clean || "document";
}

@Injectable()
export class KnowledgeUploadService {
  private readonly parser = new DocumentParser();

  constructor(@Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage) {}

  async upload(file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException("A document file is required");
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException("Document file must not exceed 10 MB");
    }
    try {
      const parsed = await this.parser.parse(file.buffer, file.originalname, file.mimetype);
      const fileName = safeDisplayName(file.originalname);
      const extension = extname(fileName).toLowerCase();
      const objectKey = `finance/uploads/${randomUUID()}${extension}`;
      await this.storage.put({
        key: objectKey,
        body: file.buffer,
        contentType: parsed.mimeType,
        originalName: fileName,
      });
      return {
        objectKey,
        sourceFileName: fileName,
        sourceMimeType: parsed.mimeType,
        sourceSize: file.size,
        content: parsed.content,
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      const code = error instanceof Error ? error.message : "DOCUMENT_PARSE_FAILED";
      if (
        [
          "UNSUPPORTED_DOCUMENT_TYPE",
          "EMPTY_DOCUMENT_CONTENT",
          "DOCUMENT_CONTENT_TOO_LARGE",
        ].includes(code)
      ) {
        throw new BadRequestException(code);
      }
      throw error;
    }
  }
}
