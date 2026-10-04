# Brief 2 — U4: audit + status-report test suites

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-satellite-u4`
Leaf folder (write artifacts here, absolute): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-satellite`
Run `bun install` in the worktree before any test run.

## 1. Goal

Judge every tracked test file and the owned `framework:verify:core` steps under `.claude/skills/test-audit-satellite-network/test/**` and `.claude/skills/cast-satellite-status-report/test/**` (plan D1–D5, D9). Both runners already aggregate failures — your judgment rows must verify that claim with evidence, not assume it.

## 2. Acceptance criteria

1. Verdict row for every test/harness file in scope in `implementation/verdicts-u4.md`.
2. Verdict rows for `test:audit-satellite-network` and `test:cast-satellite-status-report` as `verify:core` steps.
3. Each `asserters/byte-identical.ts` usage either names the contract/consumer that requires byte equality, becomes a meaning assertion, or goes advisory with a named consumer — per row.
4. `bun run test:audit-satellite-network` and `bun run test:cast-satellite-status-report` still exit 0 after any changes (the audit runner is the leaf's slow run, ~4–6 min — run it once, reuse the output).
5. Any check removed, replaced or made advisory records in its row which added/kept test fails on a seeded break of the guarded behavior and passes without it.

## 3. Read-first

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (3608 lines; aggregation tail ~line 3600)
- `.claude/skills/test-audit-satellite-network/test/asserters/byte-identical.ts`, `test/chrome-repeat.test.ts`, `test/verify-rendered-review.test.ts`
- `.claude/skills/test-audit-satellite-network/test/fixtures/peer-skill-mocks/` (mocks)
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` + `test/asserters/*`
- `.claude/skills/AREA.md`; akrogon `skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Scope (owns): `.claude/skills/test-audit-satellite-network/test/**`, `.claude/skills/cast-satellite-status-report/test/**`, plus the two `verify:core` steps above. Skill `scripts/*.ts` files are production code — not verdict rows (they are covered by `skills:typecheck` in the shared leaf).

Verdict rules (from design): keep = a broken real guarantee would be caught; repair brittle wiring at cheapest level. merge/replace = name surviving/replacement proof, landing and passing before the old check is removed. advisory = name who uses the signal. delete = protects no guarantee. open = missing evidence, keeps running unchanged. Slow/old/red/snapshot never reasons. Expected answers never derive from code under test. Exact-output blocks only for a named contract/consumer (frozen renderer byte equality and audit-payload hashing are real contracts — name them per row rather than blanket-keeping).

Fragment: append one row per file/step to `<leaf>/implementation/verdicts-u4.md`:
`| check | verdict | evidence | surviving-or-replacement proof | advisory consumer | seeded break |`
Any `keep` on an unwired file names the `test:<name>` script U7 should add — do not edit `package.json`.

Shared test resource (read-only): `test/fixtures/` inputs and `workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/` stubs.

## 5. Do-not, reasons and exceptions

- Do not edit `package.json` — U7 owns it. Exception: none.
- Do not touch `dev-render-satellite/**` or workspace test files — other units own them.
- Do not convert a byte-identical asserter to a meaning assertion where a frozen-artifact contract exists; that re-records the contract silently. The exception is naming the changed requirement in the row.
- Any scope/interface conflict: return a mismatch with evidence to A; the exception is a revised brief.

## 6. Ordered steps

1. Run `bun run test:audit-satellite-network` and `bun run test:cast-satellite-status-report` once each; keep logs (`> $TMPDIR/audit-sat.log 2>&1`); record which check names ran.
2. Inventory the two `test/` trees; classify each check inside `run-fixtures.ts` (the file is one runner containing ~100 named cases — judge at the case-group level per guarantee, splitting the table by section where verdicts differ).
3. For each `asserters/byte-identical` call site, name its consumer or downgrade per rules.
4. For every removed/replaced/advisory verdict, record the surviving test + the seeded break it catches.
5. Re-run the two scripts green; write fragment; fill report lines.

Size: ~5 harness files, ~100 cases; under ~90 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
then: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Fragment complete; both scripts green; return commit ID (or `none` if verdict-only) and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
