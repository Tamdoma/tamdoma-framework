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

# write-content prep: hollow-brook (website-rewrite-prep-001)

Route: prep. Ran `prep/extract-unit-specs`, then `prep/init-manifest`. Scope LOCAL, PLB, no ecommerce.

## Result

UNIT SPECS GENERATED
- Total: 6 units. Prep run: website-rewrite-prep-001.
- core-homepage: 1 (homepage)
- service-page: 3 (sports-injury, pelvic-floor, post-surgical-rehab)
- location-page: 1 (summit)
- core-contact: 1 (contact)
- Files: six unit specs, `internal-links.yaml`, `_batch-assignments.yaml` (published) under `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/`.
- Manifest: `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`, 6 units pending, 1 batch.
- Output directories created: core-pages, legal-pages, custom-pages, service-pages, location-pages.

BATCH ASSIGNMENTS
- Total batches: 1 (6 units, limit 8 per batch). Batch 1: homepage, sports-injury, pelvic-floor, post-surgical-rehab, summit, contact.
- `batch-lane.ts fit` exit 0 (`batch=1 pages=3 size=73794`). Candidate renamed to `_batch-assignments.yaml`.

## Startup checks

- Voice (Step 0): `brand/approved-copy.md` does not exist. `voice_sources` = `/.spec/shared/business/brand/voice.md` only. No neutral-draft approval needed or used.
- Customer words (Step 0b): `check-voc-research.ts` returned `usable`. No no-customer-words approval needed or used.
- Unit mapping (Step 4): `map-unit-types.ts` exit 0, six pages, no unmapped IA rows. IDs and routes used verbatim from the script.
- Render-ready labels (Step 2.6d): every IA page name is an editorial label. No halt.
- Canonical entity enumeration (Step 2.6b): no spec carries city, county, or service-category arrays. No halt.
- Local-business framing (Step 2.6c): not triggered. The industry is physical therapy, not plumbing, hvac, electrical or roofing.
- `content_research_path` and `word_count_targets` were not provided. `content_research` and `target_word_count` are `null` in every spec.

## DATA GAPS

- warning area_facts: `facts/local.md` missing, no area facts allocated (Step 5b skipped). Affects `summit` (`areas-served` section) most. The location writer has no area rows, so it has no sourced text on nearby towns. `locations/summit/geo-areas.md` lists five places with owner notes, but the contract forbids the writer from reading it and only `facts/local.md` feeds `area_facts`. Run the `write-research-voc` local route to create `facts/local.md`, then re-run prep for `summit` (rewrite mode).
- info `homepage` `inputs.content_research`: null, no source provided.

## Decisions

- Homepage `sections`: set to the HOME wireframe list (`hero`, `what-makes-us-different`, `services-overview`, `testimonials`, `cta`) instead of `null`. Reason: Step 2.6 and Step 3 make wireframes the single section authority, and the existing homepage composition map uses these exact section ids as `content_source`. `kit/contracts.md` and `units/core-homepage.md` say `null` for homepage, and `check-writing-pages.ts` accepts either. If the owner of the contract wants `null`, change the homepage spec to `sections: null`.
- Fields beyond the contract tables, added because writers may not read business files (spec-first rule) and the wireframes require this data:
  - all non-contact specs: `inputs.business.phone`, `inputs.business.email` (for `tel:` and `mailto:` CTA links).
  - service specs: `service_facts` (verbatim facts from the service record) and `service_record_path` (provenance).
  - homepage: `services` (verbatim facts for the three IA service pages), `testimonials` (verbatim, with attribution), `business.year_founded`.
  - location spec: `location_details.parking` and `location_details.transit`.
  - contact spec: `phone`, `email`, `address`, `hours`, `parking` (the field names `units/core-contact.md` lists, plus `parking` for the `visit-info` section).
- `primary_location`: `Summit` on the location page (IA page name, becomes the H1). `Summit, NJ` on the other units (business records).
- Vestibular and balance therapy has a service record and is listed in `location_details.services`, but the IA has no page for it. It is not in the homepage `services` block or any internal link.
- USPs restated from `business/info.md` (owner's words, intake call 2026-09-30), kept to what the source says.
- Team: Dana Kessler, Maya Ortiz, Sam Whitfield from `team/overview.md`. `OCS` expanded from `business/info.md`. No affiliations exist in the records, so `affiliations` is `[]`.
- Internal links come from the IA page list: homepage links to all five other pages, service pages to `summit` and `contact`, `summit` to the three services and `contact`, `contact` to `summit`.
- Existing extraction manifest (`.temp/website-inputs/rewrite/site/manifest.yaml`) names service units `services-<slug>`. The mapping script's ids are `<slug>` (for example `sports-injury`). Not changed here, flagged for the extraction phase.
