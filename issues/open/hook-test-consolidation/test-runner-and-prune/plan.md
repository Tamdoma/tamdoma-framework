# Plan: test-runner-and-prune

## Decisions

- **D1 — Single runner.** Root `bunfig.toml` (new) sets `[test] preload = ["./.claude/hooks/tests/harness/spec-sandbox-preload.ts"]`. `hooks:selftest` = `bun test --isolate .claude/hooks/tests`; `hooks:parity` = `bun test --isolate .claude/hooks/tests/enforcement-parity.test.ts`. Verified on Bun 1.4.0: `--isolate` re-runs the preload per file with fresh env/module state, so each file gets its own sandbox root. `bunfig.toml` is read from the process cwd only — every `bun test` invocation must run from the repo root or the sandbox silently does not apply.
- **D2 — Rename is the wiring.** `bun test` discovers only `*.test.ts`, recursively. Every `test-*.ts` becomes `<name>.test.ts` (strip the prefix); the four sole-coverage files take module names: `gates.test.ts`, `lock-ownership.test.ts`, `parallel-tracker.test.ts`, `checkpoint-gate.test.ts`. `scan-*.ts`, `_concurrent-writer-helper.ts`, `fixtures/` keep their names; `fixtures/` must stay free of `*.test.ts`.
- **D3 — Conversion is codemod + audit.** Mechanical pass: swap `harness/test-harness` `test`/`finish` and `harness/asserts` for `bun:test` `test`/`expect`; delete `finish()`, every `process.exit`, `require.main` footers and self-executing shebang runners. Assert mapping: `assertEqual(a,b,msg)` → `expect(a, msg).toBe(b)`; `assertContains` → `toContain`; `assertNull`/`assertNotNull` → `toBeNull()`/`not.toBeNull()`; `assertDeepEqual` → `toEqual`; `assert`/`assertTrue`/`assertFalse` → `toBe(true)`/`toBe(false)`. Mandatory per-file audit after the codemod: the harness ran `test()` bodies at the call site while `bun:test` collects first — module-scope code interleaved between `test()` calls moves into `beforeEach`/`beforeAll` or the test body. This audit is not optional; skipping it ships silent ordering bugs.
- **D4 — chdir and timeouts.** The 4 `process.chdir` files (`enforcement-parity`, `batch-prep-enforcement`, `rule-pipeline-order`, `satellite-approve-trust-boundary`) pass the fixture root through `runCliHook`'s existing `cwd` option and `spawnSync` `cwd`; module-scope `require` resolution is checked per file. Explicit `{ timeout }` on the ~25 spawn-heavy files (default is 5s).
- **D5 — Harness.** Delete `harness/test-harness.ts` and `harness/asserts.ts`. Keep `run-hook.ts`, `temp-project-root.ts`, `state-fixtures.ts`, `spec-sandbox-preload.ts`, `fixtures/`. New `harness/index.ts` exports `resetHookState(): void` calling `invalidateCache()` then `resetState()` from `hook-state-core`. Files needing a clean slate call it in `beforeEach` — explicit only, never automatic (automatic reset is foreclosed; `checkpoint-gate` and `git-signal-queue` share state across cases on purpose).
- **D6 — Orphan dispositions (15).**
  - Delete: `test-clause-splitting.ts` (targets `splitIntentClauses`/`generateQueryVariants` no longer exist in `skill-registry.ts`); `test-checkpoint-gate-integration.ts` (spawns the real posttool-agent hook with cwd = live worktree — the worktree-destruction lesson); `test-hooks-selftest-sandbox-wiring.ts` (asserts the now-required bunfig preload is forbidden); the 2 `buildAgentCommitMessage` cases in `test-git-messages.ts` (function absent from `infrastructure/git-messages.ts`; the file cannot compile today).
  - Fix and wire (sole coverage): `test-lock-ownership.ts`, `test-parallel-tracker.ts` (covers `hook-state-tracking.ts`), `test-gates-integration.ts` (sole coverage of `gates.ts`), `test-checkpoint-gate.ts` (checkpoint-gate null paths).
  - Fold unique cases into owner files, drop duplicates: `test-paragraph-rhythm.ts`, `test-handoff-schema-blueprint-variant.ts`, `test-satellite-token-edge-registration.ts`, `test-satellite-token-location-gate.ts`, `test-satellite-token-output-contract.ts`.
  - Convert and wire: `test-git-ops.ts`, `test-git-messages.ts`, `test-git-signal-queue.ts`, `test-git-executor.ts` — all already use temp repos; `git-signal-queue` swaps its `invalidateCache()` calls for `resetHookState()`.
- **D7 — Script graph (criterion 4 resolved in rebuttal).** No npm script may list an individual hook test file except `hooks:parity`. Delete `hooks:test-git`, `test:handoff-fixtures`, `hooks:analytics-contracts` (no callers; file already runs in the chain). Drop `bun run test:handoff-fixtures` from `hooks:verify:core` and `bun .claude/hooks/tests/test-workspace-paths.ts` from `framework:verify:core` — both files join the suite by discovery. `hooks:typecheck:state-fixtures` moves its file list into a new `tsconfig.hooks-tests-fixtures.json` (same flags: `--strict --target ES2022 --module commonjs --moduleResolution node --esModuleInterop --skipLibCheck --types bun`; `include` = the two renamed test files plus `harness/state-fixtures.ts`, `harness/temp-project-root.ts`) so the script becomes `tsc --noEmit -p tsconfig.hooks-tests-fixtures.json` and package.json names no test files.
- **D8 — Docs sweep.** `.claude/hooks/AREA.md`: replace the `&&`-chain and `--preload` lines with the rule — one test file per source module named `<module>.test.ts`, `bun:test` only, never spawn the real hooks against the checkout cwd. `.claude/docs/validation.md`: row 51 `test:handoff-fixtures` → `hooks:selftest`; row 52 (fixture sandbox wiring, names the deleted file) rewritten to describe the bunfig preload; row 50 `test-handoff-schema-subroutine-contracts.ts` → renamed file. `.claude/hooks/README.md`: `test-hook-syntax.ts` references → `hook-syntax.test.ts` and `bun test` invocation. `.claude/docs/framework-overview.md`: line 253 `test-normalize-agent-canonicalization.ts` → renamed; line 542 "per-command preload" → bunfig preload wording.
- **D9 — No invented deletions.** `test-verify-script-graph.ts` → `verify-script-graph.test.ts`, converted as-is: the live file contains no selftest-list assertions (it asserts wrapper graph shape and the `hooks:typecheck:state-fixtures` inclusion, which survives under the same script name). `test-hooks-selftest-hermeticity.ts` → `hooks-selftest-hermeticity.test.ts`, converted, sanctioned-path entries updated to new file names.
- **D10 — Generated last.** `.claude/hooks/checksums.json` regenerated after any rebase, as the final step before commit (checksums-after-rebase lesson).

## Read-first paths

- `issues/open/hook-test-consolidation/test-runner-and-prune/{brief,design}.md`, `positions-A.md`, `positions-B.md`, `rebuttal-A.md`, `rebuttal-B.md`
- `package.json` (script graph), `tsconfig.hooks.json`, `bunfig.toml` (new)
- `.claude/hooks/tests/harness/{test-harness,asserts,run-hook,spec-sandbox-preload,temp-project-root,state-fixtures}.ts`
- `.claude/hooks/infrastructure/hook-state-core.ts` (`resetState` line 606, `invalidateCache` line 624), `hook-state-tracking.ts`, `gates.ts`, `git-messages.ts`, `skill-registry.ts`
- `.claude/hooks/tests/{test-enforcement-parity,test-checkpoint-gate,test-parallel-tracker,test-lock-ownership,test-gates-integration,test-git-messages,test-git-signal-queue,test-verify-script-graph,test-hooks-selftest-hermeticity,test-hooks-selftest-sandbox-wiring}.ts`
- `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/hooks/checksums.json`, `.claude/hooks/scripts/generate-checksums.ts`
- `.claude/docs/{validation,framework-overview}.md`
- `learnings/LESSONS.md`, `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md`, `learnings/history/2026-09-12-checksums-after-rebase.md`

## Needed interfaces

- `bunfig.toml`: `[test] preload = ["./.claude/hooks/tests/harness/spec-sandbox-preload.ts"]`
- `harness/index.ts`: `export function resetHookState(): void` → `invalidateCache(); resetState();` from `../infrastructure/hook-state-core` (verify exact import path — `infrastructure/hook-state` re-exports exist; `git-signal-queue` imports `../infrastructure/hook-state`)
- `tsconfig.hooks-tests-fixtures.json`: strict flags + `types: ["bun"]`, `include` = `tests/harness/state-fixtures.ts`, `tests/harness/temp-project-root.ts`, `tests/state-fixtures.test.ts`, `tests/temp-project-root.test.ts`

## Ordered checklist

1. Confirm base: worktree is on `handoff-contract-slim` tip (89113b053); if main has moved past it, rebase first.
2. Land `bunfig.toml`, `harness/index.ts` + `resetHookState()`, `tsconfig.hooks-tests-fixtures.json`.
3. Codemod: `git mv` renames per D2; import swaps, assert→expect, `finish()`/`process.exit`/`require.main`/shebang removal per D3.
4. Per-file audit per D3/D4/D5: ordering, `chdir`→spawn `cwd`, timeouts, `resetHookState()` in `beforeEach` where needed. Run each converted file in isolation.
5. Orphan dispositions per D6; record one disposition line per file for the leaf log.
6. `package.json` script graph per D7.
7. Docs sweep per D8/D9.
8. Regenerate `checksums.json` (D10).
9. Full verification pass below.

## Verification

- `bun run hooks:selftest` → resolves to `bun test --isolate .claude/hooks/tests`, exit 0; `hooks-selftest-hermeticity.test.ts` green (no `.spec` write outside temp root).
- `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:verify` exit 0.
- `bun run test:integrations` — see open limitation; no new failures beyond the recorded baseline.
- Greps under `.claude/hooks/tests/`: zero `harness/test-harness` or `harness/asserts` imports; zero `process.exit`; zero `process.chdir`; `test-harness.ts`/`asserts.ts` absent; every test file `*.test.ts`; no `*.test.ts` under `fixtures/`.
- `package.json`: no script lists an individual hook test file except `hooks:parity`; `hooks:test-git`, `test:handoff-fixtures`, `hooks:analytics-contracts` absent.
- Leaf log: one disposition line per each of the 15 files; `lock-ownership`, `parallel-tracker`, `gates.ts`, checkpoint-gate null paths each named by a passing test.
- `checkpoint-gate.test.ts`, `git-messages.test.ts`, `git-signal-queue.test.ts` pass in isolation (`bun test <file>` from repo root) and in the full run.
- `bun run hooks:verify` checksum check passes on regenerated `checksums.json`.
- The 10 pre-existing `bun:test` suites (integrations/tests, arch-define-entity, ssh) pass under the root bunfig — verified preload-neutral at plan time.

## Open limitation

`bun run test:integrations` exits 1 on this base: `lens-closure-proof.test.ts` "passes one canonical resolve through the spawned hook and runner with PATCH proof" fails because `handoff-contract-slim` removed `handoff.subroutines` and the test's fixture still emits it (`handoff-subroutines-removed` block). It fails identically with and without the new bunfig, passes on main, and is outside this leaf's owned surfaces — recorded here so the checker does not attribute it to this leaf. If `handoff-contract-slim` follow-up fixes land on main before merge, a rebase clears it.

## Dependencies

None blocking. `handoff-contract-slim` is merged into this worktree's base; the only ordering constraint is internal — checksums regenerate last (D10).
