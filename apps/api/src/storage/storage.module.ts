import { Global, Module } from "@nestjs/common";
import { FileSystemObjectStorage } from "./filesystem-object.storage.js";
import { MemoryObjectStorage } from "./memory-object.storage.js";
import { OBJECT_STORAGE } from "./object-storage.js";
import { S3ObjectStorage } from "./s3-object.storage.js";

function configuredStorage() {
  const mode = process.env.OBJECT_STORAGE ?? (process.env.S3_ENDPOINT ? "s3" : "memory");
  if (mode === "memory") return new MemoryObjectStorage();
  if (mode === "filesystem") {
    return new FileSystemObjectStorage(process.env.FILE_STORAGE_ROOT ?? "/data/objects");
  }
  if (mode !== "s3") throw new Error("OBJECT_STORAGE must be memory, filesystem, or s3");
  const endpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("S3 object storage configuration is incomplete");
  }
  return new S3ObjectStorage({
    endpoint,
    accessKeyId,
    secretAccessKey,
    region: process.env.S3_REGION ?? "us-east-1",
    bucket: process.env.S3_BUCKET ?? "chengta-knowledge",
  });
}

@Global()
@Module({
  providers: [{ provide: OBJECT_STORAGE, useFactory: configuredStorage }],
  exports: [OBJECT_STORAGE],
})
export class StorageModule {}
