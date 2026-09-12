# Brief 1 — create 5 new owner files (multi-input merges)

## 1. Goal

Create 5 owner test files, each merging 2 input files, per plan D2. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/remaining-module-tests`. All paths below are relative to `.claude/hooks/tests/`.

## 2. Acceptance criteria

1. These owner files exist and pass `bun test`:
   - `pretool-agent.test.ts` ← `mode-drift-pretool.test.ts` + `resume-state-contract.test.ts` (both spawn `pretool/pretool-agent.ts`)
   - `pretool-web-surface.test.ts` ← `browser-path-policy-hooks.test.ts` (spawns `pretool/pretool-web-surface.ts`)
   - `hook-state.test.ts` ← `phase-advancement.test.ts` + `lock-ownership.test.ts` (both exercise `infrastructure/hook-state.ts`)
   - `paths.test.ts` ← `shared-deliverables.test.ts` + `workspace-paths.test.ts` (both exercise `infrastructure/paths.ts`)
   - `run-with-root-state-guard.test.ts` ← `verify-script-graph.test.ts` + `root-state-guard.test.ts` (both test `scripts/run-with-root-state-guard.ts` wiring)
2. Every test case from each input lands in the owner; no assertion dropped or weakened.
3. The 10 input files are deleted after their content lands.
4. Owners use `bun:test` imports, explicit `timeout` on spawn-heavy tests, `cwd` on spawns (never `process.chdir`), `resetHookState()` from `./harness/index.ts` where the input did manual cache/state resets.
5. No owner imports `harness/test-harness` or `harness/asserts`, calls `process.exit`, or spawns a hook with checkout as cwd.

## 3. Read-first list

- `issues/open/hook-test-consolidation/remaining-module-tests/plan.md` (D2, D5, D6)
- The 10 input files themselves
- `.claude/hooks/tests/harness/index.ts` and `harness/run-hook.ts`
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- Merge = concatenate test cases into the owner file, dedupe shared imports/helpers, keep each input's cases in a `describe` block or clearly separated section named after the input.
- `resetHookState(): void` from `./harness/index.ts` — calls `invalidateCache()` + `resetState()`.
- `runCliHook(hookPath: string, opts)` from `./harness/run-hook.ts` — check its signature before use; spawn-based inputs may keep `spawnSync` if `runCliHook` doesn't fit, but must pass `cwd` explicitly.

## 5. Do-not

- Do not change hook source files.
- Do not drop assertions; do not rename test cases (names are the no-case-lost evidence).
- Do not touch the 29 sibling-claimed files (plan D1).
- Do not add `process.exit`, `process.chdir`, or imports of deleted harness modules.
- Mismatch (e.g. an input actually exercises a different module) → return evidence to B, do not improvise a different owner.

## 6. Ordered steps

For each of the 5 owners: read both inputs → write owner file → `bun test .claude/hooks/tests/<owner>` green → delete inputs → move to next. Advisory: ~15 files, under 60 turns.

## 7. Commands

`AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775` then `bun run hooks:parity && bun run contracts:verify` at the end. Per-owner: `bun test .claude/hooks/tests/<owner>.test.ts` from repo root.

## 8. Done-when, evidence and report

All 5 owners green, 10 inputs deleted, mapping recorded below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
