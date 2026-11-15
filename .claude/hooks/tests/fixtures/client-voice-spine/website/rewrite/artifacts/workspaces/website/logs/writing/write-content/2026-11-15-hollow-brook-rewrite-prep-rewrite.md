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

# write-content prep (rewrite mode): hollow-brook (website-rewrite-prep-002)

Route: prep. Ran `prep/extract-unit-specs`, then `prep/init-manifest`, both in Rewrite Mode for `rewrite_unit_ids` = `sports-injury`, `summit`. Scope LOCAL, PLB, no ecommerce.

## Result

UNIT SPECS GENERATED (rewrite mode)
- Re-specced: 2 units. Prep run: website-rewrite-prep-002.
- service-page: 1 (sports-injury)
- location-page: 1 (summit)
- Untouched: homepage, pelvic-floor, post-surgical-rehab, contact (specs keep `prep_run: website-rewrite-prep-001`), `internal-links.yaml`, `_batch-assignments.yaml`.
- Each re-specced unit keeps its `batch:` block verbatim (batch 1, sequences 1 and 4).

MANIFEST UPDATED
- `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`: top-level `rewrite: { unit_ids: [sports-injury, summit], prep_run: website-rewrite-prep-002 }` set. `units[]`, `batching` and all other keys unchanged. No manifest was created.
- Dispatch set for `batch-lane.ts rewrite --units`: `sports-injury,summit` (no retire or add ids, so no reconcile call).

## Startup checks

- Voice (Step 0): `brand/approved-copy.md` does not exist. `voice_sources` = `/.spec/shared/business/brand/voice.md`. No neutral-draft approval used.
- Customer words (Step 0b): `check-voc-research.ts` returned `usable`. No no-customer-words approval used.
- Unit mapping (Step 4): `map-unit-types.ts` exit 0. Both selected ids map to IA pages (`sports-injury` service-page, `summit` location-page). No `REWRITE_UNIT_UNKNOWN`.
- Render-ready labels (Step 2.6d): IA page names are editorial labels. No halt.
- Canonical entity enumeration (Step 2.6b): neither spec carries city, county or service-category arrays. No halt.
- Local-business framing (Step 2.6c): not triggered (industry is physical therapy).
- Voice sources vs manifest `source_paths` (init-manifest rewrite step 2): both units' `inputs.voice.sources` equal the leading entries of their manifest `source_paths`. No `REWRITE_SOURCES_CHANGED`.

## What changed in the specs

- `sports-injury`: `inputs.service_facts` gains the saved-record line: "Runners finish rehab in the Maple Street Run Lab, the clinic's return-to-run program: graded treadmill runs and a video gait review before discharge." (from `services/sports-injury.md`, verbatim).
- `summit`: `inputs.location_details.hours` now reads "Mon-Thu 7:00-19:00, Fri 7:00-15:00, Sat 8:00-12:00, with the Saturday Walk-in Screening from 8:00 to 10:00 (free 15-minute injury screens, no appointment needed)" (from `locations/summit/info.md`).
- Both: `prep_run` set to `website-rewrite-prep-002`. SEO block, sections, links and all other fields are unchanged (meta-mapping and IA rows are identical to the earlier run).

## DATA GAPS

- warning area_facts: `facts/local.md` missing, no area facts allocated (Step 5b skipped). Affects `summit` (`areas-served` section). `locations/summit/geo-areas.md` lists five towns with owner notes, but writers may not read it and only `facts/local.md` feeds `area_facts`. Run the `write-research-voc` local route, then re-run prep for `summit`.
- info `sports-injury` and `summit` `inputs.content_research`: null, no source provided.

## Decisions

- The Saturday walk-in was added to the existing `hours` string, not a new field, because the objective says it extends the Saturday hours and the location wireframe lists hours as one item.
- The return-to-run program was added to `service_facts` so the writer has it without reading the service record.

## Flags

- `homepage.yaml` (not in `rewrite_unit_ids`) carries its own verbatim copy of the sports-injury facts in its `services` block, so it still lacks the Maple Street Run Lab line. It was left untouched per the handoff scope. Add `homepage` to `rewrite_unit_ids` if the homepage should mention the program.
- `contact.yaml` (not selected) carries the Saturday hours without the walk-in session, for the same reason.
