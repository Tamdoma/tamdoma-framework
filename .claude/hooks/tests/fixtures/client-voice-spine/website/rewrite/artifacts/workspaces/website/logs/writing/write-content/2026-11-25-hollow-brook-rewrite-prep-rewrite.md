---
skill: write-content
phase: content-writing-prep
scope: prep
status: success
result: DONE
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# write-content prep (rewrite mode): hollow-brook

## Summary

`sports-injury` and `summit` are re-specced and the manifest carries the rewrite mark. No page was written. The dispatch set is `sports-injury, summit`.

Apart from `prep_run`, both specs read the same as before. The two record edits reach the writer through the unchanged `record_paths` entries.

## UNIT SPECS GENERATED

- Total: 2
- Path: `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/`
- Prep run: `website-rewrite-prep-002`
- Scope: LOCAL
- service-page: 1 (`sports-injury.yaml`)
- location-page: 1 (`summit.yaml`)

## Checks

- Unit ids: `map-unit-types.ts` exit 0, both ids mapped.
- Voice: `brand/voice.md`. No `approved-copy.md` exists.
- Customer words: `check-voc-research.ts` printed `usable`.
- Step 5c: `CARRIED` for both specs. Step 5d: 0 reviews for both.
- Manifest voice sources match both specs. `units[]` and `batching` are unchanged.
- A before/after hash comparison of the context and deliverables trees shows only the three inventory files changed.

## DATA GAPS

- warning summit (location-page) inputs.area_facts: `read-wireframes.ts` returns `page_brief: null` for `/locations/summit/`, so Step 5b covers no place. `geo-areas.md` never enters `record_paths`. The `areas-served` section requires nearby towns and has no record for their names.

## AREA FACTS

Step 5b ran with `{"units":[],"service_entries":{}}`, exit 0, no area lines.

## PREP-FAILED UNITS

None.

## MANIFEST

- Rewrite mark: `{unit_ids: [sports-injury, summit], prep_run: website-rewrite-prep-002}`
- Dispatch set: `sports-injury, summit`
- No retire or add ids, so `batch-lane.ts reconcile` did not run. `_batch-assignments.yaml` is unchanged.

## Decisions

- `client-gallery` framing and internal links are kept from the existing specs. Their inputs did not change.
- Steps 6 and 8 are skipped, as Rewrite Mode requires. Both specs keep their `batch` block.

## For the writer review

- No section brief names the Maple Street Run Lab or the Saturday Walk-in Screening. Check that both rewritten pages include them.
- To close the summit town-name gap: have `arch-create-wireframe` produce the summit page brief, then re-run prep with `rewrite_unit_ids: [summit]`.
