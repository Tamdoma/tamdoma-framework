# Brief 6 — U5: render suite + thin-skill rows

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-satellite-u5`
Leaf folder (write artifacts here, absolute): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-satellite`
Run `bun install` in the worktree before any test run.

## 1. Goal

Judge every tracked test file and owned `verify:core` step under `.claude/skills/dev-render-satellite/test/**` plus the `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations` steps (plan D1–D5, D9). Convert `test/record-expectations.ts` from stop-at-first-failure (its `verifyVersion` loop throws) to report-every-failure with a proving test (criterion 3). Record one-line "no test surface" verdicts for the SKILL.md-only folders: `test-rendered-satellite-batch`, `write-satellite-batch`, and the `admin-satellite-*` folders that ship no tests (approve, decommission, decommission-abort, decommission-stage2, help, mark-handoff, publish-cadence, reject, republish, resume, status).

## 2. Acceptance criteria

1. Verdict row per file/step in `implementation/verdicts-u5.md`.
2. `record-expectations.ts` verifies every frozen renderer version and reports all failures (names every failing version/scenario) with non-zero exit; `--scenario` modes keep working.
3. A test drives the aggregation seam with two injected failing versions/cases, asserting both names + non-zero.
4. `bun run test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations` exit 0 after changes.
5. Byte-exact expectation checks either name the frozen-renderer contract (the real consumer: byte-identical rebuilds across Bun versions) or convert per the verdict rules — no blanket keep.
6. Removed/replaced/advisory rows record surviving test + seeded break.

## 3. Read-first

- `.claude/skills/dev-render-satellite/test/record-expectations.ts` (`main()`, `verifyVersion`, `--scenario` handling)
- `.claude/skills/dev-render-satellite/test/` — 20 files: `*.test.ts`, `*-e2e-run.ts` (child runners spawned by the e2e tests), `fixture-ctx.ts`, `render-fixture-run.ts`, `photo-fixtures.ts`
- `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts` (verdict only — production script, already aggregates findings)
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` — collect-all pattern to copy
- akrogon `skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Scope (owns): `.claude/skills/dev-render-satellite/test/**`, `dev-render-satellite/scripts/check-colour-allowlist.ts` (verdict row only unless the verdict requires a test-side change), the three `verify:core` steps, plus one-line rows for the thin folders named above.

Verdict rules: keep = broken real guarantee caught; repair brittle wiring cheapest. merge/replace = surviving/replacement proof named + landing first. advisory = named consumer. delete = no guarantee. open = missing evidence, runs unchanged. Slow/old/red/snapshot never reasons. Expected answers never from code under test.

Fragment: `<leaf>/implementation/verdicts-u5.md`, rows `| check | verdict | evidence | surviving-or-replacement proof | advisory consumer | seeded break |`. Unwired `keep` rows name the `test:<name>` script U7 adds (note: `test:render-satellite` already runs the whole `test/` dir — files inside it are covered; judge whether each earns its place in that dir).

Aggregation seam: make `verifyVersion`/the version loop collect `{name,status,error}` rows (add `import.meta.main` guard if needed so the test can import). The test supplies two failing versions and asserts both are named.

## 5. Do-not, reasons and exceptions

- Do not edit `package.json` — U7 owns it. Exception: none.
- Do not edit frozen `renderers/<version>/` bundles — they are byte-contract fixtures; expectation updates go through the named-requirement row.
- Do not change production render scripts (`scripts/**`, `templates/**`) — verdict only.
- Conflicts: return a mismatch with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Baseline: `bun run test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations` (records times).
2. Refactor `record-expectations.ts` to collect all per-version results; print all; non-zero on any failure; keep `--scenario` exits.
3. New `.test.ts` for the aggregation seam (two injected failures); run red→green.
4. Judge each `test/` file incl. `*-e2e-run.ts` helpers; judge the three verify steps; one-line rows for thin folders.
5. Re-run greens; write fragment + report lines.

Size: ~22 files + one 661-line runner; under ~70 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
then: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Fragment complete; runner change + test committed; return commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
