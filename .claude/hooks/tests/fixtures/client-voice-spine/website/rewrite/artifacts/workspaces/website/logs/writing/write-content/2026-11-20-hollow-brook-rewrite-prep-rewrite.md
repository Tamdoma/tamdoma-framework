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

# Hollow Brook rewrite prep (rewrite mode)

Route: prep, rewrite mode (extract-unit-specs, then init-manifest). Handoff: website-rewrite-prep-002. Selected units: `sports-injury`, `summit`.

## Result

- 2 unit specs re-specced. `homepage`, `pelvic-floor`, `post-surgical-rehab`, `contact`, `internal-links.yaml` and `_batch-assignments.yaml` are untouched (verified by diff against a pre-run copy).
- Both ids map to IA pages through `map-unit-types.ts` (`service-page`, `location-page`), so no `REWRITE_UNIT_UNKNOWN`. Both had existing specs, so neither is an add.
- Voice: `brand/voice.md` only (no `approved-copy.md`). Customer words: `check-voc-research.ts` returned `usable`.
- Both re-specced units kept their `batch:` block (`batch_id: 1`, sequences 1 and 4). Both carry `prep_run: website-rewrite-prep-002`. Untouched specs keep `website-rewrite-prep-001`.
- Step 6 (link map) and Step 8 (batch candidate) skipped per rewrite mode.

## Spec changes from the two saved record edits

- `sports-injury.yaml`: `inputs.service_description` now ends with the Maple Street Run Lab sentence, copied from `services/sports-injury.md` (graded treadmill runs and a video gait review before discharge).
- `summit.yaml`: `inputs.location_details.hours` now names the Saturday Walk-in Screening, 8:00 to 10:00, free 15-minute injury screens, no appointment needed, from `locations/summit/info.md`.
- `sports-injury.yaml` also carries `location_details.hours` (the prior prep put `location_details` on every unit), so it received the same hours text to stay consistent with the current record.
- Section briefs, `inputs.sections`, `page_brief`, `seo.h1` and `internal_links` came out of `carry-wireframe-briefs.ts` unchanged. Only quote style changed in `source.notes` and `service_description`.
- Step 5b: `facts/local.md` is absent, so no area facts were allocated (same warning as the first prep).
- Step 5d: `customers/google-reviews-by-page.md` is absent, so `inputs.reviews: []` on both specs (`REVIEWS sports-injury 0`, `REVIEWS summit 0`).

## Manifest

- Top-level `rewrite: { unit_ids: [sports-injury, summit], prep_run: website-rewrite-prep-002 }` written. `units[]`, `batching`, statuses and every other key are unchanged.
- Voice-source check (init-manifest rewrite step 2): each unit's spec `voice.sources` plus `voc.research_path` equals its manifest `source_paths` (voice.md, voc/research.md). No `REWRITE_SOURCES_CHANGED`.
- No `retire_unit_ids` or `add_unit_ids`, so reconcile did not run. Dispatch set for `batch-lane.ts rewrite --units`: `sports-injury,summit`.

## Data gaps

- warning area_facts: `facts/local.md` missing. `summit` has an `areas-served` section whose brief asks for nearby towns (`locations/summit/geo-areas.md` lists five). Its spec holds no town data. Run `write-research-voc` local route, then rewrite `summit` again.
- warning other units still carry the old Saturday hours: `homepage`, `pelvic-floor`, `post-surgical-rehab` and `contact` specs hold the pre-edit `location_details.hours` and were not selected. Add them to `rewrite_unit_ids` if their pages should show the Saturday Walk-in Screening.
- info `content_research`: `null` on both specs (no `content_research_path`).
