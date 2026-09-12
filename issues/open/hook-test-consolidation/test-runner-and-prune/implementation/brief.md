# Implementation brief: test-runner-and-prune

## 1. Goal

Execute plan.md D1–D10: move `.claude/hooks/tests/` to a single `bun test --isolate` runner fed by a root `bunfig.toml` preload, rename every surviving file to `*.test.ts`, convert all to `bun:test`, delete the hand-rolled harness, disposition the 15 orphans, rewire the script graph per criterion 4, update docs, regenerate checksums last.

## 2. Acceptance criteria

1. `bun run hooks:selftest` resolves to `bun test --isolate .claude/hooks/tests`, exit 0, `hooks-selftest-hermeticity.test.ts` green.
2. `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:verify`, `bun run test:integrations` exit 0 — except the one recorded baseline failure (lens-closure-proof, pre-existing on this base).
3. No file under `.claude/hooks/tests/` imports `harness/test-harness` or `harness/asserts`, calls `process.exit`, or calls `process.chdir`; `test-harness.ts` and `asserts.ts` do not exist.
4. Every test file is `*.test.ts`; no npm script lists individual hook test files except `hooks:parity`; `hooks:test-git`, `test:handoff-fixtures`, `hooks:analytics-contracts`, `test-hooks-selftest-sandbox-wiring` gone.
5. Each of the 15 orphans has a one-line disposition in the leaf log; `lock-ownership`, `parallel-tracker`, `gates.ts`, checkpoint-gate null paths each named by a passing test.
6. `harness/index.ts` exports `resetHookState()` calling `invalidateCache()` + `resetState()`; `checkpoint-gate`, `git-messages`, `git-signal-queue` pass isolated and in the full run.
7. `checksums.json` regenerated after any rebase; `hooks:verify` checksum check passes.
8. `.claude/hooks/AREA.md` states: one test file per source module named `<module>.test.ts`, bun:test only, never spawn real hooks against checkout cwd.

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/{brief,design,plan}.md` (in the registered checkout, not the worktree)
- `package.json`, `tsconfig.hooks.json`
- `.claude/hooks/tests/harness/{test-harness,asserts,run-hook,spec-sandbox-preload,temp-project-root,state-fixtures}.ts`
- `.claude/hooks/infrastructure/hook-state-core.ts` (resetState:606, invalidateCache:624)
- `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md`, `2026-09-12-checksums-after-rebase.md`
- This skill's `ponytail.md`

## 4. Units

- brief-1: infra — `bunfig.toml`, `harness/index.ts` + `resetHookState()`, `tsconfig.hooks-tests-fixtures.json`, convert `test-state-fixtures.ts` + `test-temp-project-root.ts`, migrate `hooks:typecheck:state-fixtures`.
- brief-2: mechanical batch A — 40 files `test-agent-lane-scope-tripwires` … `test-hook-syntax`.
- brief-3: mechanical batch B — 44 files `test-inject-context` … `test-write-lane-reachability`.
- brief-4: special set — 17 files needing judgment (chdir, git, sole-coverage, sandbox seam, parity + `hooks:parity` script).
- brief-5: orphan dispositions — 3 deletions + 5 folds + disposition lines.
- brief-6: wiring — delete harness files, `hooks:selftest`/`hooks:verify:core`/`framework:verify:core` rewires, script deletions, docs sweep, checksums.

## 5. Do-not

- Do not change any file under `.claude/hooks/{validation,infrastructure,pretool,posttool,subagentstart,userprompt}` — fixing a test to match current exports is in scope, changing an export is not. Exception: none.
- No per-module folding beyond the 5 named orphans — sibling leaves own that.
- No automatic per-test reset — foreclosed by design; `resetHookState()` is explicit `beforeEach` only.
- Do not commit anything under `issues/` — artifacts live only in the registered checkout.
- Do not weaken or skip a failing test to go green; a test that cannot pass returns a mismatch.

## 6. Order

brief-1 → brief-2 → brief-3 → brief-4 → brief-5 → brief-6, sequential, one worktree. B then runs the full suite (`hooks:verify`, `test:integrations`) and repairs or sub-briefs failures.

## 7. Commands

Workers run only: `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 8. Done-when

All 8 acceptance criteria hold with pasted command evidence; the 15 disposition lines are in the report; known limitation (lens-closure-proof baseline failure) is restated.
