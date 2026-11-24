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

# Prep log: hollow-brook

Route: prep (extract-unit-specs, then init-manifest). Prep run id: website-spec-sections-prep-001.

## Result

3 unit specs (core-homepage 1, service-page 1, legal-page 1), 1 batch, manifest initialized with all units pending. `batch-lane.ts fit` passed (`batch=1 pages=3 size=61740`) and the candidate was published as `_batch-assignments.yaml`.

## Steps

- Step 0 voice: sources = `brand/voice.md` only (no `approved-copy.md`). No neutral-draft approval needed.
- Step 0b customer words: `check-voc-research.ts` returned `usable`. `voc.research_path` set on every spec.
- Step 4 `map-unit-types.ts`: homepage (core-homepage), sports-injury (service-page), privacy (legal-page).
- Steps 5c and 5d ran clean. Sections, page briefs and H1 came from the scripts. `inputs.reviews` is `[]` on all specs (no `google-reviews-by-page.md`).
- Step 5b skipped: `facts/local.md` is missing. No section brief asks for local area content, so no unit is area-using.
- Step 2.8: no `legal/privacy.md` and no `privacy-context.yaml`, so privacy is standard content with no `legal_source` or `privacy_context`.
- Office phones: `facts/gbp-profiles.yaml` is absent, so `inputs.offices` is omitted.

## Data gaps

- F1 warning: `area_facts`: `facts/local.md` missing, no area facts allocated.
- F2 warning, upstream: `wireframes/overrides.yaml` lists `Dry needling` under `service.prohibited_topics`, but the joined route view for `/services/sports-injury/` has `page_brief: null`. `inputs.page_brief.prohibited_topics` is therefore `[]` on `sports-injury`. Prep does not parse wireframe files, so I did not hand-add it. The wireframe finalize step has to carry the override into the page brief, then prep step 5c reruns. No business record mentions dry needling, so a writer has no source for it either.
- F3 info: the `testimonials` section on `sports-injury` asks for a sourced patient quote, but `inputs.reviews` is `[]` and the contract has no spec field for `customers/testimonials.md`. The writer cannot quote it. Under the writer brief it will quote none and name this under Open.
- F4 info: `inputs.team` lists all three people from `team/overview.md`. No affiliations are recorded, so `affiliations` is `[]`.
- F5 info: Step 2.6c `client-gallery` framing was not emitted. No route's wireframe sections include `client-gallery`, and the wireframe is the only authority for section ids, so adding it would add a section the writer brief forbids.
- F6 info: `legal-page` spec carries `contact_phone` beside `contact_email` because the `contact-us` brief requires phone and email and the writer cannot read `business/info.md`.

## Notes

- `internal_links`: homepage links to `/services/sports-injury/` (IA hierarchy plus the `services-overview` brief). The other two specs have `[]` because the IA gives no further link map.
- `inputs.seo.h1` and section briefs were written by `carry-wireframe-briefs.ts`, never by hand.
- USPs were restated from `business/info.md` owner words without added claims.
