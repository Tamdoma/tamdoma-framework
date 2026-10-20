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

# Hollow Brook prep log

Handoff: website-happy-prep-001. Route: prep. Scope: LOCAL (PLB). Run date: 2026-10-20.

## Result

6 unit specs written, manifest initialized, batch assignments published after `batch-lane.ts fit` passed.

| unit_id | unit_type | route | sections |
|---|---|---|---|
| homepage | core-homepage | / | wireframe HOME (5) |
| sports-injury | service-page | /services/sports-injury/ | wireframe SERVICE (5) |
| summit | location-page | /locations/summit/ | wireframe LOCATION (4) |
| services | custom-page | /services/ | null (fixed outline), has_child_pages true |
| new-patients | custom-page | /new-patients/ | null (fixed outline), has_child_pages false |
| contact | core-contact | /contact/ | wireframe CONTACT (3) |

Unit types came from `map-unit-types.ts` (exit 0, no unmapped IA rows). Every spec carries `prep_run: website-happy-prep-001` and `content_origin: authored`.

Batching: 6 units, `units_per_agent_per_round` 8, so 1 batch holding all six in IA order. `fit` printed `batch=1 pages=3 size=82956` (exit 0). The candidate was renamed to `_batch-assignments.yaml`. Manifest `sync` reports 6 pending.

## Gate steps

- Step 0 voice: `approved-copy.md` absent. `voice_sources` = `/.spec/shared/business/brand/voice.md` (from `brand_voice_path`). No neutral-draft approval needed.
- Step 0b customer words: `check-voc-research.ts` printed `usable`. `voc.research_path` = `/.spec/shared/business/voc/research.md`, approval null. Research holds only `competitor` and `market` quotes, none from Hollow Brook (stated in the file).
- Step 2 team: `team/overview.md` present. `inputs.team` emitted on every spec.
- Step 2.6b canonical entities: no IA-owned entity arrays in any spec. Service and place data sit in free text or under `location_details.*`.
- Step 2.6c: skipped. Industry is physical therapy, not a listed trigger industry.
- Step 2.6d render-ready labels: IA Page Name supplies `Sports Injury Rehabilitation`, `Summit`, `Services` and `Patient Resources`. None is a route segment or unit id. No halt.
- Step 2.8 legal: no legal pages in the IA. Nothing to read.
- Step 6.5 depth gaps: no unit type in the incident set. No gaps.

## DATA GAPS

- warning area_facts: `facts/local.md` missing, no area facts allocated. Step 5b skipped. The `summit` location spec carries the owner's five nearby towns as plain strings in `location_details.areas_served` (from `locations/summit/geo-areas.md`), not as `area_facts` rows.
- info summit (location-page) `inputs.primary_location`: the IA Page Name is only `Summit`, so the H1 will be that bare label. Other specs use `Summit, NJ` from the business address.
- info homepage, sports-injury, services, new-patients: the IA has one service page, but the business records list four services. The full list sits in `inputs.business.service_summary` as free text. Writers must link only to IA routes in `internal_links`.

## Decisions and findings for the operator

- D1. Homepage `inputs.sections` uses the HOME wireframe list, not null. Reason: `extract-unit-specs` Step 2.6 and Step 3 make the wireframe the single section authority, a HOME wireframe exists, and `check-writing-pages.ts` `readSpec` throws unless `inputs.sections` is a string array. `kit/contracts.md` and `units/core-homepage.md` say null for the homepage with a hardcoded outline that differs from the wireframe (no testimonials section).
- F1. Both `custom-page` specs carry `sections: null` as the prep contract requires. `check-writing-pages.ts` `readSpec` (line 316) throws `unit spec has no string sections list` on null, so the `writing` verify route will fail on these two units. The fixed outline (hero, intro, overview when `has_child_pages`, body, cta) is not expressible in the spec. This needs a framework decision, not a prep fix.
- F2. Spec fields beyond the documented lists, all copied from business records: `audience`, `testimonials` (homepage, the three quotes verbatim with attribution), `service_description` (sports-injury), `business.service_summary`, `business.insurance` facts folded into `usps`, `location_details.parking`, `transit`, `areas_served`, and top-level `parking` and `transit` on contact. Writers cannot read the business folder, so the wireframe sections for testimonials, parking, transit and areas served would otherwise have no source.
- F3. The contact spec holds `phone`, `email`, `address`, `hours` at top level, as `units/core-contact.md` lists them. The older composition-spine fixture holds them under `business`. This run also repeats phone, email and hours under `business` on every spec.
- F4. Tool and file reads used: IA, meta-mapping, four wireframes, all files under `/.spec/shared/business/` (incl. voc/research.md), the prep subroutines and unit subroutines for the five unit types. No wireframe or business reads were skipped.
- F5. Specs were generated by a throwaway Bun script using `js-yaml` so quoting stays valid. The script was deleted after the run.
