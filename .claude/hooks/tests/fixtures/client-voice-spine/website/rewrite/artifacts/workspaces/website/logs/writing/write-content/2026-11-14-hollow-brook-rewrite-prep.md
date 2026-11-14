---
skill: write-content
result: DONE
coverage: complete
units: []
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

# Hollow Brook rewrite prep

Handoff: website-rewrite-prep-001. Route: prep. Scope: LOCAL, PLB. Full prep run (no rewrite, add or retire ids in the handoff).

## Result

- 6 unit specs written, prep_run `website-rewrite-prep-001`: homepage (core-homepage), sports-injury, pelvic-floor, post-surgical-rehab (service-page), summit (location-page), contact (core-contact).
- `internal-links.yaml` written.
- Manifest initialized with 6 pending units, 1 batch.
- `batch-lane.ts fit` passed (`batch=1 pages=3 size=73799`). Candidate published as `_batch-assignments.yaml`.
- Output directories created: core-pages, legal-pages, custom-pages, service-pages, location-pages.

## Gates

- Voice (Step 0): `brand/approved-copy.md` does not exist. Voice sources are `/.spec/shared/business/brand/voice.md` only. No neutral draft approval needed.
- Customer words (Step 0b): `check-voc-research.ts` returned `usable`. `voc.research_path` is `/.spec/shared/business/voc/research.md`.
- Unit types (Step 4): `map-unit-types.ts` mapped all 6 IA rows, exit 0.
- Render-ready labels (Step 2.6d): IA Page Names supply `primary_service` for the three service pages and `primary_location` ("Summit") for the location page. No violations.
- Canonical enumeration (Step 2.6b): no structured IA-owned entity arrays in any spec.
- Local-business framing (Step 2.6c): not triggered, industry is physical therapy.
- Legal (Step 2.8) and purchase facts (Step 2.9): no legal or product units.

## DATA GAPS

- warning area_facts: `facts/local.md` missing, no area facts allocated. Step 5b was skipped. The `summit` page has an `areas-served` section and no `inputs.area_facts`. The owner's town list exists in `locations/summit/geo-areas.md` but reaches specs only through the allocator, so the location writer has no area content. Run `write-research-voc` route `local` and re-run prep for `summit` to fill it.
- info content_research: no `content_research_path` handed off, `inputs.content_research: null` on all specs.
- info target_word_count: no targets handed off, null on all specs.
- Vestibular and balance therapy exists in `services/` but has no IA page. It appears only in `location_details.services` on the `summit` spec.

## Decisions

- Homepage `inputs.sections` uses the HOME wireframe list (hero, what-makes-us-different, services-overview, testimonials, cta) instead of null. The contract allows null for core-homepage, and the checker accepts both. The wireframe is the structural authority and the homepage composition map binds these ids.
- Spec fields beyond the template, added so unit writers need no business-folder reads: `inputs.business.{phone,email,address,hours,year_founded}`, `inputs.service_facts` (service pages, copied from the service records), `inputs.testimonials` (homepage, two of the three sourced quotes verbatim with attribution), `location_details.{parking,transit}`, and `inputs.{phone,email,address,hours,parking}` on contact.
- USPs restated from the owner's intake words without adding claims. Team block lists first names as aliases because the records use them (voice.md, testimonials).
- Internal links derived from IA structure: homepage to all pages, services to location and contact, location to services and contact, contact to location. The IA carries no link map.
- Routes kept exactly as `map-unit-types.ts` emitted them (trailing slash).

## Notes for the orchestrator

- The saved records do not yet contain the changes named in `.temp/website-inputs/rewrite/objective.md`. `services/sports-injury.md` has no return-to-run program and `locations/summit/info.md` has no Saturday walk-in session. Specs reflect the records as they are today.
- The competitor and market quotes in `voc/research.md` are not Hollow Brook patient quotes. Writers must not present them as patient testimonials.
