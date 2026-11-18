# Sub-brief U4 — repair shard A: two heavy files

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` program in the two owned files (169 of the 668 base errors). Plan decision D4 rule: fix at the type or the data, never a new cast or suppression.

## 2. Acceptance criteria

1. `npx tsc --noEmit -p tsconfig.hooks.json` reports **zero errors** whose path is one of the owned files below.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error` in the diff.
3. Owned `.test.ts` files still pass under `bun test --isolate`.

Owned files (base error count):
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` (94)
- `.claude/hooks/tests/effort-failures.test.ts` (75)

## 3. Read-first list

Both owned files, their imported modules (open each import that errors), `tsconfig.hooks.json`, `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`. The base error census log: run `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"` for per-line errors (measured pre-`allowJs`; your run may differ slightly).

## 4. Change list and needed interfaces

Owned paths: the two files above. Prerequisite: U1 (new tsconfig must be in the worktree). No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not edit any other file, including files your owned files import; an error whose cause sits in an imported module is a mismatch to A unless the module is one of your owned paths.
- Fix at the type or the data: a missing property goes in the literal or is read through the real parsed type; `unknown` typed at the boundary input is allowed where a test deliberately passes invalid data — a cast is not.
- Do not change test expectations; a test that was testing wrong behavior is a mismatch.
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit before returning.
- Do not run `akrogon verify`/`akrogon phase`/framework:verify scripts.
- Restated: two files, strict-clean, no new casts; anything else is a mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Run `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep "^\.claude/hooks/tests/fixtures/unit-outcome\|^\.claude/hooks/tests/effort-failures"` for the live error list.
3. Fix errors file by file; re-run the grep until empty.
4. Run section-7 commands.
5. Commit once with a `Test-Change: .claude/hooks/tests/effort-failures.test.ts <what type/data fixes were needed> trailer` (the fixture file is not a `.test.ts`; if `src/test-files.ts` path rule matches it, add its own trailer).

Advisory size: 2 files, ~169 errors, under 60 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u4-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — the whole program may still exit non-zero (other units own other errors); cite the check line and paste into the report the output of `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep -c -E "^\\.claude/hooks/tests/(fixtures/unit-outcome/rendered-review/build-review-cases|effort-failures\\.test)\\.ts"`, which must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u4-tests -- bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts` — must exit 0.

## 8. Done-when, evidence and report

Zero owned errors, tests green, check lines cited, one commit with the `Test-Change:` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
