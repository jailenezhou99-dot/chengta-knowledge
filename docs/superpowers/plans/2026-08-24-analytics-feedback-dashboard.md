# Analytics, Feedback, and Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record employee visits, question lifecycle events, optional feedback, and effective active time, then expose a finance operations dashboard with the confirmed metric definitions.

**Architecture:** The H5 sends authenticated lifecycle events to an API repository. `packages/analytics` remains a pure calculation layer that reconstructs sessions from raw events, excludes hidden and idle time, and computes every dashboard metric. The management UI reads a summary and anonymous issue list through finance-L3-protected endpoints.

**Tech Stack:** Next.js 16, React 19, NestJS 11, TypeScript 7, Vitest 4, Playwright 1.62, existing shared feedback and visibility contracts.

## Global Constraints

- Feedback is optional; close, leave, or timeout without a choice becomes `unrated`.
- Visit users are distinct authenticated users; visit count is distinct `visitSessionId` values.
- Question count is distinct `issueSessionId` values created by `issue_start`; follow-up events never increase it.
- The evaluated resolution rate is `solved / (solved + unsolved)`.
- The conservative resolution rate is `solved / (solved + unsolved + unrated)`.
- Confirmed resolution time includes only `solved` sessions.
- Hidden time is excluded immediately; visible inactivity after 5 minutes is excluded from the fifth minute onward.
- Thirty minutes without user activity ends the session as timeout-unrated.
- H5 heartbeat interval is 30 seconds.
- KPI qualification requires at least 30 solved sessions and an evaluation rate of at least 50%; otherwise show the result as an observation.

---

### Task 1: Pure event-to-metrics calculation

**Files:**
- Create: `packages/analytics/src/events.ts`
- Create: `packages/analytics/src/events.test.ts`
- Modify: `packages/analytics/src/index.ts`
- Modify: `packages/analytics/src/index.test.ts`

**Interfaces:**
- Consumes: chronological visit and issue events with user, department, space, visibility, outcome, and timestamps.
- Produces: `buildAnalyticsReport(events, filter, now)` with visits, questions, feedback counts, two resolution rates, evaluation rate, average/median confirmed seconds, qualification state, and issue rows.

- [x] **Step 1: Write failing tests for distinct visits, duplicate issue events, feedback formulas, hidden intervals, five-minute idle capping, resumed activity, 30-minute timeout, median time, empty data, and department filtering.**
- [x] **Step 2: Run `pnpm --filter @chengta/analytics test` and confirm the event report tests fail.**
- [x] **Step 3: Implement deterministic sorting, session grouping, active interval accumulation, outcome derivation, filters, and summary calculation without I/O.**
- [x] **Step 4: Run analytics tests and type checking; expect all edge cases to pass.**

### Task 2: Authenticated event, feedback, and report APIs

**Files:**
- Create: `apps/api/src/analytics/analytics.types.ts`
- Create: `apps/api/src/analytics/analytics.repository.ts`
- Create: `apps/api/src/analytics/memory-analytics.repository.ts`
- Create: `apps/api/src/analytics/analytics.service.ts`
- Create: `apps/api/src/analytics/analytics.controller.ts`
- Create: `apps/api/src/analytics/analytics.module.ts`
- Create: `apps/api/src/analytics/analytics.service.test.ts`
- Modify: `apps/api/src/app.module.ts`
- Modify: `apps/api/package.json`
- Modify: `docs/contracts/openapi.yaml`

**Interfaces:**
- Consumes: `POST /api/events`, `POST /api/feedback`, and finance-L3 `GET /api/analytics/summary`.
- Produces: server-attributed raw events and reproducible reports; the client cannot set `userId`.

- [x] **Step 1: Write failing tests for user attribution, event validation, idempotent feedback, non-manager denial, filter parsing, and timeout-unrated reporting.**
- [x] **Step 2: Implement an injectable repository and in-memory development repository that preserves raw events.**
- [x] **Step 3: Implement guarded controllers; event and feedback writes require login, while report reads require finance L3.**
- [x] **Step 4: Update the OpenAPI request, event, report, and error schemas and run API tests.**

### Task 3: H5 lifecycle instrumentation and optional feedback

**Files:**
- Modify: `apps/employee-web/src/lib/api.ts`
- Modify: `apps/employee-web/src/lib/api.test.ts`
- Modify: `apps/employee-web/src/components/chat-panel.tsx`
- Modify: `tests/e2e/employee-flow.spec.ts`

**Interfaces:**
- Consumes: authenticated event and feedback endpoints.
- Produces: one visit event per page visit, issue start/query/answer events, 30-second heartbeat, hidden/visible events, close-unrated behavior, and explicit solved/unsolved feedback.

- [x] **Step 1: Add failing API-client tests for event, feedback, and `keepalive` close requests.**
- [x] **Step 2: Track one `visitSessionId` per page load and one `issueSessionId` per new question.**
- [x] **Step 3: Track last interaction locally, send it with heartbeats, pause/resume on visibility changes, and close an unanswered prior issue as unrated.**
- [x] **Step 4: Persist solved/unsolved clicks without making either choice mandatory and update the employee end-to-end assertion.**

### Task 4: Management dashboard and issue drill-down

**Files:**
- Modify: `apps/admin-web/src/lib/api.ts`
- Modify: `apps/admin-web/src/lib/api.test.ts`
- Modify: `apps/admin-web/src/components/admin-auth-gate.tsx`
- Create: `apps/admin-web/src/components/analytics-dashboard.tsx`
- Modify: `apps/admin-web/src/app/globals.css`
- Create: `tests/e2e/analytics-dashboard.spec.ts`

**Interfaces:**
- Consumes: analytics summary with a date range and finance department filter.
- Produces: overview/knowledge tabs, KPI cards, feedback distribution, sample qualification note, and anonymous issue rows.

- [x] **Step 1: Add API client typing and tests for dashboard filters.**
- [x] **Step 2: Build the responsive KPI overview with 7/30/90-day filters and explicit zero-data states.**
- [x] **Step 3: Show both resolution rates, evaluation rate, average and median confirmed time, and solved/unsolved/unrated counts without hiding low sample size.**
- [x] **Step 4: Add an end-to-end flow that records one solved question and verifies visits, questions, solved count, and dashboard rendering.**

### Task 5: Quality gate

**Files:**
- Modify: `docs/superpowers/plans/2026-08-24-analytics-feedback-dashboard.md`

- [x] **Step 1: Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm test:e2e`; expect all commands to pass.**
- [x] **Step 2: Inspect desktop and mobile dashboard screenshots, parse OpenAPI YAML, run `git diff --check`, and scan for credentials.**
- [x] **Step 3: Mark plan steps complete, commit the module, and merge it into `develop`.**

## Self-review

- Spec coverage: all confirmed metrics, non-mandatory feedback, hidden/idle handling, timeout, sampling threshold, filtering, and drill-down are mapped to executable tasks.
- Placeholder scan: the plan contains no deferred implementation markers.
- Type consistency: `visitSessionId`, `issueSessionId`, `feedbackStatus`, `visibilityLevel`, and the shared feedback values use one spelling across every task.
