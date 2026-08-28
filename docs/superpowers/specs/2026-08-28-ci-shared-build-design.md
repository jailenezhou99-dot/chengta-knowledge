# CI Shared Build Design

## Context

The first GitHub Actions run for commit `f2c4523` installs dependencies and passes database validation, linting, and type checking, but fails during `pnpm test`. The `@chengta/ai` tests import runtime values from `@chengta/shared`. The shared package exports runtime JavaScript from `dist/index.js`, while a fresh CI checkout has no ignored `dist/` output and the root Turbo test graph does not build dependency packages before testing them.

## Goal

Make `pnpm test` reliable in a clean checkout so the existing GitHub Actions quality gate can proceed through test, build, and end-to-end validation.

## Non-goals

- Do not change GitHub Actions versions or address the separate Node.js 20 deprecation warning.
- Do not change shared contracts, package exports, database definitions, application behavior, environment variables, or API schemas.
- Do not bypass, remove, or weaken any CI step or test.

## Approaches Considered

1. Add an `@chengta/ai` `pretest` script that builds `@chengta/shared`. This is the selected approach because it fixes the package at the point where the runtime dependency is required and mirrors the existing dependency-build pattern in `@chengta/api`.
2. Add `^build` to the root Turbo `test` dependency graph. This is broader than the observed failure and changes protected root configuration for every package.
3. Point `@chengta/shared` runtime exports at TypeScript source. This would change package runtime semantics and could mask packaging errors.

## Design

Add the following lifecycle script to `packages/ai/package.json`:

```json
"pretest": "pnpm --filter @chengta/shared build"
```

When Turbo runs the AI package test task, pnpm executes `pretest` first. TypeScript emits `packages/shared/dist/index.js`, after which Vitest can resolve the existing `@chengta/shared` runtime export without changing production package metadata. The existing `test` script remains `vitest run`, and the GitHub Actions workflow remains unchanged.

## Validation

Validation must prove the fix works without relying on locally retained build output:

1. Reproduce the failure in a temporary clean checkout before applying the script change.
2. Apply the script change in the repair branch.
3. Repeat the AI test in a clean checkout and confirm it passes while generating the shared package output automatically.
4. Run the repository gates required by `AGENTS.md`: `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
5. Push the repair branch, open a pull request into `main`, and confirm the pull-request GitHub Actions run succeeds.

## Error Handling and Rollback

If the shared build fails, the `pretest` lifecycle stops immediately and Vitest does not run, preserving the real error. If the change causes an unexpected regression, revert the single package-script commit; no data, schema, environment, or runtime migration is involved.

## Delivery

Work occurs on `fix/ci-shared-build` in accordance with the repository rule forbidding direct commits to `main` or `develop`. The change is delivered through a pull request and is complete only after GitHub Actions reports success.
