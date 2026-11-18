# Sub-brief U9a — repair shard G: singles, first third

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned files (1 base error each). Plan decision D4: fix at the type or the data, never a new cast or suppression.

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. Owned files still pass under `bun test --isolate`.

Owned files (1 error each):
- `.claude/hooks/tests/admission-tail-reads.test.ts` (TS2554 arg count ~85)
- `.claude/hooks/tests/binding-checks.test.ts`
- `.claude/hooks/tests/business-write-process.test.ts`
- `.claude/hooks/tests/client-handover.test.ts`
- `.claude/hooks/tests/close-attempt-records.test.ts`
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`
- `.claude/hooks/tests/declared-surfaces.test.ts`
- `.claude/hooks/tests/deliverable-verification.test.ts` (stale keys Bun ignored — fix the data)
- `.claude/hooks/tests/dispatch-outcome.test.ts`
- `.claude/hooks/tests/extract-worker-reads-proof.test.ts`
- `.claude/hooks/tests/family-artifact.test.ts`
- `.claude/hooks/tests/family-membership-spine.test.ts`
- `.claude/hooks/tests/family-resolver.test.ts`
- `.claude/hooks/tests/family-secondary-conflicts.test.ts`
- `.claude/hooks/tests/gate-findings-write.test.ts`
- `.claude/hooks/tests/gates.test.ts` (TS2459: `type Gate` imported from `'../infrastructure/gates'` declares it locally but does not export it — `Gate` is imported there from `'../types'`; fix the test's import to `'../types'`)

## 3. Read-first list

Owned files and each import that errors. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"`. `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the 16 files. Prerequisite: U1. No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not edit other files; a cause in an imported module is a mismatch.
- Do not change expectations; wrong expectations are mismatches.
- Invalid-data-at-boundary literals type at the boundary input, never cast.
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit.
- No `akrogon verify`/`akrogon phase`/framework:verify.
- Restated: owned files only, strict-clean, no casts; else mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep` owned paths for live errors.
3. Fix each; re-grep until zero.
4. Run section-7.
5. One commit; `Test-Change:` trailer per changed `.test.ts` file.

Advisory size: 16 files, ~16 errors, under 70 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u9a-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; owned-error count must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u9a-tests -- bun test --isolate` + each owned file path — must exit 0.

## 8. Done-when, evidence and report

Zero owned errors; tests green; check lines cited; one commit with `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
