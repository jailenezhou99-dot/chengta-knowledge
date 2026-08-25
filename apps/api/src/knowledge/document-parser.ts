import { extname } from "node:path";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const supportedDocumentTypes = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "text/plain": ".txt",
  "text/markdown": ".md",
  "text/x-markdown": ".md",
} as const;

export type SupportedDocumentType = keyof typeof supportedDocumentTypes;
type BinaryExtractor = (buffer: Buffer) => Promise<string>;

async function extractPdf(buffer: Buffer) {
  const pdf = await getDocumentProxy(
    new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength),
  );
  const result = await extractText(pdf, { mergePages: true });
  return result.text;
}

async function extractDocx(buffer: Buffer) {
  return (await mammoth.extractRawText({ buffer })).value;
}

function typeFrom(fileName: string, mimeType: string): SupportedDocumentType | undefined {
  if (mimeType in supportedDocumentTypes) return mimeType as SupportedDocumentType;
  const extension = extname(fileName).toLowerCase();
  return (Object.entries(supportedDocumentTypes) as Array<[SupportedDocumentType, string]>).find(
    ([, value]) => value === extension,
  )?.[0];
}

export class DocumentParser {
  constructor(
    private readonly pdfExtractor: BinaryExtractor = extractPdf,
    private readonly docxExtractor: BinaryExtractor = extractDocx,
  ) {}

  async parse(buffer: Buffer, fileName: string, mimeType: string) {
    const detectedType = typeFrom(fileName, mimeType);
    if (!detectedType) throw new Error("UNSUPPORTED_DOCUMENT_TYPE");
    let content: string;
    if (detectedType === "application/pdf") content = await this.pdfExtractor(buffer);
    else if (
      detectedType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      content = await this.docxExtractor(buffer);
    } else {
      content = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    }
    const normalized = content.split("\u0000").join("").replace(/\r\n/g, "\n").trim();
    if (!normalized) throw new Error("EMPTY_DOCUMENT_CONTENT");
    if (normalized.length > 1_000_000) throw new Error("DOCUMENT_CONTENT_TOO_LARGE");
    return { content: normalized, mimeType: detectedType };
  }
}
