---
skill: write-content
phase: content-writing-prep
scope: prep
status: success
result: DONE
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/pelvic-floor.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/post-surgical-rehab.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
written: 9
failed: 0
warnings: 3
started: "2026-11-25T22:15:20Z"
completed: "2026-11-25T22:16:23Z"
---

# write-content prep: hollow-brook

## Summary

Six unit specs, the link map and the manifest are written. `batch-lane.ts fit` passed (`batch=1 pages=3 size=73197`) and `_batch-assignments.yaml` is published. Three data gaps limit what the writers can say.

## Input validation

- All handoff input paths: found.
- Voice: `brand/voice.md`. No `approved-copy.md` exists.
- Customer words: `check-voc-research.ts` printed `usable`.
- Business and team records: found.
- Unit types: `map-unit-types.ts` mapped all 6 pages, exit 0.

## Deliverables

- `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/`
- `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`

## DATA GAPS

- warning summit (location-page) inputs.area_facts: no page brief at `wireframes/briefs/location/locations/summit.yaml`, so Step 5b covers no place. `geo-areas.md` never enters `record_paths`. The `areas-served` section has no record for town names.
- warning homepage (core-homepage) inputs.record_paths: the briefs cite `services/categories.md` and `customers/testimonials.md`, and Step 2.5 adds neither, nor any service record. `services-overview` has no service facts from a business record. `testimonials` has one quote, from `inputs.reviews`.
- warning homepage (core-homepage) services: `categories.md` lists vestibular and balance therapy, which has no IA page, no service link and no record on the homepage `source_paths`.

## AREA FACTS

Step 5b ran with `{"units":[],"service_entries":{}}` and exit 0. It printed no lines.

## PREP-FAILED UNITS

None.

## BATCH ASSIGNMENTS

1 batch, 6 units: homepage, sports-injury, pelvic-floor, post-surgical-rehab, summit, contact.

## Decisions

- Full prep, not Rewrite Mode: the handoff carries no rewrite, add or retire ids.
- Internal links: the IA has no linking map. Links come from the page hierarchy, the homepage services brief and the service/location link rules.
- `client-gallery` framing (Step 2.6c): added to homepage, the three service pages and summit, the page types with a framing variant. Contact has none. No `service-area-grid`, because the industry is not one of its triggers. The wording claims no photos or project results.
- Service pages carry `primary_location: Summit`, the one clinic in the IA.
- Manifest titles are the page-plan names, since specs carry no title field.

## Handoff

- Manifest: `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`, all units pending.
- To close the summit gap before writing: have `arch-create-wireframe` produce the summit page brief, then re-run prep with `rewrite_unit_ids: [summit]`.
