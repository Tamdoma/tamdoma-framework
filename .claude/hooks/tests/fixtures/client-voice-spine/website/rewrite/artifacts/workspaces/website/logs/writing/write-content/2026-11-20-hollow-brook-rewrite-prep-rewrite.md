---
skill: write-content
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Hollow Brook rewrite prep log (website-rewrite-prep-002)

Route: prep, Rewrite Mode. `rewrite_unit_ids`: sports-injury, summit. No add or retire ids. Scope LOCAL, PLB, no ecommerce.

## Result

- 2 unit specs re-specced: `sports-injury` (service-page) and `summit` (location-page). Both carry `prep_run: website-rewrite-prep-002`.
- The other 4 specs (homepage, pelvic-floor, post-surgical-rehab, contact), `internal-links.yaml` and `_batch-assignments.yaml` are untouched. They keep `prep_run: website-rewrite-prep-001`.
- Each re-specced unit kept its `batch:` block (batch 1, sequences 1 and 4). Steps 6 and 8 were skipped.
- Manifest: top-level `rewrite: { unit_ids: [sports-injury, summit], prep_run: website-rewrite-prep-002 }` set. `units[]`, `batching` and every other key are unchanged.
- Dispatch set for `batch-lane.ts rewrite --units`: sports-injury, summit (no retire or add ids, so no reconcile call).

## Record changes carried into the specs

- `services/sports-injury.md`: a new sentence names the Maple Street Run Lab, the return-to-run program (graded treadmill runs and a video gait review before discharge). Added verbatim as a fourth `inputs.service_facts[].statements` entry on `sports-injury`.
- `locations/summit/info.md`: the Saturday hours line now adds the Saturday Walk-in Screening, 8:00 to 10:00, free 15-minute injury screens, no appointment needed. `inputs.location_details.hours` on `summit` now reads `Mon-Thu 7:00-19:00, Fri 7:00-15:00, Sat 8:00-12:00, with the Saturday Walk-in Screening from 8:00 to 10:00 (free 15-minute injury screens, no appointment needed)`. Weekday hours still come from `business/info.md`.
- The service specs' `location_details.hours` stay as in `business/info.md`, which did not change.

## Step outcomes

- Rewrite Mode check: both ids map to IA pages through `map-unit-types.ts` (sports-injury to service-page, summit to location-page). Both have existing specs, so neither is an add. No `REWRITE_UNIT_UNKNOWN`.
- Step 0 voice: `brand/approved-copy.md` absent. Sources are `/.spec/shared/business/brand/voice.md` only, same as before. `neutral_draft_approval: null`.
- Step 0b customer words: `check-voc-research.ts` printed `usable`. `no_customer_words_approval: null`.
- Step 4: all 6 page-plan entries mapped, no `UNMAPPED_IA_PAGE`.
- Step 5b: skipped. `facts/local.md` is missing, so no `area_facts` were allocated.
- Step 5c: `carry-wireframe-briefs.ts` carried sections, page brief, H1 and section briefs for the two selected specs. The `service` stem keeps the operator prohibited topic "Dry needling".
- Step 5d: `carry-page-reviews.ts` ran for the two selected specs. `customers/google-reviews-by-page.md` is absent, so `inputs.reviews: []` on both.
- init-manifest rewrite check: `inputs.voice.sources` equals the manifest row's `source_paths` voice entry for both units, so no `REWRITE_SOURCES_CHANGED`. Each row's `source_paths` is voice.md then voc/research.md, and both specs match.

## DATA GAPS

- warning area_facts: facts/local.md missing, no area facts allocated.

## Open

- The two manifest rows are still `status: complete` from the earlier writing round. The orchestrator moves them through `batch-lane.ts rewrite --units sports-injury,summit`. This prep does not change unit statuses.
- The fixture records are marked "Never publish". Specs copy them as given.
- The `summit` Saturday walk-in sits in `location_details.hours`. The `location-details` brief asks for hours, so the writer carries it from there.
- The `sports-injury` Run Lab sentence sits in `service_facts`. The `service-intro` brief topic "Return-to-sport testing before discharge" is the nearest section for it.
