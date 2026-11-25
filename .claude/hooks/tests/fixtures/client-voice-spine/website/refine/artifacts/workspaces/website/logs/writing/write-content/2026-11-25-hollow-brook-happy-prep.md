---
created: 2026-11-25
skill: write-content
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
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
---

# write-content prep: hollow-brook

## Plan

```yaml
execution_log_entry:
  chosen_plan: ["prep/extract-unit-specs", "prep/init-manifest"]
  rationale: "Handoff route is prep and the objective names these two subroutines."
```

## Open findings (resolve before writing)

Prep followed the record_paths rules, so several wireframe briefs ask for facts the writer will not receive.

- F1 homepage, services: `services/categories.md` is not on either unit's source list. `homepage.services-overview` and `services.overview` ask for the service list. Only sports injury has a page in the page plan.
- F2 homepage: `homepage.testimonials` asks for quotes from `customers/testimonials.md`, which is not on the source list. `customers/google-reviews-by-page.md` does not exist, so `reviews` is `[]`. The writer has no patient quote to use.
- F3 summit: `areas-served` asks for nearby towns. `locations/summit/geo-areas.md` never enters record_paths and `facts/local.md` does not exist, so the unit has no area facts.
- F4 new-patients, services, contact: no listed record says what to bring, what happens after the first visit, what the first visit covers, or what happens after a patient calls or emails.
- F5 homepage, sports-injury, summit: the canonical `client-gallery` framing was written as the template gives it. It refers to projects, customers, homes and businesses, and implies photos that no record shows. Rewrite or drop it before composition. The optional CTA was omitted.
- F6 all units: the IA has no internal linking map. Prep derived the links from the page hierarchy, the section briefs and the service/location link rules. The services unit has no row to its child page.

## Resolution notes

- Voice sources: `/.spec/shared/business/brand/voice.md`. No `approved-copy.md`.
- Customer words: `voc/research.md` checked `usable`. All its quotes are competitor or market quotes.
- `map-unit-types.ts`, `carry-wireframe-briefs.ts` and `carry-page-reviews.ts` exited 0.
- Step 5b skipped because `facts/local.md` is missing.
- Legal and ecommerce admission steps did not apply.
- `service-area-grid` not emitted because the industry is physical therapy.

## UNIT SPECS GENERATED

Total: 6 units
Path: /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/
Prep run: website-happy-prep-001
Scope: LOCAL

- core-homepage: 1 (homepage)
- core-contact: 1 (contact)
- service-page: 1 (sports-injury)
- location-page: 1 (summit)
- custom-page: 2 (services, new-patients)

## DATA GAPS

- warning area_facts: facts/local.md missing, no area facts allocated

No depth-field gaps and no prep-failed units.

## BATCH ASSIGNMENTS

Total batches: 1 (homepage, services, sports-injury, summit, new-patients, contact)
`batch-lane.ts fit ... write-batch` exit 0: `batch=1 pages=3 size=82656`
The candidate was renamed to `_batch-assignments.yaml`.

## MANIFEST INITIALIZED

Path: /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
Status: in_progress, 6 units pending, parallel_max 5
Directories: core-pages, legal-pages, custom-pages, service-pages, location-pages

A one-off check after publishing found no problems: source paths exist and match the specs, unit identity and batch fields match, link routes and link sections are valid, and every section has a brief.
