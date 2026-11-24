---
skill: write-content
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/privacy.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Prep log: hollow-brook (handoff website-spec-sections-prep-001)

Route: prep. Subroutines run in order: `prep/extract-unit-specs`, `prep/init-manifest`.

## Result

- 3 unit specs written: `homepage` (core-homepage), `sports-injury` (service-page), `privacy` (legal-page). Prep run id `website-spec-sections-prep-001` on every spec.
- Manifest at `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`: 3 units pending, 1 batch, `parallel_max: 5`.
- `batch-lane.ts fit` exit 0 (`batch=1 pages=3 size=61575`). Candidate published as `_batch-assignments.yaml`.

## Steps

- Step 0 voice: `approved-copy.md` absent. `brand/voice.md` present. `voice.sources: [voice.md]`, `neutral_draft_approval: null`.
- Step 0b customer words: `check-voc-research.ts` printed `usable`. `voc.research_path` set on all specs.
- Step 4: `map-unit-types.ts` mapped all 3 page-plan entries, no `UNMAPPED_IA_PAGE`.
- Step 5b area facts: skipped. `facts/local.md` does not exist and no wireframe section on these routes asks for local area content. No `DATA GAPS` warning is needed beyond this note.
- Step 5c: `carry-wireframe-briefs.ts` exit 0 for all 3 specs (sections, page_brief, `seo.h1`, section briefs).
- Step 5d: `carry-page-reviews.ts` exit 0. `sports-injury` carries 1 review (J.T., 5 stars). `homepage` and `privacy` carry `[]`.
- Step 2.8 legal source: `legal/privacy.md` absent, so `legal_source` and `privacy_context` are omitted and `privacy` is written as standard content.
- Step 2.6b canonical refusal and 2.6d render-ready labels: no violation. Display labels come from the page-plan `name` and the business record.

## Data gaps and open items

- O1. `wireframes/overrides.yaml` sets `service.prohibited_topics: [Dry needling]`, but `briefs/service.yaml` has no page brief and no prohibited topics. `carry-wireframe-briefs.ts` therefore wrote `page_brief.prohibited_topics: []` on `sports-injury`. The override is not in the spec. The business records never mention dry needling. Re-run wireframe assembly so the override reaches the briefs, then rerun prep for `sports-injury` in rewrite mode.
- O2. The spec contract has no field for service-record facts, hours, phone or email. Writers may not read the business folder. Facts were carried in these fields: `homepage` gets `inputs.services` (name plus verbatim service-record summary, the field `units/core-homepage` names). `sports-injury` gets `location_details` (address, phone, hours, service names). `privacy` gets `contact_phone` beside `contact_email`, because the `contact-us` brief requires phone and email and the contract lists only email. `contact_phone` is an addition to the legal-page field list.
- O3. Step 2.6c `client-gallery` framing is not emitted. No wireframe in this set has a `client-gallery` section, and a section key outside `inputs.sections` would add a section the writer brief forbids. Industry is not plumbing, hvac, electrical or roofing, so no `service-area-grid` block applies.
- O4. `internal_links` come from the IA hierarchy only, which carries no linking map. `homepage` links to `/services/sports-injury/` (section `services-overview`). `sports-injury` links to `/`. The other three services have no IA page, so `related-services` and `services-overview` name them without links.
- O5. `team/overview.md` records no aliases or affiliations. Both are `[]`. The OCS expansion comes from `business/info.md`.
- O6. `content_research_path` was not provided, so `inputs.content_research` is not written. No `facts/gbp-profiles.yaml`, so no `offices` (applies to custom-page and core-contact only).
- O7. Empty output directories created: `core-pages`, `legal-pages`, `service-pages`, `custom-pages`, `location-pages`.

## Approvals

- `neutral_draft_approval`: not needed. `no_customer_words_approval`: not needed.
