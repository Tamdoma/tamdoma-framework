# Brief W1-U2: write-satellite-content + data-led-pr-campaign test judgment

## 1. Goal

Judge every tracked test file in `.claude/skills/write-satellite-content/**` and `.claude/workspaces/seo/data-led-pr-campaign/**` under plan decisions D4–D7 (leaf `test-cleanup-content-design`). Owned surface: 20 `test/*.test.ts` files in write-satellite-content (incl. `prepare-briefs-live-plan.test.ts`, whose `test:content-prep-live-plan` chain step is shared-owned — judged, not owned), `scripts/verify-network.ts`, and 3 unwired `.test.mjs` files under `.claude/workspaces/seo/data-led-pr-campaign/tests/`.

## 2. Numbered acceptance criteria

1. Verdict table in `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-content-design/implementation/verdicts-wsc.md`, D4 schema, one row per assertion/scenario across all owned test files.
2. I4 seeded-break record for every merge-or-replace/advisory/delete row; replacement proof lands green before removal (D5).
3. Every kept/added `.test.ts` passes: `bun test ./.claude/skills/write-satellite-content/test/` and `bun test ./.claude/workspaces/seo/data-led-pr-campaign/tests/` exit 0 (`./` prefix required — bare path is a name filter that runs zero tests).
4. Any owned runner stopping at first failure is converted to I2 and gets a two-failures-named test (D7). bun:test files already report every failing test; flag any custom runner that does not.
5. If the 3 data-led `.test.mjs` files survive as `keep`, emit an I3 proposal to wire them into a `test:*` script; if deleted, record why. Either way they must run green during your pass.
6. Exact-output checks: named contract/consumer required to stay blocking, else check meaning or advisory (D6).

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/*.test.ts` (20 files), `scripts/verify-network.ts`.
- `.claude/workspaces/seo/data-led-pr-campaign/tests/{journalist-pitch-scripts,press-release-scripts,research-article-scripts}.test.mjs` and the scripts they test under `seo/data-led-pr-campaign/scripts/`.
- `package.json` line `test:content-prep-live-plan`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- You own `.claude/skills/write-satellite-content/**`, `.claude/workspaces/seo/data-led-pr-campaign/**`. You own no package.json line (`test:content-prep-live-plan` is shared-owned — never edit it); all script changes are I3 proposals to `.../implementation/pkg-proposals-wsc.md`.
- Scratch `.temp/test-cleanup-wsc/`; never commit `.temp` or `issues/` paths.
- Wave 1, no prerequisites.

## 5. Do-not, reasons and exceptions

- Do not touch any chain line or other `test:*` script — shared/wiring owned.
- Do not edit `seo/satellite-network/**` or any other skills folder — other leaves/units own them.
- Missing evidence → verdict `open`, keeps running. No slow/old/red/snapshot reasons (D4).
- Expected answers never from code under test (D5).
- Scope/interface conflict → mismatch return; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` if needed. Baseline: `bun test` both owned dirs + `bun run test:content-prep-live-plan`; paste into verdict file.
2. Inventory assertions; verdict table (AC1).
3. Runner check (AC4); convert only if a custom runner fail-fasts.
4. Apply verdicts with red-then-green seeded-break proofs (AC2).
5. Re-run both `bun test` dirs until green (AC3). Emit wiring proposal for surviving `.test.mjs` (AC5).
6. Commit only owned paths. Return commit ID.

Advisory size: ~23 test files + fixtures; under ~40 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Plus AC3/AC5 commands above as your own acceptance proof.

## 8. Done-when, evidence and report

All ACs met; commit ID returned; verdict + proposals files written; pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
