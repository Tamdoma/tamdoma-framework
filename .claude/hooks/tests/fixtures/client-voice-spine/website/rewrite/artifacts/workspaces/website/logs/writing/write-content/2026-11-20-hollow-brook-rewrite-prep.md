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

Route: prep (extract-unit-specs, then init-manifest). Handoff: website-rewrite-prep-001.

## Result

- 6 unit specs written, 1 batch, manifest initialized with 6 pending units.
- `batch-lane.ts fit` passed (`batch=1 pages=3 size=76386`). `_batch-assignments.candidate.yaml` was published as `_batch-assignments.yaml`.
- Unit types: core-homepage 1, service-page 3, location-page 1, core-contact 1.
- Voice sources: `/.spec/shared/business/brand/voice.md` only (no `approved-copy.md`). Customer words: `voc/research.md` is `usable`.
- Step 2.6c framing skipped: industry is physical therapy, not a trigger industry.
- Step 5d: `customers/google-reviews-by-page.md` is absent, so every spec carries `reviews: []`.
- `facts/gbp-profiles.yaml` absent, so no `inputs.offices` (no custom-page units anyway).

## Data gaps

- warning area_facts: `facts/local.md` missing, no area facts allocated. The `summit` unit has an areas-served section whose brief asks for nearby towns (`locations/summit/geo-areas.md`). Its spec has no town data. Writers cannot read the folder file. Run `write-research-voc` local route, then rewrite `summit`.
- warning homepage testimonials: the home brief asks for sourced patient quotes from `customers/testimonials.md`, but the spec carries none. Only `google-reviews-by-page.md` rows enter `inputs.reviews`, and that record is absent. The writer will name the section under Open.
- info `content_research`: no `content_research_path` given, so `content_research: null` on every spec.
- info team: `aliases` and `affiliations` are `[]` because `team/overview.md` states none.
- Vestibular and balance therapy is a business service with no IA page. It appears only in `location_details.services`.

## Spec additions beyond the contract

The writer cannot read business files, so facts the briefs need were put in the spec:

- `inputs.location_details.{email, parking, transit}` on every unit (briefs for location-details and visit-info ask for them).
- `inputs.location_details.services` as `name: description` strings.
- `inputs.service_description` on service-page units, verbatim from `services/<unit>.md`.
