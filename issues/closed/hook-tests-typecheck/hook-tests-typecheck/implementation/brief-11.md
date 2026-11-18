# Sub-brief U9b — repair shard H: singles, second third

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned files (1 base error each). Plan decision D4: fix at the type or the data, never a new cast or suppression.

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. Owned files still pass under `bun test --isolate`.

Owned files (1 error each):
- `.claude/hooks/tests/heading-only-extraction.test.ts`
- `.claude/hooks/tests/held-files.test.ts`
- `.claude/hooks/tests/local-area-facts.test.ts`
- `.claude/hooks/tests/lost-receipt-replay.test.ts`
- `.claude/hooks/tests/motion-probe-reasons.test.ts`
- `.claude/hooks/tests/override-validator.test.ts`
- `.claude/hooks/tests/pack-registry.test.ts`
- `.claude/hooks/tests/port-contract.test.ts`
- `.claude/hooks/tests/posttool-skill.test.ts`
- `.claude/hooks/tests/pruned-child-replay.test.ts`
- `.claude/hooks/tests/receipt-bind-retention.test.ts`
- `.claude/hooks/tests/recipe-validator.test.ts`
- `.claude/hooks/tests/rule-pipeline-order.test.ts`
- `.claude/hooks/tests/satellite-config-gate.test.ts` (TS2322 at ~81: `const site = {...}` literal infers `domain.mode: string`, rejected by `SiteDomainConfig`'s union. Fix by annotating the binding: `const site: SatelliteNetworkConfig['sites'][number] = {...}` — a type annotation, never an `as` cast. If another unit's type widening already left zero errors in the file, change nothing)
- `.claude/hooks/tests/satellite-trial-cases.test.ts`
- `.claude/hooks/tests/schema-spine.test.ts`
- `.claude/hooks/tests/scratch-writer-isolation.test.ts`

## 3. Read-first list

Owned files and each import that errors. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"`. `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the 17 files. Prerequisite: U1 (and U3's `satellite-ledger.ts` change removes satellite-config-gate's error — if it hasn't landed, leave that file alone and report the remaining error). No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not edit other files; a cause in an imported module is a mismatch.
- Do not change expectations; wrong expectations are mismatches.
- Do not "fix" satellite-config-gate's sites literal — the type fix owns it; if your worktree's `satellite-ledger.ts` already accepts schema-complete sites, expect zero errors there.
- Invalid-data-at-boundary literals type at the boundary input, never cast.
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit.
- No `akrogon verify`/`akrogon phase`/framework:verify.
- Restated: owned files only, strict-clean, no casts; else mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep` owned paths for live errors.
3. Fix each; re-grep until zero.
4. Run section-7.
5. One commit; `Test-Change:` trailer per changed `.test.ts` file (skip a trailer for a file that needed no edit).

Advisory size: 17 files, ~17 errors, under 70 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u9b-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; owned-error count must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u9b-tests -- bun test --isolate` + each owned file path — must exit 0.

## 8. Done-when, evidence and report

Zero owned errors; tests green; check lines cited; one commit with `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
