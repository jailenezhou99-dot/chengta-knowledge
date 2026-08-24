export const visibilityLevels = ["L1", "L2", "L3", "L4"] as const;
export type VisibilityLevel = (typeof visibilityLevels)[number];

export const feedbackStatuses = ["solved", "unsolved", "unrated"] as const;
export type FeedbackStatus = (typeof feedbackStatuses)[number];

export const answerStatuses = [
  "answered",
  "needs_clarification",
  "no_evidence",
  "forbidden",
  "out_of_scope",
  "provider_error",
] as const;
export type AnswerStatus = (typeof answerStatuses)[number];

export interface AnswerSections {
  scenario: string;
  process: string;
  materials: string;
  standard: string;
  exceptions: string;
  contact: string;
}

export interface Citation {
  documentId: string;
  versionId: string;
  title: string;
  version: string;
  effectiveDate: string;
  excerpt?: string;
}

export interface ChatRequest {
  sessionId: string;
  departmentId: string;
  question: string;
}

export interface ChatResponse {
  answerId: string;
  status: AnswerStatus;
  sections?: AnswerSections;
  citations: Citation[];
  clarificationQuestion?: string;
  message?: string;
}

export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  requestId: string;
  details?: Record<string, unknown>;
}

export const errorCodes = [
  "AUTH_REQUIRED",
  "SESSION_EXPIRED",
  "FORBIDDEN",
  "VALIDATION_ERROR",
  "NOT_FOUND",
  "PROVIDER_UNAVAILABLE",
  "PROVIDER_TIMEOUT",
  "INTERNAL_ERROR",
] as const;
export type ErrorCode = (typeof errorCodes)[number];
