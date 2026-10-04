# Brief 1 — U1: satellite-network workspace test suite + fixture runner

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-satellite-u1`
Leaf folder (write artifacts here, absolute): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-satellite`
Run `bun install` in the worktree before any test run.

## 1. Goal

Judge every tracked test file and every owned `framework:verify:core` step under `.claude/workspaces/seo/satellite-network/**` (plan decisions D1–D5, D9). Convert `test/run-fixture-network.ts` from stop-at-first-failure to report-every-failure, with a test proving two failing cases are both named and the run exits non-zero (criterion 3).

## 2. Acceptance criteria

1. Every file in scope has a verdict row in `implementation/verdicts-u1.md` (fragment, see below).
2. `run-fixture-network.ts` collects every failing case (steps and the `phases.ts` `runPhase` loop) into `ctx.report`-equivalent rows, prints each, exits non-zero naming all failures; the `--child`/`--to-gate` modes keep their meaning.
3. A new test file under `test/` drives the aggregation seam with two injected failing cases and asserts both are named plus a non-zero result.
4. `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` still passes after the change.
5. `bun run test:satellite-vocabulary-enums`, `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency` still exit 0.
6. `v2-parallel.test.ts` (red at base: 1 failing test) carries an explicit verdict with evidence — repair, replace or delete; it is not silently left red.

## 3. Read-first

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (esp. `executeSteps`, `buildSteps`, the child runner tail, `--to-gate`)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/phases.ts`, `phase-lib.ts`, `negative-suite.ts`
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` — copy its collect-all `{name,status,detail}` pattern
- `.claude/workspaces/seo/satellite-network/README.md`, `runbook.md`
- `.claude/skills/AREA.md`; the skill's own `ponytail.md` (akrogon repo `skills/implement-issue/ponytail.md`)

## 4. Change list and needed interfaces

Scope (owns, no other unit touches): `.claude/workspaces/seo/satellite-network/test/**` (all `*.test.ts`, `run-fixture-network.ts`, `fixture-network/**`, `fixtures/**`, `tools/record-model-artifacts.ts`), `.claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts`, plus the `verify:core` steps `test:satellite-fixture-network`, `test:satellite-vocabulary-enums`, `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency`.

Verdict rules (from design): keep = a broken real guarantee (required behavior, data, security) would be caught; repair brittle wiring at the cheapest level. merge/replace = name the surviving or replacement proof, which must land and pass before the old check is removed. advisory = name who uses the signal. delete = protects no guarantee. open = missing evidence, keeps running unchanged. Slow/old/red/snapshot are never reasons. Fixture inputs may derive from source of truth; expected answers never from code under test. Exact-output checks block only for a named contract/consumer.

Fragment format — append to `<leaf>/implementation/verdicts-u1.md`, one row per file/step:
`| check | verdict | evidence | surviving-or-replacement proof | advisory consumer | seeded break |`
For `keep` verdicts on files with no `package.json` wiring (every `*.test.ts` here except the three ledger files), the last cell states the `test:<name>` script the file needs — U7 wires it; do not edit `package.json`.

Needed interface for the runner test: `executeSteps`/`buildSteps` are already exported; make the executor map injectable or export a small `runCases(cases)` collector so a test can inject two failing cases. Add an `import.meta.main` guard if the file lacks one so the test can import without executing the run.

Shared test resource (read-only): `test/fixture-network/` inputs and `hooks/tests/harness/satellite-config-fixture` — mutate only files you own inside `test/`.

## 5. Do-not, reasons and exceptions

- Do not edit `package.json` — U7 owns it; you return script names in the fragment. Exception: none.
- Do not edit `test-satellite-network-blueprint` or `test-satellite-network-paths` — sibling leaves own them (plan D1).
- Do not weaken or delete a check without its verdict row recording the evidence and, for delete, why no guarantee is protected.
- Do not change step semantics beyond failure aggregation in `run-fixture-network.ts` (report ordering, `--to-gate`, determinism compare all stay).
- Any scope/interface conflict: return a mismatch with evidence to A instead of widening; the exception is a revised brief.

## 6. Ordered steps

1. Inventory scope files; run each unwired `*.test.ts` solo (`bun test ./<path>` — `./` prefix required) recording pass/fail baseline into scratch rows.
2. Refactor `run-fixture-network.ts`: `executeSteps` records every step result and reports all failures (keep per-step `duration_ms`, `kind`, `run.mode`); the child writes `report.json` containing all rows then exits 1 naming all failed steps; the parent's two-run loop and `compareRuns` unchanged; wrap the trailing `runPhase` loop in the same collection so every phase failure is named before exit.
3. Write the aggregation test: inject two failing cases via the seam, assert both names appear and the result is non-zero. Run it: `bun test ./.claude/workspaces/seo/satellite-network/test/<new file>` (red first if written before the change).
4. Judge each remaining file row by row; for `v2-parallel.test.ts` reproduce the failing test, find the guarantee it protects, record verdict.
5. Re-run the green set + criterion-named scripts; write fragment; fill report lines.

Size: ~15 files + one 956-line runner; under ~80 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
then the resolved test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Fragment complete; runner change + test committed; all green runs pasted; return commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
