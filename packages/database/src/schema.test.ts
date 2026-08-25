import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { VisibilityLevel } from "./generated/prisma/enums";

describe("database contracts", () => {
  it("generates all four visibility levels", () => {
    expect(Object.values(VisibilityLevel)).toEqual(["L1", "L2", "L3", "L4"]);
  });

  it("ships an initial migration with durable source and event fields", () => {
    const migrationPath = fileURLToPath(
      new URL("../prisma/migrations/20260825000000_initial/migration.sql", import.meta.url),
    );
    const migration = readFileSync(migrationPath, "utf8");
    expect(migration).toContain('CREATE TABLE "DocumentVersion"');
    expect(migration).toContain('"sourceFileName" TEXT');
    expect(migration).toContain('CREATE TABLE "ActivityEvent"');
    expect(migration).toContain('CREATE INDEX "ActivityEvent_issueSessionId_occurredAt_idx"');
  });

  it("ships all five UAT identities and finance L1-L4 seed inputs", () => {
    const seedPath = fileURLToPath(new URL("../prisma/seed.ts", import.meta.url));
    const seed = readFileSync(seedPath, "utf8");
    for (const userId of [
      "user-general",
      "user-finance",
      "user-finance-manager",
      "user-finance-restricted",
      "user-hr-manager",
    ]) {
      expect(seed).toContain(userId);
    }
    expect(seed).toContain("Object.values(VisibilityLevel)");
  });
});
