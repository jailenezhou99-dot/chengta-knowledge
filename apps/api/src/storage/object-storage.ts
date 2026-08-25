export interface StoredObjectInput {
  key: string;
  body: Uint8Array;
  contentType: string;
  originalName: string;
}

export interface StoredObject {
  body: Uint8Array;
  contentType: string;
  originalName: string;
}

export interface ObjectStorage {
  put(input: StoredObjectInput): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
}

export const OBJECT_STORAGE = Symbol("OBJECT_STORAGE");
