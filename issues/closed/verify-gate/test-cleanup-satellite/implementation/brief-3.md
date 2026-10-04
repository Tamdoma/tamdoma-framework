# Brief 3 — U6: decommission + discard suites

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-satellite-u6`
Leaf folder (write artifacts here, absolute): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-satellite`
Run `bun install` in the worktree before any test run.

## 1. Goal

Judge every tracked test file and owned `verify:core` step under `.claude/skills/admin-satellite-network-decommission/test/**` and `.claude/skills/admin-satellite-discard/test/**` (plan D1–D5). Convert `admin-satellite-network-decommission/test/shutdown-proof.ts` from stop-at-first-failure to report-every-failure with a proving test (criterion 3). Judge whether `test:satellite-network-decommission` (an existing `package.json` script not in `verify:core`) belongs in the chain — report the verdict to U7, do not wire it yourself.

## 2. Acceptance criteria

1. Verdict row per file/step in `implementation/verdicts-u6.md`.
2. `shutdown-proof.ts` runs all `steps`, prints PASS/FAIL per step, and exits non-zero naming every failing step (two failing cases → both named).
3. A test drives the aggregation seam with two injected failing cases, asserting both names and non-zero result.
4. `bun run test:satellite-shutdown-proof` and `bun run test:satellite-update-discard` exit 0 after changes; `bun run test:satellite-network-decommission` exits 0 (baseline green, ~2 s).
5. Removed/replaced/advisory rows record the surviving test + seeded break.

## 3. Read-first

- `.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts` (sequential `steps` loop at ~line 389)
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` — the collect-all pattern to copy (`results.push`, print all, throw listing failures)
- `.claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts`, `test/fixtures/**`
- `.claude/skills/admin-satellite-discard/test/*.test.ts`, `fixture.ts`
- akrogon `skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Scope (owns): the two `test/` trees above, plus `verify:core` steps `test:satellite-shutdown-proof`, `test:satellite-update-discard`, and the verdict for script `test:satellite-network-decommission` + `test:satellite-update-discard` chain membership.

Verdict rules: keep = a broken real guarantee caught; repair brittle wiring cheapest. merge/replace = name surviving/replacement proof landing and passing before removal. advisory = name the consumer. delete = no guarantee protected. open = missing evidence, runs unchanged. Slow/old/red/snapshot never reasons. Expected answers never from code under test. Exact-output blocks only for a named contract/consumer.

Fragment: `<leaf>/implementation/verdicts-u6.md`, rows `| check | verdict | evidence | surviving-or-replacement proof | advisory consumer | seeded break |`. Unwired `keep` verdicts name the script U7 adds; do not edit `package.json`.

Aggregation seam: refactor `shutdown-proof.ts` so the `steps` list plus a `runSteps` (or exported collector) is importable — add an `import.meta.main` guard so importing does not execute the run. The test calls the seam with two failing cases.

Shared test resource: `test/fixtures/shutdown-proof/*` and `teardown-fixture/` are yours; `run-fixtures.ts` pattern is read-only reference.

## 5. Do-not, reasons and exceptions

- Do not edit `package.json` — U7 owns it. Exception: none.
- Do not change teardown production scripts (`scripts/**`) — out of scope; the runner fix only.
- Do not drop negative cases (tampered-dist, unknown-mode, plan-version, missing-slug) — they are the criterion-2-style proofs for teardown guards.
- Conflicts: return a mismatch with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Baseline: `bun run test:satellite-shutdown-proof`, `bun run test:satellite-network-decommission`, `bun run test:satellite-update-discard`, `bun test ./.claude/skills/admin-satellite-discard/test/`.
2. Refactor `shutdown-proof.ts`: collect `{name, status, error}` per step, print all, exit non-zero listing every failure; add `import.meta.main` guard.
3. New `.test.ts` asserting the seam names two injected failures + non-zero. Run red→green.
4. Judge `link-resolution.test.ts`, discard suite files, both run-fixtures/fixtures, and the `test:satellite-network-decommission` chain-membership question.
5. Re-run greens; write fragment; fill report lines.

Size: ~11 files; under ~50 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
then: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Fragment complete; runner change + test committed; return commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
