# AI Question Service Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the unguarded mock chat endpoint with a permission-scoped, provider-neutral finance question service that safely searches, answers, validates citations, and degrades on provider failure.

**Architecture:** `packages/ai` owns provider adapters and the deterministic orchestration policy. The API authenticates the caller, derives allowed finance spaces from the caller's L1-L4 access, and passes only those spaces to the orchestrator. Search results are filtered before answer generation, and every returned citation is revalidated against the filtered results before the answer is released.

**Tech Stack:** TypeScript 7, NestJS 11, native Fetch API, Vitest 4, Playwright 1.62, existing `@chengta/auth` and `@chengta/shared` contracts.

## Global Constraints

- Finance is the only active department in the MVP.
- Keep `KnowledgeProvider.search`, `answer`, and `getDocument` as the provider boundary.
- Never send content from a space outside the caller's allowed spaces to answer generation.
- Never return a citation that is absent from the filtered search result set.
- SaaS credentials come only from environment variables and are never logged or committed.
- Provider timeout, malformed response, and network error return a safe `provider_error` response without internal details.
- Empty or unsupported questions return deterministic clarification or out-of-scope responses without calling the provider.

---

### Task 1: Provider-neutral orchestration policy

**Files:**
- Create: `packages/ai/src/orchestrator.ts`
- Create: `packages/ai/src/orchestrator.test.ts`
- Modify: `packages/ai/src/index.ts`

**Interfaces:**
- Consumes: `KnowledgeProvider`, `SearchInput`, `ChatResponse`, and the caller's allowed space IDs.
- Produces: `AiQuestionService.answer(input): Promise<Omit<ChatResponse, "answerId">>`.

- [ ] **Step 1: Write failing tests for result filtering, citation revalidation, no-evidence behavior, and provider failure.**

```ts
expect(response.citations).toEqual([]);
expect(response.status).toBe("no_evidence");
expect(provider.answerInputs[0]?.results.every((result) => result.knowledgeSpaceId === "finance-l1")).toBe(true);
```

- [ ] **Step 2: Run `pnpm --filter @chengta/ai test` and confirm the new tests fail because `AiQuestionService` does not exist.**
- [ ] **Step 3: Implement deterministic preflight checks, pre-answer filtering, post-answer citation validation, and safe exception mapping.**
- [ ] **Step 4: Run `pnpm --filter @chengta/ai test` and confirm all orchestration tests pass.**

### Task 2: Configurable SaaS HTTP adapter

**Files:**
- Create: `packages/ai/src/saas-provider.ts`
- Create: `packages/ai/src/saas-provider.test.ts`
- Modify: `packages/ai/src/index.ts`
- Modify: `.env.example`

**Interfaces:**
- Consumes: `SAAS_KNOWLEDGE_BASE_URL`, `SAAS_KNOWLEDGE_BASE_API_KEY`, `SAAS_KNOWLEDGE_BASE_ID`, and `AI_PROVIDER_TIMEOUT_MS`.
- Produces: `SaasKnowledgeProvider implements KnowledgeProvider` and `createKnowledgeProvider(env)`.

- [ ] **Step 1: Write failing tests with a fake fetcher for authorization headers, search filters, answer payloads, document loading, malformed JSON, non-2xx responses, and abort timeout.**
- [ ] **Step 2: Run `pnpm --filter @chengta/ai test` and confirm the adapter tests fail.**
- [ ] **Step 3: Implement the adapter against `/search`, `/answer`, and `/documents/{id}` JSON endpoints with `Bearer` authentication and `AbortSignal.timeout`.**
- [ ] **Step 4: Implement the factory rule: use SaaS only when URL, API key, and knowledge-base ID are all present; otherwise use `MockKnowledgeProvider`.**
- [ ] **Step 5: Run package tests and type checking; expect all tests to pass and no credentials in output.**

### Task 3: Authenticated NestJS chat module

**Files:**
- Create: `apps/api/src/chat/chat.controller.ts`
- Create: `apps/api/src/chat/chat.service.ts`
- Create: `apps/api/src/chat/chat.module.ts`
- Create: `apps/api/src/chat/chat.service.test.ts`
- Modify: `apps/api/src/app.module.ts`
- Delete: `apps/api/src/mock/chat.controller.ts`
- Delete: `apps/api/src/mock/chat.service.ts`
- Delete: `apps/api/src/mock/chat.service.test.ts`

**Interfaces:**
- Consumes: authenticated `UserContext`, `ChatRequest`, `resolveAllowedLevels`, extra authorized space IDs, and `AiQuestionService`.
- Produces: guarded `POST /api/chat/messages` with the frozen `ChatResponse` shape.

- [ ] **Step 1: Write failing service tests for L1, cumulative L3, extra-space, missing-department, and non-finance requests.**
- [ ] **Step 2: Run `pnpm --filter @chengta/api test` and confirm failures before implementation.**
- [ ] **Step 3: Implement allowed space derivation as `finance-l1` through the caller's maximum level plus explicit authorized spaces.**
- [ ] **Step 4: Guard the controller with `SessionGuard`, inject the current user, validate the request, and generate `answerId` only after orchestration.**
- [ ] **Step 5: Remove the old mock module wiring and run API tests and type checking.**

### Task 4: Contract and end-to-end security verification

**Files:**
- Modify: `docs/contracts/openapi.yaml`
- Create: `tests/e2e/chat-permissions.spec.ts`
- Modify: `tests/e2e/employee-flow.spec.ts`

**Interfaces:**
- Consumes: authenticated API and the frozen employee client.
- Produces: regression proof that unauthenticated chat is rejected and L1/L3 callers only search authorized scopes.

- [ ] **Step 1: Add OpenAPI `401`, clarification, no-evidence, out-of-scope, and provider-error semantics to the chat contract.**
- [ ] **Step 2: Add browser/API tests that reject an unauthenticated question and successfully answer after login.**
- [ ] **Step 3: Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm test:e2e`; expect every command to pass.**
- [ ] **Step 4: Parse the OpenAPI YAML, run `git diff --check`, scan for secrets, and commit the completed module.**

## Self-review

- Spec coverage: provider abstraction, finance-only scope, pre-search permission filtering, post-answer citation validation, structured answer, safe refusal, timeout, and tests are each mapped to a task.
- Placeholder scan: no deferred implementation markers or unspecified provider operations remain.
- Type consistency: all tasks use the existing `KnowledgeProvider`, `ChatRequest`, `ChatResponse`, `VisibilityLevel`, and `UserContext` names.
