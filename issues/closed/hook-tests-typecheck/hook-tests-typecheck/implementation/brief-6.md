# Sub-brief U6 — repair shard C: gates and ledger tests

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned files (103 base errors). Plan decision D4: fix at the type or the data, never a new cast or suppression.

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. Owned `.test.ts` files still pass under `bun test --isolate`.

Owned files (base errors):
- `.claude/hooks/tests/manual-phase-close.test.ts` (17)
- `.claude/hooks/tests/resolve-gate.test.ts` (14 — includes `result` used before `await` at ~314–352 and `P1Result` fixture missing `state` at ~265; fix the call (await) and the data (add `state`))
- `.claude/hooks/tests/phase-advance-decisions.test.ts` (13)
- `.claude/hooks/tests/composition-spine.test.ts` (13)
- `.claude/hooks/tests/batch-library-map.test.ts` (13 — includes `.text` on `BuildResult` at ~103–104: Bun's `BuildArtifact` has `.text()`; fix per real API)
- `.claude/hooks/tests/parallel-execution-rule.test.ts` (12)
- `.claude/hooks/tests/phase-aware-residue.test.ts` (11)
- `.claude/hooks/tests/handoff-resolver.test.ts` (11 — includes stale keys Bun ignored; remove or correct at the data)

## 3. Read-first list

Owned files and each import that errors. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"`. `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the eight files. Prerequisite: U1. No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not edit other files; a cause in an imported module is a mismatch.
- Do not change expectations; wrong expectations are mismatches.
- Where a test deliberately feeds invalid data at a boundary, type the value at the boundary input (`unknown` or the real parsed type) — never cast.
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit.
- No `akrogon verify`/`akrogon phase`/framework:verify.
- Restated: eight files, strict-clean, no casts; else mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep` owned paths.
3. Fix file by file; re-grep until zero.
4. Run section-7.
5. One commit; `Test-Change:` trailer per changed `.test.ts` file, naming fixes and that no expectation changed.

Advisory size: 8 files, ~103 errors, under 50 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u6-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; owned-error count must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u6-tests -- bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/batch-library-map.test.ts ./.claude/hooks/tests/parallel-execution-rule.test.ts ./.claude/hooks/tests/phase-aware-residue.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts` — must exit 0.

## 8. Done-when, evidence and report

Zero owned errors; tests green; check lines cited; one commit with `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
