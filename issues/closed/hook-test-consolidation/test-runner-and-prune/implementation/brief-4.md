# Brief 4: special set — 17 files needing judgment + hooks:parity script

## 1. Goal

Convert the files that need more than mechanical transforms (plan D4, D5, D6-partial): the 4 `process.chdir` files, the 4 git files, the 4 sole-coverage files, the 2 sandbox-seam files, the parity runner + its script, the 2 existing `*.test.ts` harness files, and `handoff-fixtures`.

## 2. Acceptance criteria

1. All 17 files exist under their new names, converted to `bun:test`, each passing `bun test --isolate <file>` from repo root.
2. Zero `process.chdir` remains in `.claude/hooks/tests/`; the 4 chdir files pass the fixture root through `CLAUDE_PROJECT_DIR` env and/or spawn `cwd` — `runCliHook` gains a `cwd` option in `RunOptions` if needed (harness file, in scope).
3. `hooks:parity` = `bun test --isolate .claude/hooks/tests/enforcement-parity.test.ts` and exits 0.
4. `test-git-messages.ts` → `git-messages.test.ts` with the 2 `buildAgentCommitMessage` cases deleted (the function does not exist in `infrastructure/git-messages.ts` — the file cannot compile today; this is the fail-first evidence).
5. `git-signal-queue.test.ts` uses `resetHookState()` from `./harness/index` in `beforeEach` where it called `invalidateCache()`; `checkpoint-gate.test.ts` calls `resetHookState()` in `beforeEach` if its cases need a clean slate — explicit only, never automatic.
6. `hooks-selftest-hermeticity.test.ts` sanctioned-path map updated to new file names (`spec-sandbox-paths.test.ts`, `workspace-paths.test.ts`); `verify-script-graph.test.ts` converted as-is — it has no selftest-list assertions to remove.
7. `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (registered checkout), D4/D5/D6
- `.claude/hooks/tests/harness/{run-hook,index,spec-sandbox-preload,temp-project-root}.ts`
- `.claude/hooks/infrastructure/{hook-state-core,hook-state-tracking,gates,git-messages}.ts`
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`detectRepoRoot` reads `CLAUDE_PROJECT_DIR`, line ~38)
- `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md`
- Skill `ponytail.md`

## 4. Change list and needed interfaces

Files and their specific handling (all under `.claude/hooks/tests/`):

- `test-enforcement-parity.ts` → `enforcement-parity.test.ts`: remove `process.chdir(fixtureRoot)`; the fixture root reaches spawned hooks via `CLAUDE_PROJECT_DIR` env (run-hook already spreads `options.env`) and `runCliHook`'s new `cwd` option; module-scope `require('./harness/run-hook')` after chdir must be re-audited — `detectRepoRoot` caches, so set env before first resolution. Update `package.json` `hooks:parity` in the same change.
- `test-batch-prep-enforcement.ts` → `batch-prep-enforcement.test.ts`, `test-rule-pipeline-order.ts` → `rule-pipeline-order.test.ts`, `test-satellite-approve-trust-boundary.ts` → `satellite-approve-trust-boundary.test.ts`: same chdir removal pattern.
- `test-git-ops.ts` → `git-ops.test.ts`, `test-git-messages.ts` → `git-messages.test.ts` (minus 2 dead cases, criterion 4), `test-git-signal-queue.ts` → `git-signal-queue.test.ts` (resetHookState per criterion 5), `test-git-executor.ts` → `git-executor.test.ts`.
- `test-lock-ownership.ts` → `lock-ownership.test.ts`, `test-parallel-tracker.ts` → `parallel-tracker.test.ts`, `test-gates-integration.ts` → `gates.test.ts`, `test-checkpoint-gate.ts` → `checkpoint-gate.test.ts` — sole coverage; module names per D2.
- `test-hooks-selftest-hermeticity.ts` → `hooks-selftest-hermeticity.test.ts` (criterion 6), `test-verify-script-graph.ts` → `verify-script-graph.test.ts` (criterion 6).
- `test-handoff-fixtures.ts` → `handoff-fixtures.test.ts`, `test-workspace-paths.ts` → `workspace-paths.test.ts`.
- `browser-default-chain.test.ts`, `default-browser-policy.test.ts`: already `*.test.ts` names; convert harness → `bun:test` in place.
- `harness/run-hook.ts`: add `cwd?: string` to `RunOptions`, used in the `spawnSync` call (currently hardcodes `process.cwd()`).

Conversion rules identical to batches A/B (bun:test imports, assert map, finish/process.exit/runner-tail removal, ordering audit, spawn timeouts).

## 5. Do-not, reasons and exceptions

- Do not delete `harness/test-harness.ts`/`asserts.ts` — brief-6 owns.
- Do not touch `hooks:selftest`, `hooks:verify:core`, `framework:verify:core`, `test:handoff-fixtures`, `hooks:analytics-contracts`, or `hooks:test-git` — brief-6 owns the rest of the script graph; only `hooks:parity` changes here because its file is renamed in this unit.
- Do not modify `infrastructure/` or `validation/` source — tests adapt to current exports; `run-hook.ts` is a harness file and in scope.
- `checkpoint-gate.test.ts` must never spawn the real posttool-agent hook against the checkout cwd — that was the worktree-destruction bug; its cases exercise gate state functions only.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Add `cwd` to `RunOptions` in `harness/run-hook.ts`.
2. `git mv` + convert the 4 chdir files; verify each spawns hooks against the fixture root without `process.chdir`.
3. `git mv` + convert the 4 git files; delete the 2 dead `buildAgentCommitMessage` cases; wire `resetHookState()`.
4. `git mv` + convert the 4 sole-coverage files to module names.
5. `git mv` + convert hermeticity (update sanctioned map), verify-script-graph, handoff-fixtures, workspace-paths; convert the 2 `*.test.ts` harness files in place.
6. Update `hooks:parity` script; run it.
7. Run each of the 17 files isolated, then the section-7 command.

Advisory size: ~18 files, under 50 turns.

## 7. Commands

`AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All criteria with pasted outputs; the `buildAgentCommitMessage` deletion noted as fail-first evidence (file could not compile before). Fill in below and return the report.

Changed files and reasons: 18 special files converted (worker sa-9, exhausted turns before finishing). B completed: converted 6 leftover harness-import files (browser-default-chain, default-browser-policy, verify-script-graph, handoff-fixtures, workspace-paths, hooks-selftest-hermeticity); updated hermeticity SANCTIONED map to new names; `hooks:parity` = `bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts` (`./` prefix required); `run-hook.ts` gained `cwd?: string` in RunOptions (worker); checkpoint-gate no-gate assertion updated to `{status:'resolved', gate:null}` shape; workspace-paths converted to `mock.module(repoPathsDir, freshQueryBustedImport)` + query-busted `paths.ts` import in `beforeAll` — require.cache eviction and plain query-bust both proved unreliable under `bun test`; module-scope try/finally env restore moved to `afterAll` (it ran at collection time, wiping CLAUDE_PROJECT_DIR before beforeAll).
Tests run: `bun test --isolate` over all 18 files: 216 pass, 0 fail; `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` → 34 pass; `bun run contracts:verify` → contracts: ok.
Known limitations: none.
Unverified criteria: none.
