# CI Shared Build Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the existing GitHub Actions CI pass from a clean checkout by ensuring `@chengta/shared` is built before `@chengta/ai` tests resolve its runtime export.

**Architecture:** Keep the CI workflow and shared package contract unchanged. Add a package-local pnpm lifecycle hook to `@chengta/ai`, so every invocation of its test script prepares the required shared runtime artifact before Vitest starts.

**Tech Stack:** pnpm 11.19.0, Turbo 2.10.11, TypeScript 7.0.2, Vitest 4.1.11, GitHub Actions.

## Global Constraints

- Work only on `fix/ci-shared-build`; do not commit directly to `main` or `develop`.
- Do not change shared contracts, package exports, database definitions, API schemas, environment variables, application behavior, or GitHub Actions versions.
- Do not delete, skip, or weaken tests or quality gates.
- Before delivery, run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
- Deliver through a pull request into `main` and verify the GitHub Actions result.

---

### Task 1: Reproduce and repair the clean-checkout AI test

**Files:**
- Modify: `packages/ai/package.json`
- Test: `packages/ai/src/index.test.ts`
- Test: `packages/ai/src/saas-provider.test.ts`

**Interfaces:**
- Consumes: `@chengta/shared` runtime export at `packages/shared/dist/index.js`.
- Produces: an `@chengta/ai` `pretest` lifecycle hook that runs `pnpm --filter @chengta/shared build` before `vitest run`.

- [ ] **Step 1: Reproduce the failure from the current clean Git tree**

```bash
ci_repro_dir="$(mktemp -d)"
git archive HEAD | tar -x -C "$ci_repro_dir"
cd "$ci_repro_dir"
pnpm install --frozen-lockfile
pnpm --filter @chengta/ai test
```

Expected: FAIL with `Failed to resolve entry for package "@chengta/shared"` because `packages/shared/dist/index.js` is absent.

- [ ] **Step 2: Add the minimal package-local dependency build**

Change the `scripts` object in `packages/ai/package.json` to:

```json
"scripts": {
  "build": "tsc -p tsconfig.build.json",
  "typecheck": "tsc -p tsconfig.json",
  "pretest": "pnpm --filter @chengta/shared build",
  "test": "vitest run"
}
```

- [ ] **Step 3: Run focused local verification**

```bash
pnpm --filter @chengta/ai test
```

Expected: the shared package builds first and every AI Vitest test passes.

- [ ] **Step 4: Run all repository quality gates**

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Expected: every command exits with status 0.

- [ ] **Step 5: Commit the implementation**

```bash
git add packages/ai/package.json
git commit -m "fix: build shared package before AI tests"
```

Expected: one implementation commit that changes only `packages/ai/package.json`.

- [ ] **Step 6: Verify from a clean archive of the repaired commit**

```bash
ci_verify_dir="$(mktemp -d)"
git archive HEAD | tar -x -C "$ci_verify_dir"
cd "$ci_verify_dir"
pnpm install --frozen-lockfile
pnpm --filter @chengta/ai test
```

Expected: PASS without any pre-existing `packages/shared/dist` directory.

### Task 2: Deliver through GitHub and verify CI

**Files:**
- No additional repository files.

**Interfaces:**
- Consumes: branch `fix/ci-shared-build` with the design, plan, and implementation commits.
- Produces: a GitHub pull request into `main` with a successful `validate` job.

- [ ] **Step 1: Push the repair branch**

```bash
git push -u origin fix/ci-shared-build
```

Expected: the remote branch is created and local tracking is configured.

- [ ] **Step 2: Open the pull request**

Create a pull request from `fix/ci-shared-build` into `main` with title `fix: build shared package before AI tests`. State that the change adds only the AI `pretest` lifecycle hook and does not alter contracts, data, environment variables, or application behavior.

Expected: GitHub creates a pull request and triggers `.github/workflows/ci.yml` for the `pull_request` event.

- [ ] **Step 3: Verify GitHub Actions**

Wait for the pull-request `validate` job to finish. Confirm dependency installation, database generation and validation, lint, typecheck, unit tests, build, and end-to-end tests all complete successfully.

Expected: the pull request shows a green CI check with conclusion `success`.

- [ ] **Step 4: Record delivery evidence**

```bash
git status --short --branch
git log -3 --oneline --decorate
git ls-remote --heads origin fix/ci-shared-build
```

Expected: the working tree is clean, local and remote repair branches point to the same implementation commit, and the GitHub Actions run URL is available for handoff.
