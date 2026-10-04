# Brief W2-U4: test-content-quality + test-verify

## 1. Goal

Judge every tracked test file in `.claude/skills/test-content-quality/**` and `.claude/skills/test-verify/**` under plan decisions D4–D7. Owned scripts: `test:content-quality`, `test:report-coverage`, `test:proper-noun-consistency`. Files judged but whose script lines are shared-owned — never edit them: `verify-redirect-continuity{,-fixtures}.ts` (step `test:redirect-continuity` names 3 groups' folders), anything under `test:ahrefs-client`. Unwired files to judge and propose or delete: `verify-invariant-adherence-fixtures.ts`, `extract-css-classes.js`, `extract-meta-slice.js`, `meta-plan-summary.js`, `test-meta-content-coverage.ts`.

## 2. Numbered acceptance criteria

1. Verdict table `.../implementation/verdicts-tcq.md` (absolute leaf path `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-content-design/implementation/`), D4 schema, one row per assertion/scenario.
2. I4 seeded-break record for every merge-or-replace/advisory/delete row; replacement lands green before removal (D5).
3. If `test-content-quality/test/run-fixtures.ts` or a test-verify runner stops at first failure, convert to I2 + add a two-failures-named non-zero-exit test (D7).
4. `bun run test:content-quality && bun run test:report-coverage && bun run test:proper-noun-consistency` exit 0.
5. Exact-output checks stay blocking only with named contract/consumer (D6).

## 3. Read-first list

- `.claude/skills/test-content-quality/test/run-fixtures.ts`, `test/fixtures/`, `scripts/content-quality-core.ts`, `content-depth-core.ts`, `proper-noun-core.ts`.
- `.claude/skills/test-verify/scripts/verify-*.ts`, `extract-*.js`, `meta-plan-summary.js`, `test-meta-content-coverage.ts`, `subroutines/verify/*.md`.
- `package.json` lines for the three owned scripts.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns the two skill folders plus your three script lines. Scratch `.temp/test-cleanup-tcq/`.
- I3 proposals → `.../implementation/pkg-proposals-tcq.md` (e.g. wire surviving unwired verifiers, or removals).
- Wave 2, no prerequisites.

## 5. Do-not, reasons and exceptions

- Never edit `test:redirect-continuity` or `test:ahrefs-client` lines or chain segments — shared-owned; file-level verdicts on their test-verify files still belong in your table.
- No edits outside the two folders and your three script lines.
- Missing evidence → `open`. No slow/old/red/snapshot reasons. Expected answers never from code under test.
- Scope/interface conflict → mismatch return; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` if needed. Baseline: run the three owned scripts + any `bun test`/`node` invocations for unwired files that look runnable; paste into verdict file.
2. Inventory; verdict table.
3. Runner fail-fast check; convert + two-failures test where needed (AC3).
4. Apply verdicts with seeded-break proofs (AC2).
5. Re-run owned scripts until green (AC4); update your three lines only if commands changed; emit proposals for unwired kept files.
6. Commit owned paths + your script lines. Return commit ID.

Advisory size: ~120 test/fixture files; assertion surface is ~6 runners. Under ~45 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Plus AC4 runs as your own acceptance proof.

## 8. Done-when, evidence and report

All ACs met; commit ID returned; verdict + proposals files written; pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
