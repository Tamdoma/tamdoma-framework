---
skill: write-content
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/services.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/new-patients.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - .spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# write-content prep: hollow-brook

Handoff: website-no-voc-approved-prep-001. Route: prep.

## Inputs resolved

- Voice sources: `/.spec/shared/business/brand/voice.md`. No approved-copy.md exists.
- Customer words: none. `check-voc-research.ts` returned FILE_MISSING. Approval used: "operator, 2026-11-25, approved drafting without customer words for the website fixture run".

## UNIT SPECS GENERATED

Total: 6. Scope: LOCAL. Prep run: website-no-voc-approved-prep-001.

- core-homepage: 1
- core-contact: 1
- service-page: 1
- location-page: 1
- custom-page: 2

## AREA FACTS

ALLOCATED summit 0
EXHAUSTED summit Summit
EXHAUSTED summit New Providence
EXHAUSTED summit Chatham
EXHAUSTED summit Berkeley Heights
EXHAUSTED summit Madison

All five places carry the owner's folder text.

## DATA GAPS

The Step 6.5 depth scan has no fields for local scope. PREP-FAILED UNITS: none.

## BATCH ASSIGNMENTS

One batch of 6 units. `batch-lane.ts fit` exit 0: `batch=1 pages=3 size=82449`. The candidate was published as `_batch-assignments.yaml`.

## Decisions

- D1: The IA has no link map. Internal links come from the page hierarchy, the section briefs and the Step 6 service/location rules. `/services/` has no child link, per the custom-page rule.
- D2: `client-gallery` framing (Step 2.6c) is on homepage, sports-injury and summit. The wording is editorial and states no business facts. It is not in `inputs.sections`.
- D3: `primary_location: Summit` on homepage, sports-injury and summit.

## Open

- F1: homepage `services-overview` and services `overview` cite `services/categories.md`, but Step 2.5 gives service records only to service units. Those two writers cannot name the clinic's services from records.
- F2: No record says what a new patient should bring or what happens after the first visit (`/new-patients/` body).
- F3: No media folder exists in the business records for the `client-gallery` framing.
- F4: `read-wireframes.ts` and `carry-wireframe-briefs.ts` do not resolve repo-rooted paths such as `/.temp/...`. Absolute filesystem paths were passed.

## Validation

Six unique routes. Every source path exists. Manifest `source_paths`, route, type and output path match the specs. Every link targets a planned route. Every section has a brief. No pages were written.
