# Sub-brief U8a — repair shard E: mid tail, first half

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned files. Plan decision D4: fix at the type or the data, never a new cast or suppression.

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. Owned `.test.ts` files still pass under `bun test --isolate`.

Owned files (base errors):
- `.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts` (6)
- `.claude/hooks/tests/phase-advance-replays.test.ts` (6)
- `.claude/hooks/tests/manifest-enforcement.test.ts` (6)
- `.claude/hooks/tests/ia-spine.test.ts` (6)
- `.claude/hooks/tests/csp-spine.test.ts` (6)
- `.claude/hooks/tests/step-commit-baseline.test.ts` (5)
- `.claude/hooks/tests/skill-invocation-guard.test.ts` (5)
- `.claude/hooks/tests/republish.test.ts` (5)
- `.claude/hooks/tests/record-design-step-timing.test.ts` (5 — includes TS2459 `ReplayConsumer`, `SessionRecord` imported from `../../workflow/scripts/run-satellite-live-replay` which declares but does not export them; fix the import to the module that owns the types, and if they live only in that file, export them there — that file IS owned by you as a co-owned production path for this one change)
- `.claude/workflow/scripts/run-satellite-live-replay.ts` (owned ONLY for adding the two missing `export` keywords if the types live there)
- `.claude/hooks/tests/parallel-with-phase-flow.test.ts` (5)
- `.claude/hooks/tests/declared-output-window.test.ts` (5)
- `.claude/hooks/tests/validate-parallel-execution.test.ts` (4)
- `.claude/hooks/tests/photo-intake-optimizer.test.ts` (4)
- `.claude/hooks/tests/mockup-bundle.test.ts` (4)
- `.claude/hooks/tests/backlink-audit-spine.test.ts` (4)
- `.claude/hooks/tests/scratch-root-inventory.test.ts` (3)
- `.claude/hooks/tests/refine-writer-sync-gate.test.ts` (3)
- `.claude/hooks/tests/recording-driver-cleanup.test.ts` (3)
- `.claude/hooks/tests/producer-consumer-bindings.test.ts` (3)

## 3. Read-first list

Owned files and each import that errors; `run-satellite-live-replay.ts` type declarations for the record-design-step-timing fix. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"`. `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the 19 files above. Prerequisite: U1. No shared test resource. Worktree creation commit: 2bf559d251.

## 5. Do-not

- Do not edit other files; a cause in an imported module (other than the named `run-satellite-live-replay.ts` export fix) is a mismatch.
- Do not change expectations; wrong expectations are mismatches.
- Invalid-data-at-boundary literals type at the boundary input, never cast.
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit.
- No `akrogon verify`/`akrogon phase`/framework:verify.
- Restated: owned files only, strict-clean, no casts; else mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep` owned paths.
3. Fix file by file; re-grep until zero.
4. Run section-7.
5. One commit; `Test-Change:` trailer per changed `.test.ts` file.

Advisory size: 19 files, ~90 errors, under 80 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u8a-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; owned-error count must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u8a-tests -- bun test --isolate` + each owned `.test.ts` path — must exit 0.

## 8. Done-when, evidence and report

Zero owned errors; tests green; check lines cited; one commit with `Test-Change:` trailers.

Changed files and reasons: all 19 owned .test.ts files — type/data fixes only (assertions for maybe-null reads, typed invocation builders to NormalizedInvocation/ParsedHandoff/EnforcementContext, AgentLifecycleEntry for ledger seeds, (number | null) statuses from spawn close events, ReplayConsumer import moved to lib/satellite-replay-consumer and SessionRecord to lib/session-trace per the brief's import-to-owner option, stubConsumer padding to the real ReplayConsumer shape, test() timeout option moved to the positional third arg, bun spawn readonly stdio array spread at call sites, buffer byte-equality via .equals(), 'grey' -> 'b-w' in the sharp colorspace check, union narrowing after gate-resolution expects). run-satellite-live-replay.ts needed no edits: the types live in lib modules, so the test import was redirected instead of adding exports.
Tests run: akrogon run-check --name u8a-tsc -- npx tsc --noEmit -p tsconfig.hooks.json -> check-u8a-tsc-1795001279794-3244740.log, owned-file error count 0 (102 errors remain, all in non-owned files); akrogon run-check --name u8a-tests -- bun test --isolate ./<each owned .test.ts> -> check-u8a-tests-1795001362405-3259971.log exit 0, 444 pass 0 fail across 19 files.
Known limitations: tsc still reports 102 errors repo-wide, all outside owned files; two pre-existing worktree-HEAD errors in tests/fixtures/{backlink-audit-spine,csp-spine} scripts were not in the baseline log and were left untouched as non-owned; an earlier u8a-tests check (check-u8a-tests-1795001288711-3257093.log) ran zero tests because bun treats bare paths as name filters — superseded by the passing run with ./ prefixes.
Unverified criteria: none
