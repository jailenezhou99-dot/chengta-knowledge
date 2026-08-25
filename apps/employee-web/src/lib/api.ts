import type { ChatRequest, ChatResponse, VisibilityLevel } from "@chengta/shared";

export interface EmployeeUser {
  id: string;
  email: string;
  name: string;
  homeDepartmentId: string;
  access: Array<{
    departmentId: string;
    maxLevel: VisibilityLevel;
    extraAuthorizedSpaceIds?: string[];
  }>;
}

export interface DepartmentScopes {
  departmentId: string;
  maxLevel: VisibilityLevel;
  allowedLevels: VisibilityLevel[];
  extraAuthorizedSpaceIds: string[];
}

export type AnalyticsEventType =
  | "visit"
  | "issue_start"
  | "query_submit"
  | "answer_rendered"
  | "heartbeat"
  | "page_hidden"
  | "page_visible"
  | "session_close";

export interface TrackEventInput {
  eventId: string;
  eventType: AnalyticsEventType;
  visitSessionId: string;
  issueSessionId?: string;
  departmentId: string;
  knowledgeSpaceId?: string;
  visibilityLevel?: VisibilityLevel;
  feedbackStatus?: "unrated";
  occurredAt: string;
  metadata?: Record<string, unknown>;
}

export interface EmployeeDocument {
  id: string;
  title: string;
  content: string;
  versionId?: string;
  version?: string;
  effectiveDate?: string;
  departmentId?: string;
  knowledgeSpaceId?: string;
  visibilityLevel?: VisibilityLevel;
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function createApiClient(
  fetcher: typeof fetch = fetch,
  baseUrl = process.env.NEXT_PUBLIC_API_URL ??
    (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000"),
) {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetcher(`${baseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "content-type": "application/json",
        ...init?.headers,
      },
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new ApiRequestError(
        body?.message ?? `Request failed with ${response.status}`,
        response.status,
      );
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  return {
    listDevelopmentUsers: () => request<EmployeeUser[]>("/api/auth/dev-users"),
    login: (userId: string) =>
      request<{ user: EmployeeUser }>("/api/auth/dev-login", {
        method: "POST",
        body: JSON.stringify({ userId }),
      }),
    me: () => request<{ user: EmployeeUser }>("/api/auth/me"),
    logout: () => request<void>("/api/auth/logout", { method: "POST" }),
    scopes: (departmentId: string) =>
      request<DepartmentScopes>(`/api/auth/scopes/${encodeURIComponent(departmentId)}`),
    ask: (input: ChatRequest) =>
      request<ChatResponse>("/api/chat/messages", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    document: (documentId: string) =>
      request<EmployeeDocument>(`/api/chat/documents/${encodeURIComponent(documentId)}`),
    track: (input: TrackEventInput, keepalive = false) =>
      request<void>("/api/events", {
        method: "POST",
        body: JSON.stringify(input),
        keepalive,
      }),
    feedback: (input: { sessionId: string; status: "solved" | "unsolved"; reason?: string }) =>
      request<void>("/api/feedback", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  };
}

export const api = createApiClient();
