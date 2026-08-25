import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import type { ObjectStorage, StoredObject, StoredObjectInput } from "./object-storage.js";

function safePath(root: string, key: string) {
  const normalizedRoot = resolve(root);
  const target = resolve(normalizedRoot, key);
  if (!target.startsWith(`${normalizedRoot}${sep}`)) throw new Error("Invalid object key");
  return target;
}

export class FileSystemObjectStorage implements ObjectStorage {
  constructor(private readonly root: string) {}

  async put(input: StoredObjectInput) {
    const target = safePath(this.root, input.key);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, input.body);
    await writeFile(
      `${target}.metadata.json`,
      JSON.stringify({ contentType: input.contentType, originalName: input.originalName }),
      "utf8",
    );
  }

  async get(key: string): Promise<StoredObject | null> {
    const target = safePath(this.root, key);
    try {
      const [body, metadataText] = await Promise.all([
        readFile(target),
        readFile(`${target}.metadata.json`, "utf8"),
      ]);
      const metadata = JSON.parse(metadataText) as { contentType: string; originalName: string };
      return { body, contentType: metadata.contentType, originalName: metadata.originalName };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
}
