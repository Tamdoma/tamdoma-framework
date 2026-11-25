---
skill: write-content
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/bed-bugs.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/new-providence-nj.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/chatham-nj.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Prep: hollow-brook unique-pages

Handoff: website-unique-pages-prep-001. Route: prep (extract-unit-specs, then init-manifest).

## Result

- 4 unit specs written (homepage, bed-bugs, new-providence-nj, chatham-nj), all `status: pending`, `prep_run: website-unique-pages-prep-001`.
- Manifest initialized: 4 units, 1 batch, all pending.
- `batch-lane.ts fit` passed (`batch=1 pages=3 size=59167`). Candidate published as `_batch-assignments.yaml`.

## Inputs resolved

- Voice (Step 0): `approved-copy.md` does not exist. `inputs.voice.sources` is `[/.spec/shared/business/brand/voice.md]`, `neutral_draft_approval: null`.
- Customer words (Step 0b): `voc/research.md` missing (`FILE_MISSING`). Continued under the handoff approval: "operator, 2026-11-25, approved drafting without customer words for the website fixture run". Every spec has `voc.research_path: null` and that approval string. Manifest `source_paths` hold the voice file only.
- Unit types (map-unit-types.ts): HOME -> core-homepage, SERVICE -> service-page, SERVICE-LOCATION (both towns) -> service-page.
- Area facts (Step 5b): towns only. new-providence-nj got 4 research rows, chatham-nj got 3. No `UNRESEARCHED` or `EXHAUSTED` lines. homepage and bed-bugs have no `area` in their page brief, so they are not area-using.
- Reviews (Step 5d): bed-bugs 1 (R.K.), new-providence-nj 1 (D.M.), homepage 0, chatham-nj 0.
- Town marks (Step 5c): both town specs carry `sibling_place.parent_route: /bed-bugs/` and a parent link to `/bed-bugs/`.
- Step 2.6b, 2.6d, 6.5 scans: no violations, no depth-data gaps. `facts/gbp-profiles.yaml` is absent and no custom-page or core-contact unit exists, so `inputs.offices` is omitted.

## Findings for the operator

1. Owner notes do not reach the town specs. `locations/summit/geo-areas.md` holds "many calls from apartment buildings" (New Providence) and "older single-family houses" (Chatham). The allocator only emits a `folder` row when a place has no research row left. Both towns have research rows, so neither spec carries the owner text. The `local-intro` brief topic "Bed bug calls from homes in <town>" (source `locations/summit/geo-areas.md`) therefore has no record in either spec. Writers will have to name it under Open. I did not hand-edit `area_facts`.
2. `guarantee` on bed-bugs: the brief topics are consensus-only ("Treatment guarantee", "Free re-treatment"). No business record states a guarantee. Writers must keep it general and name it under Open.
3. `client-gallery` framing (Step 2.6c) is emitted on all four specs under `sections.client-gallery` because the business is PLB and the IA has a SERVICE page. It is not in `inputs.sections`, so writers do not write it. Variants: homepage, service-detail (bed-bugs), geo-page (towns). The homepage variant omits the template `cta.href` (`/contact`) because `/contact` is not an IA route. No gallery or project-photo records exist in the business folder. The service-area-grid block is not emitted (industry is not plumbing, hvac, electrical or roofing).
4. `primary_location` for bed-bugs and homepage is "Summit, NJ", copied from the IA, meta-mapping and business record wording. The towns use the page-plan `area` label ("New Providence", "Chatham"). `primary_service` is "Bed Bug Control" (IA page name); null on the homepage.
5. `_batch-assignments.candidate.yaml` already existed as a stub (`batches: []`). It was replaced by the real candidate before fit.
6. Service-area section on bed-bugs has no entity array in the spec (canonical-source rule). The two town links carry `section: service-area` so writers get the town names through `internal_links`.
