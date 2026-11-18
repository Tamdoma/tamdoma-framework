# Sub-brief U9c — repair shard I: singles, last third

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned files (1 base error each). Plan decision D4: fix at the type or the data, never a new cast or suppression.

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. Owned files still pass under `bun test --isolate`.

Owned files (1 error each):
- `.claude/hooks/tests/section-field-roles.test.ts`
- `.claude/hooks/tests/selection-import.test.ts`
- `.claude/hooks/tests/session-lease-held.test.ts`
- `.claude/hooks/tests/shared-promotion.test.ts`
- `.claude/hooks/tests/skill-registry.test.ts`
- `.claude/hooks/tests/step-commit-disposition.test.ts`
- `.claude/hooks/tests/subagent-stop-handler.test.ts`
- `.claude/hooks/tests/test-satellite-network-paths.ts` (sites literal excess keys — resolved by another unit's `satellite-ledger.ts` type widening; if zero remains, change nothing)
- `.claude/hooks/tests/unit-dispatch-signal-close.test.ts`
- `.claude/hooks/tests/unit-dispatch-signal.test.ts`
- `.claude/hooks/tests/unit-outcome-consumers.test.ts`
- `.claude/hooks/tests/unit-path-authority.test.ts`
- `.claude/hooks/tests/verification-gates.test.ts` (TS2352 at ~713: `as ParsedHandoff` on a literal missing fields. Do NOT widen to `as unknown as` — that string is banned. Fix the literal so the existing cast compiles: add the missing `ParsedHandoff` fields the test actually needs, or build the object through `JSON.parse` of the real shape.)
- `.claude/hooks/tests/video-intake-recordings.test.ts`
- `.claude/hooks/tests/website-writer-context.test.ts`
- `.claude/hooks/tests/website-writer-voice.test.ts`
- `.claude/hooks/tests/write-lane-reachability.test.ts`

## 3. Read-first list

Owned files and each import that errors. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"`. `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the 17 files. Prerequisite: U1 (and U3's `satellite-ledger.ts` change removes test-satellite-network-paths' error — if it hasn't landed, leave that file alone and report the remaining error). No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not edit other files; a cause in an imported module is a mismatch.
- Do not change expectations; wrong expectations are mismatches.
- `verification-gates.test.ts`: adding `as unknown as` is a criterion-6 violation — fix the data or parse, never the cast.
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

Advisory size: 17 files, ~17 errors, under 70 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u9c-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; owned-error count must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u9c-tests -- bun test --isolate` + each owned `.test.ts` path + `./.claude/hooks/tests/test-satellite-network-paths.ts` — must exit 0 (run test-satellite-network-paths only if you changed it).

## 8. Done-when, evidence and report

Zero owned errors; tests green; check lines cited; one commit with `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
