import type { VisibilityLevel } from "@chengta/shared";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  homeDepartmentId: string;
  access: Array<{ departmentId: string; maxLevel: VisibilityLevel }>;
}

export type VersionStatus = "DRAFT" | "PENDING_REVIEW" | "REJECTED" | "PUBLISHED" | "ARCHIVED";

export interface KnowledgeSpace {
  id: string;
  departmentId: string;
  name: string;
  visibilityLevel: VisibilityLevel;
}

export interface KnowledgeVersion {
  id: string;
  version: string;
  content: string;
  visibilityLevel: VisibilityLevel;
  status: VersionStatus;
  reviews: Array<{ type: "CONTENT" | "PERMISSION"; decision: "APPROVED" | "REJECTED" }>;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  departmentId: string;
  knowledgeSpaceId: string;
  documentType: string;
  ownerId: string;
  versions: KnowledgeVersion[];
}

export interface AnalyticsIssue {
  issueSessionId: string;
  startedAt: string;
  endedAt?: string;
  departmentId: string;
  knowledgeSpaceId?: string;
  visibilityLevel?: VisibilityLevel;
  question?: string;
  answerStatus?: string;
  outcome: "solved" | "unsolved" | "unrated" | "open";
  endReason: "feedback" | "close" | "timeout" | "open";
  activeSeconds: number;
}

export interface AnalyticsReport {
  uniqueVisitors: number;
  visitCount: number;
  questionCount: number;
  feedbackCounts: { solved: number; unsolved: number; unrated: number };
  evaluationRate: number;
  evaluatedResolutionRate: number;
  conservativeResolutionRate: number;
  averageConfirmedResolutionSeconds: number;
  medianConfirmedResolutionSeconds: number;
  isKpiQualified: boolean;
  issues: AnalyticsIssue[];
}

export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function createAdminApi(
  fetcher: typeof fetch = fetch,
  baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
) {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetcher(`${baseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: { "content-type": "application/json", ...init?.headers },
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new AdminApiError(
        body?.message ?? `Request failed with ${response.status}`,
        response.status,
      );
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  return {
    devUsers: () => request<AdminUser[]>("/api/auth/dev-users"),
    login: (userId: string) =>
      request<{ user: AdminUser }>("/api/auth/dev-login", {
        method: "POST",
        body: JSON.stringify({ userId }),
      }),
    me: () => request<{ user: AdminUser }>("/api/auth/me"),
    logout: () => request<void>("/api/auth/logout", { method: "POST" }),
    spaces: () => request<KnowledgeSpace[]>("/api/knowledge/spaces"),
    documents: () => request<KnowledgeDocument[]>("/api/knowledge/documents"),
    createDocument: (input: {
      departmentId: string;
      knowledgeSpaceId: string;
      title: string;
      documentType: string;
      ownerId: string;
      version: string;
      content: string;
      visibilityLevel: VisibilityLevel;
    }) =>
      request<KnowledgeDocument>("/api/knowledge/documents", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    submit: (versionId: string) =>
      request<KnowledgeDocument>(`/api/knowledge/versions/${versionId}/submit`, { method: "POST" }),
    review: (versionId: string, type: "CONTENT" | "PERMISSION") =>
      request<KnowledgeDocument>(`/api/knowledge/versions/${versionId}/reviews`, {
        method: "POST",
        body: JSON.stringify({ type, decision: "APPROVED" }),
      }),
    publish: (versionId: string) =>
      request<KnowledgeDocument>(`/api/knowledge/versions/${versionId}/publish`, {
        method: "POST",
      }),
    archive: (versionId: string) =>
      request<KnowledgeDocument>(`/api/knowledge/versions/${versionId}/archive`, {
        method: "POST",
      }),
    analytics: (filter: {
      departmentId?: string;
      knowledgeSpaceId?: string;
      visibilityLevel?: VisibilityLevel;
      from?: string;
      to?: string;
    }) => {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(filter)) {
        if (value) query.set(key, value);
      }
      return request<AnalyticsReport>(`/api/analytics/summary?${query.toString()}`);
    },
  };
}

export const adminApi = createAdminApi();
