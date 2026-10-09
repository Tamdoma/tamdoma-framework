---
skill: write-content
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/pelvic-floor.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/post-surgical-rehab.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Hollow Brook prep (website-rewrite-prep-001)

Full prep run (no `rewrite_unit_ids`). Scope LOCAL, PLB, 6 units, 1 batch.

## Voice

`brand/approved-copy.md` is absent. `voice_sources` is `/.spec/shared/business/brand/voice.md` only. No neutral draft approval was needed.

## Units

| unit_id | unit_type | route | batch |
|---|---|---|---|
| homepage | core-homepage | / | 1 |
| sports-injury | service-page | /services/sports-injury/ | 1 |
| pelvic-floor | service-page | /services/pelvic-floor/ | 1 |
| post-surgical-rehab | service-page | /services/post-surgical-rehab/ | 1 |
| summit | location-page | /locations/summit/ | 1 |
| contact | core-contact | /contact/ | 1 |

No legal pages in the IA, so Step 2.8 had nothing to read. Step 2.6c does not apply (industry is not plumbing, hvac, electrical or roofing).

## Batch fit

`batch-lane.ts fit` returned exit 0 (`batch=1 pages=3 size=71279`). The candidate was renamed to `_batch-assignments.yaml`.

## Decisions

- Homepage `inputs.sections` carries the HOME wireframe list, not null. The wireframe is the section authority and has testimonials and services-overview sections the hardcoded structure lacks.
- Spec fields beyond the contract template, added because writers cannot read business files: `service_facts` (service pages), `testimonials` and `services` (homepage), `audience` and `next_step` (all), `location_details.parking`, `transit` and `area_notes`, and contact-level `parking`.
- Location H1 source `primary_location` is the IA page label "Summit". It was not extended.
- Homepage `services` lists the three IA service pages only. Vestibular and balance therapy has a record but no IA page, so it appears only in `location_details.services`.

## DATA GAPS

- info [contact] inputs.next_step: no record says what happens after a patient calls or emails. The contact-methods contract asks for one line on this, and the writer must not invent it.
- info [all] approved-copy: none exists. Voice comes from the voice description only.
- info [sports-injury, summit]: the objective names a return-to-run program (`services/sports-injury.md`) and a Saturday walk-in session (`locations/summit/info.md`). Neither is in the saved records at prep time, so neither is in the specs.
