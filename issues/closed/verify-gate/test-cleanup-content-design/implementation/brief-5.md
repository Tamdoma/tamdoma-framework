# Brief W2-U5: design cluster

## 1. Goal

Judge every tracked test file in `.claude/skills/design-create-components/**`, `design-create-compositions/**`, `design-create-design-system/**`, `design-shape-extraction-batch/**`, `design-variant-batch/**`, `design-compose-batch/**` under D4–D7. Owned scripts: `test:local-business-coverage`, `test:markdown-field-coverage`, `test:canonical-section-coherence`, `test:composition-rules`, `test:token-contrast`, `test:satellite-tokens`. Unwired files to judge: `verify-ecommerce-coverage.ts`, `verify-satellite-tokens.mjs` (both in these folders), plus any other `verify-*`/`test/` files found.

## 2. Numbered acceptance criteria

1. Verdict table `.../implementation/verdicts-design.md` (absolute leaf path `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-content-design/implementation/`), D4 schema, per assertion/scenario.
2. I4 seeded-break record per non-keep/open row; replacement lands green before removal (D5).
3. Any owned runner that stops at first failure converted to I2 + two-failures-named test (D7). `verify-local-business-coverage.ts` and `verify-stem-sampling.ts` have many `throw`s — check whether they iterate all cases.
4. `bun run test:local-business-coverage && bun run test:markdown-field-coverage && bun run test:canonical-section-coherence && bun run test:composition-rules && bun run test:token-contrast && bun run test:satellite-tokens` all exit 0.
5. Exact-output checks blocking only with named contract/consumer (D6). `generate-satellite-tokens.ts` has exact token outputs — judge by the named contract (frozen taxonomy/byte-identical guard) or convert to meaning.

## 3. Read-first list

- `design-create-components/scripts/verify-*.ts` (4 files) + fixtures.
- `design-create-compositions/scripts/verify-*-fixtures.js` (2 files, node).
- `design-create-design-system/scripts/verify-token-contrast.ts`, `generate-satellite-tokens.ts` (`--self-test`), `verify-satellite-tokens.mjs`.
- `design-shape-extraction-batch`, `design-variant-batch`, `design-compose-batch` — expect zero test files; record one `no-test-files` line each (D10) after `git ls-files` confirms.
- `package.json` lines for the six owned scripts.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns the six folders + six script lines. Scratch `.temp/test-cleanup-design/`.
- I3 proposals → `.../implementation/pkg-proposals-design.md`.
- Wave 2, no prerequisites.

## 5. Do-not, reasons and exceptions

- Do not touch `design-bootstrap-image-slots` (site-build leaf) or any `*satellite*` skill folder other than design-create-design-system's own files — folder rule governs ownership, not token names.
- No edits to chain lines or other folders/scripts.
- Missing evidence → `open`. No slow/old/red/snapshot reasons. Expected answers never from code under test.
- Scope/interface conflict → mismatch return; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` if needed. Baseline: run the six owned scripts + `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` if runnable + `node .claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs`; paste into verdict file.
2. Inventory; verdict table.
3. Runner fail-fast check; convert + two-failures test where needed (AC3).
4. Apply verdicts with seeded-break proofs (AC2).
5. Re-run six scripts until green (AC4); edit your six lines only if commands changed.
6. Commit owned paths + your script lines. Return commit ID.

Advisory size: ~25 runnable files + fixtures. Under ~40 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Plus AC4 runs.

## 8. Done-when, evidence and report

All ACs met; commit ID returned; verdict + proposals files written; pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
