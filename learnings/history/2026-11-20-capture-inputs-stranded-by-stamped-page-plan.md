# Capture inputs stranded by the stamped page plan

## Case

repeats-move-to-verify (review-cost-runs) had a grant for 2 runs of `capture-website.ts --case rewrite`. Both runs (2026-11-20, one beside another capture, one alone) stopped in session 1. The capture error was `prep did not publish .../hollow-brook/manifest.yaml`, and the prep child returned `HALT: prep stopped at Step 4 of extract-unit-specs with PAGE_PLAN_UNSTAMPED`.

## Evidence

- `4f23bc1f4` (2026-11-15) last recorded the rewrite chain.
- `f5be30184` (2026-11-17) moved the non-rewrite website inputs to an H1 meta-mapping and a page plan.
- `5a5b8299f` (2026-11-19) made later phases read identity from the stamped page plan.
- `website/inputs/page-plan.yaml` has 0 `page_type` lines. `inputs/rewrite/meta-mapping.md` has no H1 column. `inputs/rewrite/ia/ia.md` has no `## Page Hierarchy`.
- `website-rewrite.test.ts` replays the 2026-11-15 recording and stayed green throughout.
- Leaf record: `issues/open/review-cost-runs/repeats-move-to-verify/implementation/report.md` (Blocker).

## Learning

A replayed recording proves nothing about whether its committed capture inputs still meet the producer's current contract. A change to a prep input contract needs a check that every capture case's committed inputs still pass that contract's validator (here `map-unit-types.ts` / stamped page-plan fields) without a paid session, or the gap surfaces only when the next leaf pays to re-record.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/761
