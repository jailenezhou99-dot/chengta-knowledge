import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FileSystemObjectStorage } from "./filesystem-object.storage.js";

const created: string[] = [];

afterEach(async () => {
  await Promise.all(created.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

describe("FileSystemObjectStorage", () => {
  it("persists private bytes and metadata beneath the configured root", async () => {
    const root = await mkdtemp(join(tmpdir(), "chengta-storage-"));
    created.push(root);
    const storage = new FileSystemObjectStorage(root);
    await storage.put({
      key: "finance/uploads/file.txt",
      body: Buffer.from("制度"),
      contentType: "text/plain",
      originalName: "制度.txt",
    });
    await expect(storage.get("finance/uploads/file.txt")).resolves.toMatchObject({
      contentType: "text/plain",
      originalName: "制度.txt",
    });
  });

  it("rejects path traversal keys", async () => {
    const root = await mkdtemp(join(tmpdir(), "chengta-storage-"));
    created.push(root);
    const storage = new FileSystemObjectStorage(root);
    await expect(
      storage.put({
        key: "../outside.txt",
        body: Buffer.from("x"),
        contentType: "text/plain",
        originalName: "x.txt",
      }),
    ).rejects.toThrow("Invalid object key");
  });
});
