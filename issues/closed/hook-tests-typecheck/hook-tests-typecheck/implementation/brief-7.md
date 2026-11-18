# Sub-brief U7 — repair shard D: spine and gate tests

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned files (99 base errors). Plan decision D4: fix at the type or the data, never a new cast or suppression.

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. Owned `.test.ts` files still pass under `bun test --isolate`.

Owned files (base errors):
- `.claude/hooks/tests/media-intake-spine.test.ts` (11)
- `.claude/hooks/tests/context7-connector.test.ts` (11)
- `.claude/hooks/tests/validation-profile.test.ts` (10)
- `.claude/hooks/tests/client-voice-spine.test.ts` (10)
- `.claude/hooks/tests/selection-fields.test.ts` (9)
- `.claude/hooks/tests/registry-path-normalization.test.ts` (9)
- `.claude/hooks/tests/hook-state.test.ts` (9)
- `.claude/hooks/tests/site-media-publisher.test.ts` (8)
- `.claude/hooks/tests/satellite-trial-ledger.test.ts` (8)
- `.claude/hooks/tests/browser-path-policy.test.ts` (8)
- `.claude/hooks/tests/slot-dispatch.test.ts` (7)

## 3. Read-first list

Owned files and each import that errors. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"`. `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the eleven files. Prerequisite: U1. No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not edit other files; a cause in an imported module is a mismatch.
- Do not change expectations; wrong expectations are mismatches.
- Invalid-data-at-boundary literals type at the boundary input (`unknown`/real parsed type), never cast.
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit.
- No `akrogon verify`/`akrogon phase`/framework:verify.
- Restated: eleven files, strict-clean, no casts; else mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep` owned paths.
3. Fix file by file; re-grep until zero.
4. Run section-7.
5. One commit; `Test-Change:` trailer per changed `.test.ts` file.

Advisory size: 11 files, ~99 errors, under 60 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u7-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; owned-error count must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u7-tests -- bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/context7-connector.test.ts ./.claude/hooks/tests/validation-profile.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/selection-fields.test.ts ./.claude/hooks/tests/registry-path-normalization.test.ts ./.claude/hooks/tests/hook-state.test.ts ./.claude/hooks/tests/site-media-publisher.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts` — must exit 0.

## 8. Done-when, evidence and report

Zero owned errors; tests green; check lines cited; one commit with `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
