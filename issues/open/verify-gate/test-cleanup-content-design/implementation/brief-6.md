# Brief W2-U6: audit cluster

## 1. Goal

Judge every tracked test file in `.claude/skills/test-audit-design-impeccable/**`, `test-audit-journey-strategy/**`, `test-audit-backlink-portfolio/**`, `test-audit-deliverable/**`, `test-audit-technical-seo/**`, `test-check-batch/**`, `test-meta-tag-batch/**`, `test-schema-batch/**` under D4–D7. Owned scripts: `test:audit-design-impeccable`, `test:variant-review`, `test:ahrefs-env-runner`. Judged-but-shared script line — never edit: `test:ahrefs-client` (names `_shared` + journey-strategy paths).

## 2. Numbered acceptance criteria

1. Verdict table `.../implementation/verdicts-audit.md` (absolute leaf path `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-content-design/implementation/`), D4 schema, per assertion/scenario. Zero-test folders (`test-check-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-audit-deliverable` if confirmed empty of test files) get one `no-test-files` row each (D10).
2. I4 seeded-break record per non-keep/open row; replacement lands green before removal (D5).
3. `test-audit-design-impeccable/test/run-fixtures.ts` has 6 throws and 1 loop — if it can stop at first failure, convert to I2 + add two-failures-named non-zero-exit test (D7).
4. `bun run test:audit-design-impeccable && bun run test:variant-review && bun run test:ahrefs-env-runner` exit 0.
5. Exact-output checks blocking only with named contract/consumer (D6). `kit/scripts/review-variants.mjs` fixture expectations are prime suspects — check meaning vs bytes.

## 3. Read-first list

- `test-audit-design-impeccable/test/run-fixtures.ts`, `kit/scripts/review-variants.mjs`, fixtures.
- `test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts` + any fixtures; `test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`.
- `test-audit-technical-seo/scripts/build-redirect-inventory.ts` (used by shared `test:redirect-continuity` — file-level judgment only).
- `package.json` lines for the three owned scripts.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns the eight folders + three script lines. Scratch `.temp/test-cleanup-audit/`.
- I3 proposals → `.../implementation/pkg-proposals-audit.md`.
- Wave 2, no prerequisites. No credentials needed; ahrefs tests must run with whatever env they already use — if `test:ahrefs-env-runner` requires a missing env, baseline it, record the failure verbatim, and judge the test as `open` (missing evidence) rather than deleting it.

## 5. Do-not, reasons and exceptions

- Never edit `test:ahrefs-client` or `test:redirect-continuity` lines/segments — shared-owned.
- `test-audit-satellite-network`, `test-rendered-satellite-batch` belong to the satellite leaf — do not touch.
- No edits outside your folders + three lines. Missing evidence → `open`. No slow/old/red/snapshot reasons. Expected answers never from code under test.
- Scope/interface conflict → mismatch return; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` if needed. Baseline: run three owned scripts + `bun test ./.claude/skills/test-audit-journey-strategy/scripts/test/ ./.claude/skills/test-audit-backlink-portfolio/scripts/test/`; paste into verdict file.
2. Inventory; verdict table.
3. Runner fail-fast check; convert + two-failures test where needed (AC3).
4. Apply verdicts with seeded-break proofs (AC2).
5. Re-run owned scripts until green (AC4); edit your three lines only if commands changed.
6. Commit owned paths + your script lines. Return commit ID.

Advisory size: ~40 files. Under ~35 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Plus AC4 runs.

## 8. Done-when, evidence and report

All ACs met; commit ID returned; verdict + proposals files written; pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
