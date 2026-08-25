import type { ObjectStorage, StoredObject, StoredObjectInput } from "./object-storage.js";

export class MemoryObjectStorage implements ObjectStorage {
  private readonly objects = new Map<string, StoredObject>();

  async put(input: StoredObjectInput) {
    this.objects.set(input.key, {
      body: Uint8Array.from(input.body),
      contentType: input.contentType,
      originalName: input.originalName,
    });
  }

  async get(key: string) {
    const value = this.objects.get(key);
    return value ? { ...value, body: Uint8Array.from(value.body) } : null;
  }
}
