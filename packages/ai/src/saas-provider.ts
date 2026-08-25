import { answerStatuses, visibilityLevels } from "@chengta/shared";
import {
  type AnswerInput,
  type KnowledgeProvider,
  MockKnowledgeProvider,
  type ProviderAnswer,
  type ProviderDocument,
  type SearchInput,
  type SearchResult,
} from "./provider.js";

export interface SaasKnowledgeProviderConfig {
  baseUrl: string;
  apiKey: string;
  knowledgeBaseId: string;
  timeoutMs: number;
}

type ProviderEnvironment = Record<string, string | undefined>;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isSearchResult(value: unknown): value is SearchResult {
  if (!isObject(value)) return false;
  return (
    isString(value.documentId) &&
    isString(value.versionId) &&
    isString(value.title) &&
    isString(value.content) &&
    isString(value.version) &&
    isString(value.effectiveDate) &&
    isString(value.departmentId) &&
    isString(value.knowledgeSpaceId) &&
    isString(value.visibilityLevel) &&
    visibilityLevels.includes(value.visibilityLevel as (typeof visibilityLevels)[number])
  );
}

function isAnswerSections(value: unknown): boolean {
  return (
    isObject(value) &&
    isString(value.scenario) &&
    isString(value.process) &&
    isString(value.materials) &&
    isString(value.standard) &&
    isString(value.exceptions) &&
    isString(value.contact)
  );
}

function isProviderAnswer(value: unknown): value is ProviderAnswer {
  if (!isObject(value) || !isString(value.status) || !Array.isArray(value.citations)) return false;
  if (!answerStatuses.includes(value.status as (typeof answerStatuses)[number])) return false;
  if (value.status === "answered" && !isAnswerSections(value.sections)) return false;
  return value.citations.every(
    (citation) =>
      isObject(citation) &&
      isString(citation.documentId) &&
      isString(citation.versionId) &&
      isString(citation.title) &&
      isString(citation.version) &&
      isString(citation.effectiveDate),
  );
}

function isProviderDocument(value: unknown): value is ProviderDocument {
  return (
    isObject(value) &&
    isString(value.id) &&
    isString(value.title) &&
    isString(value.content) &&
    (value.departmentId === undefined || isString(value.departmentId)) &&
    (value.knowledgeSpaceId === undefined || isString(value.knowledgeSpaceId)) &&
    (value.visibilityLevel === undefined ||
      (isString(value.visibilityLevel) &&
        visibilityLevels.includes(value.visibilityLevel as (typeof visibilityLevels)[number])))
  );
}

export class SaasKnowledgeProvider implements KnowledgeProvider {
  private readonly baseUrl: string;

  constructor(
    private readonly config: SaasKnowledgeProviderConfig,
    private readonly fetcher: typeof fetch = fetch,
  ) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
  }

  async search(input: SearchInput): Promise<SearchResult[]> {
    const value = await this.request("/search", {
      method: "POST",
      body: JSON.stringify({ knowledgeBaseId: this.config.knowledgeBaseId, ...input }),
    });
    if (!isObject(value) || !Array.isArray(value.results) || !value.results.every(isSearchResult)) {
      throw new Error("Malformed knowledge provider response");
    }
    return value.results;
  }

  async answer(input: AnswerInput): Promise<ProviderAnswer> {
    const value = await this.request("/answer", {
      method: "POST",
      body: JSON.stringify({ knowledgeBaseId: this.config.knowledgeBaseId, ...input }),
    });
    if (!isProviderAnswer(value)) throw new Error("Malformed knowledge provider response");
    return value;
  }

  async getDocument(id: string): Promise<ProviderDocument> {
    const path = `/documents/${encodeURIComponent(id)}?knowledgeBaseId=${encodeURIComponent(this.config.knowledgeBaseId)}`;
    const value = await this.request(path, { method: "GET" });
    if (!isProviderDocument(value)) throw new Error("Malformed knowledge provider response");
    return value;
  }

  private async request(path: string, init: RequestInit): Promise<unknown> {
    const response = await this.fetcher(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${this.config.apiKey}`,
        "content-type": "application/json",
      },
      signal: AbortSignal.timeout(this.config.timeoutMs),
    });
    if (!response.ok) throw new Error("Knowledge provider request failed");
    return response.json();
  }
}

export function createKnowledgeProvider(environment: ProviderEnvironment): KnowledgeProvider {
  const baseUrl = environment.SAAS_KNOWLEDGE_BASE_URL;
  const apiKey = environment.SAAS_KNOWLEDGE_BASE_API_KEY;
  const knowledgeBaseId = environment.SAAS_KNOWLEDGE_BASE_ID;
  const selection =
    environment.KNOWLEDGE_PROVIDER ?? (baseUrl && apiKey && knowledgeBaseId ? "saas" : "mock");
  if (selection === "mock") return new MockKnowledgeProvider();
  if (selection !== "saas") throw new Error("KNOWLEDGE_PROVIDER must be mock or saas");
  if (!baseUrl || !apiKey || !knowledgeBaseId) {
    throw new Error("SaaS knowledge provider configuration is incomplete");
  }

  const configuredTimeout = Number(environment.AI_PROVIDER_TIMEOUT_MS ?? "10000");
  const timeoutMs =
    Number.isFinite(configuredTimeout) && configuredTimeout >= 100 ? configuredTimeout : 10000;
  return new SaasKnowledgeProvider({ baseUrl, apiKey, knowledgeBaseId, timeoutMs });
}
