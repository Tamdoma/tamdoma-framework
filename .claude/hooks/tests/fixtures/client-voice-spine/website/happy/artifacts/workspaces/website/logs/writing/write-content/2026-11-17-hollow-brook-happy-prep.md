---
skill: write-content
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/services.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/new-patients.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Write Content: prep, hollow-brook

Handoff: website-happy-prep-001. Route: prep. Scope: LOCAL, PLB.

## Result

Six unit specs, the internal links map, the manifest and the published `_batch-assignments.yaml` are written. All six units are `pending`, in one batch.

## Steps

1. Voice (Step 0): `approved-copy.md` does not exist. Sources are `/.spec/shared/business/brand/voice.md` only. No neutral draft approval needed.
2. Customer words (Step 0b): `check-voc-research.ts` printed `usable`. Every spec carries `voc.research_path`.
3. Unit types (Step 4): `map-unit-types.ts` mapped all six IA rows, exit 0.
4. Specs (Steps 3 and 5): homepage (core-homepage), sports-injury (service-page), summit (location-page), services and new-patients (custom-page), contact (core-contact).
5. Area facts (Step 5b): skipped. `facts/local.md` does not exist.
6. Wireframe briefs (Step 5c): `carry-wireframe-briefs.ts` carried all six specs, exit 0. Prohibited topic "Dry needling" carried to sports-injury.
7. Link map (Step 6): 22 links, every target is an IA route.
8. Batch candidate (Step 8): 6 units, 1 batch.
9. Manifest (init-manifest): `manifest.yaml` written, output directories created.
10. Fit (Step 4.5): `batch-lane.ts fit` exit 0 (`batch=1 pages=4 size=83746`). Candidate renamed to `_batch-assignments.yaml`.

## Data gaps

- warning `area_facts`: `facts/local.md` missing, no area facts allocated. The summit spec carries the owner's `geo-areas.md` rows in `location_details.areas_served` so the areas-served section has a source.
- info new-patients `body`: the brief asks what to bring to a first visit. No record covers it. The spec carries `first_visit_facts` only. The writer leaves the "what to bring" claim out.
- info homepage, services: service pages other than sports-injury do not exist in the IA, so their `route` is null and the writer does not link them.

## Decisions

- IA has no explicit link map. Internal links were derived from IA routes only.
- Spec fields beyond the contract (`business.phone`, `business.email`, `business.services`, `service_facts`, `first_visit_facts`, `testimonials`, `location_details.parking`, `transit`, `areas_served`) carry business-record facts the briefs require, because writers may not read the business folder outside `source_paths`.
- USPs restated from `business/info.md` owner words with no added claims.
- Team entries come from `team/overview.md` and `business/info.md`. No affiliations are recorded, so the lists are empty.
- The pre-existing `_batch-assignments.candidate.yaml` held `batches: []`. It was replaced.
