# A7 yield report — first batch (T1 often-changed set), X1 deletion executor

Written after X1's deletion commit `c75d07e6a85bb1e8cb9e0cea09bb1e33e62d4484` (branch `audit-x1-delete` at base `e6e6ec18ec`), before X2/X3 start. Zero rescued files exist in this leaf (plan D3/D10, N3), so the first batch is the T1 often-changed set alone, plus the one T2-U8 file `check-site-design-state-contrast.test.ts` that x-inventory assigned to X1.

## Totals (computed from the verdict tables and the actual diff)

- Files in batch: 19 (18 T1 + 1 T2-U8).
- Inventory cases across batch: 532 (live counts as enumerated at audit time, re-verified identical against the live tree at execution).
- Cases deleted: 46 — 23 TEXT, 18 CAUGHT, 5 DUP.
- Cases kept: 486 (includes every case of the six C-flagged/sweep-protected files and the protected `site-address-binding` cases — kept by mandate, plan D9).
- Cases fixed: 0 — this leaf fixes nothing (no R files; deleting tests fixes no causes).
- Files whole-deleted: 0 — every batch file carries KEEP rows, so every deletion was a partial case edit.
- Files partially edited: 12. Files untouched: 7 (`page-measure`, `run-render-sites`, `photo-carry`, `photo-verdicts` protected all-KEEP; `site-address-binding`, `check-site-design-header-fit`, `dilutor-liveness-prepass` all-KEEP on merit).

## Per-file yield

| File | inventory | deleted | kept |
|------|-----------|---------|------|
| .claude/skills/design-satellite-homepage/test/design-prep.test.ts | 91 | 1 | 90 |
| .claude/skills/design-satellite-homepage/test/design-instructions.test.ts | 21 | 11 | 10 |
| .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts | 30 | 5 | 25 |
| .claude/skills/_shared/libraries/page-measure.test.ts (protected) | 56 | 0 | 56 |
| .claude/skills/dev-render-satellite/test/photo-gate.test.ts | 30 | 1 | 29 |
| .claude/skills/dev-render-satellite/test/text-gate.test.ts | 14 | 2 | 12 |
| .claude/skills/dev-render-satellite/test/run-render-sites.test.ts (protected) | 26 | 0 | 26 |
| .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts | 35 | 9 | 26 |
| .claude/skills/_shared/scripts/check-site-design.test.ts | 55 | 1 | 54 |
| .claude/skills/_shared/libraries/site-design.test.ts | 48 | 1 | 47 |
| .claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts | 30 | 8 | 22 |
| .claude/skills/_shared/scripts/check-site-design-network.test.ts | 7 | 1 | 6 |
| .claude/skills/_shared/scripts/check-site-design-header-fit.test.ts | 7 | 0 | 7 |
| .claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts (protected) | 13 | 0 | 13 |
| .claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts | 8 | 0 | 8 |
| .claude/skills/test-audit-satellite-network/test/photo-carry.test.ts (protected) | 31 | 0 | 31 |
| .claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts | 8 | 5 | 3 |
| .claude/skills/dev-render-satellite/test/site-address-binding.test.ts | 12 | 0 | 12 |
| .claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts | 10 | 1 | 9 |

## Execution evidence

Every edited file re-run green after its edit through `akrogon run-check` with exact case-count deltas and expect-count deltas recorded in the executor report: baselines `check-x1-base-*` vs post-edit `check-x1-edited-*` logs in this folder (12 pairs, all exit 0, 0 fail). No drift items, no broken catchers, no unobjected rows executed — every deleted row carried non-blank `| objection:` + `| answer:`.

Runner verdicts recorded (t1-u5, t1-u7 tables): `run-fixtures.ts` KEEP, `check-photo-relevance-rule.ts` KEEP — no runner deleted or rewritten in this batch. Fixture, `package.json` and verify-lane consequences of the 46 deletions are F1 scope (plan D11/D12).
