# Brief W3-U7: admin-factory-update + zero-test folder census

## 1. Goal

Judge every tracked test file in `.claude/skills/admin-factory-update/**` under D4–D7, and record the zero-test census (D10) for every other owned folder in this leaf: all `admin-*` except `admin-emdash-fleet`/`admin-satellite-*`, all `meta-*`, `_template`, `_principles`, `_fixtures`, `arch-*` except `arch-discover-providers`/`arch-define-entity`/the two in U3, `write-*` except `write-network-link-plan`/`write-satellite-content`. Owned scripts: `test:factory-update`, `test:schema-version-bumps`.

## 2. Numbered acceptance criteria

1. Verdict table `.../implementation/verdicts-admin.md` (absolute leaf path `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-content-design/implementation/`), D4 schema: one row per assertion/scenario in admin-factory-update test files (`test/run-fixtures.ts`, `test/replay-consumer.ts`, `test/run-with-genesis.ts`, `scripts/schema-producer-gate.ts` self-check behavior, plus any others `git ls-files` finds), and one `no-test-files` row per other owned folder after `git ls-files '<folder>' | grep -iE 'test|verify|fixture'` shows nothing.
2. I4 seeded-break record per non-keep/open row; replacement lands green before removal (D5).
3. If `admin-factory-update/test/run-fixtures.ts` stops at first failure, convert to I2 + two-failures-named test (D7).
4. `bun run test:factory-update && bun run test:schema-version-bumps` exit 0.
5. Exact-output checks blocking only with named contract/consumer (D6).

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/run-fixtures.ts`, `test/replay-consumer.ts`, `test/run-with-genesis.ts`, `test/fixtures/`, `scripts/schema-producer-gate.ts`.
- `package.json` lines `test:factory-update`, `test:schema-version-bumps`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns `.claude/skills/admin-factory-update/**` + your two script lines. The zero-test census writes rows only — do not edit other folders' files.
- Scratch `.temp/test-cleanup-admin/`.
- I3 proposals → `.../implementation/pkg-proposals-admin.md`.
- Wave 3, no prerequisites.

## 5. Do-not, reasons and exceptions

- `test:satellite-network-decommission`, `test:satellite-shutdown-proof` and all `admin-satellite-*` folders belong to the satellite leaf — do not touch.
- `admin-emdash-fleet` belongs to the emdash leaf — do not touch.
- No edits outside admin-factory-update + your two lines; census rows are read-only.
- Missing evidence → `open`. No slow/old/red/snapshot reasons. Expected answers never from code under test.
- Scope/interface conflict → mismatch return; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` if needed. Baseline: `bun run test:factory-update && bun run test:schema-version-bumps`; paste into verdict file.
2. Census: run the grep per owned folder (list in §1); write `no-test-files` rows.
3. Inventory admin-factory-update assertions; verdict rows.
4. Runner fail-fast check; convert + two-failures test where needed (AC3).
5. Apply verdicts with seeded-break proofs (AC2); re-run owned scripts green (AC4).
6. Commit admin-factory-update + your script lines. Return commit ID.

Advisory size: ~10 runner/assertion files + census. Under ~30 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Plus AC4 runs.

## 8. Done-when, evidence and report

All ACs met; commit ID returned; verdict + proposals files written; pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
