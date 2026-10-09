---
skill: write-content
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Hollow Brook rewrite prep log (website-rewrite-prep-002)

Route: prep, rewrite mode. `rewrite_unit_ids`: `sports-injury`, `summit`. Ran `prep/extract-unit-specs`, then `prep/init-manifest`.

## Result

- Both ids passed the rewrite check: each has an existing spec and an IA page that maps to it (`sports-injury` is SERVICE, so service-page. `summit` is LOCATION, so location-page).
- 2 specs re-written with `prep_run: website-rewrite-prep-002`. The other 4 specs keep `website-rewrite-prep-001`.
- Not touched: `internal-links.yaml`, `_batch-assignments.yaml`, `_batch-assignments.candidate.yaml` (none staged), manifest `units[]` and `batching`. Each re-specced unit keeps its `batch:` block (`sports-injury` batch 1 sequence 1, `summit` batch 1 sequence 4).
- Manifest got the top-level mark `rewrite: { unit_ids: [sports-injury, summit], prep_run: website-rewrite-prep-002 }`.
- No `batch-lane.ts fit` run. Batch assignments did not change in rewrite mode.

## Voice (Step 0)

- No `brand/approved-copy.md` exists. `voice_sources` is `["/.spec/shared/business/brand/voice.md"]`, the same list as before.
- Each re-specced unit's `inputs.voice.sources` equals its manifest `source_paths`, so there is no `REWRITE_SOURCES_CHANGED`.
- `neutral_draft_approval` stays `null`.

## What changed in the specs

| unit_id | field | change | source |
|---|---|---|---|
| sports-injury | `service_facts` | Added: Runners finish rehab in the Maple Street Run Lab, the clinic's return-to-run program, with graded treadmill runs and a video gait review before discharge. | `services/sports-injury.md` |
| summit | `location_details.saturday_walk_in` | Added: Saturday Walk-in Screening, 8:00 to 10:00 within Saturday hours. Free 15-minute injury screens, no appointment needed. | `locations/summit/info.md` |

## Decisions

- The new Summit fact has its own field. `location_details.hours` and `business.hours` stay Sat 8:00-12:00, which is still correct. The walk-in session sits inside those hours.
- `seo.*` is unchanged. The meta-mapping rows for both routes did not change.
- Run Lab wording follows the record. The spec adds no timeline, outcome or result claim.
- Step 2.6b, 2.6c and 2.6d: no canonical entity enumerations, local framing not triggered, display labels `Sports Injury Rehabilitation` and `Summit` unchanged from the IA.

## DATA GAPS

- info [sports-injury] `service_facts`: the record gives no detail on how many Run Lab sessions a runner needs, or which injuries it covers beyond running injuries. The writer must leave those claims out.
- info [summit] `location_details`: the record does not say whether the walk-in screening applies to every service or leads into a booked visit. The writer must leave that claim out.
- info [summit] `primary_location` is still the bare `Summit`, so the H1 renders as "Summit". A fuller label needs an IA change.

## PREP-FAILED UNITS

None.
