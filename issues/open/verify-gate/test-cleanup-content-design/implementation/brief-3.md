# Brief W1-U3: arch-create-analytics-config + arch-create-wireframe + cast-draft-changelog

## 1. Goal

Judge every tracked test file in `.claude/skills/arch-create-analytics-config/**`, `.claude/skills/arch-create-wireframe/**` and `.claude/skills/cast-draft-changelog/**` under plan decisions D4–D7. Owned scripts: `test:gtm-import-gate`, `test:analytics-apply-gate`, `test:consent-jurisdiction`, `test:section-traceability`, `test:cast-draft-changelog`. Also owned but unwired (judge, propose wiring or verdict): `verify-offer-tracking.ts` and any other `verify-*`/`run-fixtures`/`test/` files in the three folders.

## 2. Numbered acceptance criteria

1. Verdict table `.../implementation/verdicts-arch.md` (absolute leaf path `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-content-design/implementation/`), D4 schema, one row per assertion/scenario.
2. I4 seeded-break record for every non-keep/open row; replacement proof lands green before removal (D5).
3. Each owned runner that stops at first failure is converted to I2 and gets a two-failures-named, non-zero-exit test (D7, criterion 3). `arch-create-analytics-config/test/run-fixtures.ts` currently shows one throw with no collect loop — check it; `cast-draft-changelog` and `verify-section-traceability-fixtures.ts` already loop.
4. `bun run test:gtm-import-gate && bun run test:analytics-apply-gate && bun run test:consent-jurisdiction && bun run test:section-traceability && bun run test:cast-draft-changelog` all exit 0.
5. Exact-output checks stay blocking only with a named contract/consumer (D6).

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts`, `test/fixtures/`, `scripts/verify-*.ts`.
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` + `-fixtures.ts`, any `test/`.
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts` (the collect-all exemplar).
- `package.json` lines for the five named scripts.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns the three skill folders plus your five `test:*` script lines only. Scratch `.temp/test-cleanup-arch/`.
- I3 proposals to `.../implementation/pkg-proposals-arch.md` for chain edits/renames/new scripts (e.g. wiring `verify-offer-tracking.ts` if kept).
- Wave 1, no prerequisites.

## 5. Do-not, reasons and exceptions

- No edits to chain lines, other folders, or other `test:*` lines — shared/wiring/other units own them.
- Missing evidence → `open`, keeps running. No slow/old/red/snapshot reasons.
- Expected answers never from code under test.
- `test:analytics-id-gate` belongs to dev-build-astro (site-build leaf) — do not touch it even though it is an "analytics" name.
- Scope/interface conflict → mismatch return; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` if needed. Baseline: run all five owned scripts; paste output into verdict file.
2. Inventory assertions; verdict table.
3. Runner fail-fast check; convert where needed with the two-failures test red first (AC3).
4. Apply verdicts with seeded-break proofs (AC2).
5. Re-run five scripts until green (AC4); update your script lines only if commands changed.
6. Commit owned paths + your script lines. Return commit ID.

Advisory size: analytics fixtures are bulky (~290 files, mostly fixtures); assertion surface is a handful of runners. Under ~45 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Plus the five owned-script runs as AC4 proof.

## 8. Done-when, evidence and report

All ACs met; commit ID returned; verdict + proposals files written; pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
