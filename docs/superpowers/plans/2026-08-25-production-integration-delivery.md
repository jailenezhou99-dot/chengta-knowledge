# Production Integration and Delivery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the verified functional MVP into a durable, self-contained deployment with PostgreSQL persistence, real document upload, repository-backed retrieval, repeatable container initialization, and auditable operating instructions.

**Architecture:** Keep repository interfaces and use in-memory implementations when `DATA_PERSISTENCE=memory`; use shared Prisma repositories when `DATA_PERSISTENCE=postgres`. Store original files in a private durable volume for self-contained UAT or S3-compatible storage for production, extract approved text into versioned database records, and make published records searchable through a database provider when no external SaaS is configured. Docker Compose initializes PostgreSQL, migrations, safe fixture accounts, and durable source storage before starting the web/API services.

**Tech Stack:** PostgreSQL 17, Prisma 7.9.1, NestJS 11, private filesystem/S3 storage, AWS SDK v3, PDF/DOCX/TXT extraction, Docker Compose, Nginx, Vitest, Playwright.

## Global Constraints

- Local automated tests default to memory repositories and require no Docker.
- Production containers use PostgreSQL and never lose knowledge or analytics data on API restart.
- Database migrations are forward-only; restore and rollback procedures require explicit operator input.
- Uploaded files are private, limited to 10 MB, and restricted to PDF, DOCX, TXT, and Markdown.
- Extracted text is never published until content and permission reviews both approve it.
- The self-contained database retrieval mode only searches published, authorized versions.
- External SaaS mode remains available through the existing adapter and environment variables.
- UAT fixture login is enabled only by explicit `AUTH_ALLOW_DEV_LOGIN=true`; production SSO replacement remains behind `AuthProvider`.
- No password, API key, access key, production domain, or real financial document is committed.

---

### Task 1: Initial migration, seed, and shared Prisma lifecycle

**Files:**
- Create: `packages/database/prisma/migrations/20260825000000_initial/migration.sql`
- Create: `packages/database/prisma/seed.ts`
- Modify: `packages/database/prisma/schema.prisma`
- Modify: `packages/database/prisma.config.ts`
- Modify: `packages/database/package.json`
- Create: `apps/api/src/database/database.module.ts`
- Create: `apps/api/src/database/database.tokens.ts`
- Modify: `apps/api/package.json`
- Modify: `apps/api/src/app.module.ts`

- [x] Write schema and seed tests for all five UAT users, finance L1-L4 spaces, document source metadata, and activity event indexes.
- [x] Generate and validate a full initial PostgreSQL migration from the Prisma schema.
- [x] Add an idempotent seed command and a shared Nest Prisma client that disconnects cleanly.
- [x] Keep memory mode as the default when no database configuration is present.

### Task 2: Durable knowledge, analytics, and database retrieval providers

**Files:**
- Create: `apps/api/src/knowledge/prisma-knowledge.repository.ts`
- Create: `apps/api/src/analytics/prisma-analytics.repository.ts`
- Create: `apps/api/src/chat/database-knowledge.provider.ts`
- Create: repository/provider unit tests under their corresponding modules.
- Modify: knowledge, analytics, and chat modules to select providers from configuration.

- [x] Implement Prisma transactions for document creation, versions, dual review, publish, archive, and replacement of prior published versions.
- [x] Persist every raw analytics event idempotently and reconstruct the same shared report shape after restart.
- [x] Search only published versions in caller-authorized spaces and return canonical citations and original content metadata.
- [x] Prove L1-L4 isolation and publication status with provider tests.

### Task 3: Private file upload, extraction, preview, and source metadata

**Files:**
- Create: `apps/api/src/storage/*`
- Create: `apps/api/src/knowledge/document-parser.ts`
- Modify: `apps/api/src/knowledge/knowledge.controller.ts`
- Modify: knowledge types/repositories and admin API/UI.
- Modify: `.env.example`, OpenAPI, package manifests, and lockfile.

- [x] Add failing tests for supported PDF/DOCX/TXT/MD uploads, unsupported types, size limit, sanitized names, storage errors, and parser errors.
- [x] Store original bytes behind an object-storage interface and return extracted text plus an opaque object key.
- [x] Replace “模拟正文” with file selection plus editable extracted-text preview while retaining manual text entry.
- [x] Persist source filename, MIME type, size, and object key on the version record.

### Task 4: Container startup, same-origin routing, UAT login gate, and operations

**Files:**
- Modify: `deploy/docker-compose.yml`, `deploy/Dockerfile`, and `deploy/nginx/nginx.conf`.
- Create: `deploy/.env.production.example`, `deploy/scripts/backup.sh`, `restore.sh`, `rollback.sh`, and `smoke-test.sh`.
- Modify: API auth configuration and both web API clients.
- Modify: `README.md` and create `docs/operations/deployment-runbook.md`.

- [x] Add migration, seed, private source volume, PostgreSQL, and readiness dependencies to Compose.
- [x] Proxy `/api` from both web hosts and use same-origin API calls in production builds.
- [x] Require explicit UAT login enablement and document the SSO handoff required before public production use.
- [x] Add safe backup, restore, image rollback, smoke-test, HTTPS/domain, monitoring, and ICP readiness instructions.

### Task 5: Release audit and evidence

**Files:**
- Create: `docs/operations/acceptance-checklist.md`
- Create: `docs/operations/known-limitations.md`
- Create: `docs/operations/release-notes-v0.1.0.md`
- Modify: CI, root scripts, and this plan where evidence requires it.

- [x] Run schema validation, migration reproducibility, lint, typecheck, unit, build, and all browser tests.
- [x] Validate Compose and Nginx syntax with locally available parsers; if Docker is unavailable, state that container execution remains an external acceptance step rather than claiming it passed.
- [x] Scan tracked files for credentials and inspect desktop/mobile screenshots.
- [x] Audit every explicit MVP requirement against files, tests, runtime evidence, or a clearly named external UAT prerequisite.
- [x] Merge to `develop`, fast-forward `main`, tag `v0.1.0`, and leave a clean worktree.

## Self-review

- Coverage includes every completion gap found in the current repository: persistence, migrations, seed, uploads, published-document retrieval, same-origin routing, login gating, backup/rollback, and final evidence.
- No new workflow automation, ERP/OA integration, or real-time financial decisioning is introduced.
- Real company content, external SaaS credentials, production domains, TLS certificates, and enterprise SSO remain operator inputs and are documented as such rather than fabricated.
