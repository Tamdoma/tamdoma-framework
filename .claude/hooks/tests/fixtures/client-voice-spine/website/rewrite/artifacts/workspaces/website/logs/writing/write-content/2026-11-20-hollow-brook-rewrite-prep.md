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

# Hollow Brook prep log (website-rewrite-prep-001)

Route: prep, full run (no rewrite, add or retire ids). Scope LOCAL, PLB, no ecommerce.

## Result

- 6 unit specs written: homepage (core-homepage), sports-injury, pelvic-floor, post-surgical-rehab (service-page), summit (location-page), contact (core-contact).
- `internal-links.yaml` written from the IA hierarchy.
- Manifest written with 6 pending units in 1 batch. `batch-lane.ts fit` passed (`batch=1 pages=3 size=76386`). Candidate published as `_batch-assignments.yaml`.
- Output directories created: core-pages, legal-pages, custom-pages, service-pages, location-pages.

## Step outcomes

- Step 0 voice: `brand/approved-copy.md` absent. Sources are `/.spec/shared/business/brand/voice.md` only. `neutral_draft_approval: null`.
- Step 0b customer words: `check-voc-research.ts` printed `usable`. `research_path` is `/.spec/shared/business/voc/research.md`. `no_customer_words_approval: null`.
- Step 4: `map-unit-types.ts` mapped all 6 page-plan entries, no `UNMAPPED_IA_PAGE`.
- Steps 2.6b, 2.6d: no canonical-entity enumerations, every primary-entity label comes from the stamped page plan name.
- Step 2.6c: not triggered (industry is physical therapy, not plumbing, hvac, electrical or roofing).
- Step 2.8, 2.9: no `legal/` records, no products. Nothing to emit.
- Step 5b: skipped. `facts/local.md` is missing, so no `area_facts` were allocated.
- Step 5c: `carry-wireframe-briefs.ts` carried sections, page brief, H1 and section briefs for all 6 specs. The `service` stem carries the operator prohibited topic "Dry needling".
- Step 5d: `carry-page-reviews.ts` ran. `customers/google-reviews-by-page.md` is absent, so every spec has `inputs.reviews: []`.
- Step 6.5: no unit type in the depth-field table, no gaps.

## DATA GAPS

- warning area_facts: facts/local.md missing, no area facts allocated.
- info homepage (core-homepage) `inputs.service_facts`: `services/vestibular-balance.md` is a service record but the IA has no page for it. Row carries `route: null`. The homepage services-overview brief asks for one paragraph per service page, so the writer decides whether to mention it.
- info team: `team/overview.md` gives no aliases or affiliations. Those keys are omitted.

## Additions outside the contract schema

The unit specs must carry everything the writer needs, and writers may not read business files. These briefs need record text that no contract field holds, so prep added the following fields. Each is verbatim from its record and names its source path.

- `inputs.business.phone` and `inputs.business.email` on every spec (`business/info.md`). Needed for CTA and `tel:` and `mailto:` links.
- `inputs.service_facts` on the three service specs and the homepage (`services/*.md`). Needed by `service-intro` and `services-overview`.
- `inputs.testimonials` on the homepage (`customers/testimonials.md`). Needed by the homepage `testimonials` section. These are not `inputs.reviews`, which stays reserved for the by-page review record.
- `inputs.location_details.parking`, `transit` on summit and contact, and `inputs.location_details.areas_served` (place, owner note, source path) on summit. Needed by `location-details` and `areas-served`. These stand in for folder-origin `area_facts` rows, which only the skipped Step 5b writes.
- `inputs.team.people[].notes` carries the source's short role note.
- `inputs.location_details.hours` on all service specs, taken from `business/info.md` (Mon-Thu 7:00-19:00, Fri 7:00-15:00, Sat 8:00-12:00).

## Open

- The rewrite fixture objective mentions a Saturday walk-in session and a return-to-run program. Neither is in the current records (`locations/summit/info.md`, `services/sports-injury.md`), so prep carries neither.
- The fixture records are marked "Never publish". Specs copy them as given.
