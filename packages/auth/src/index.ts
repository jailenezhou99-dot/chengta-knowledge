import type { VisibilityLevel } from "@chengta/shared";

const levelRank: Record<VisibilityLevel, number> = { L1: 1, L2: 2, L3: 3, L4: 4 };

export interface DepartmentAccess {
  departmentId: string;
  maxLevel: VisibilityLevel;
  extraAuthorizedSpaceIds?: string[];
}

export interface DocumentAccessMeta {
  departmentId: string;
  knowledgeSpaceId: string;
  visibilityLevel: VisibilityLevel;
}

export function resolveAllowedLevels(maxLevel: VisibilityLevel): VisibilityLevel[] {
  return (Object.keys(levelRank) as VisibilityLevel[]).filter(
    (level) => levelRank[level] <= levelRank[maxLevel],
  );
}

export function canAccessDocument(
  access: DepartmentAccess[],
  document: DocumentAccessMeta,
): boolean {
  if (document.visibilityLevel === "L1") return true;

  return access.some(
    (entry) =>
      (entry.departmentId === document.departmentId &&
        levelRank[entry.maxLevel] >= levelRank[document.visibilityLevel]) ||
      entry.extraAuthorizedSpaceIds?.includes(document.knowledgeSpaceId),
  );
}

export * from "./dev-provider.js";
export * from "./provider.js";
export * from "./session.js";
