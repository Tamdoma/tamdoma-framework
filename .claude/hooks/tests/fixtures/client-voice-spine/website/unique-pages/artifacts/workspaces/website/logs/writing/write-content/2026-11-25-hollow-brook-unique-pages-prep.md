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

# write-content prep: hollow-brook (unique-pages)

Handoff: website-unique-pages-prep-001. Route: prep. Scope: LOCAL, PLB.

## Result

4 unit specs written, manifest initialized, `_batch-assignments.yaml` published after `batch-lane.ts fit` passed (`batch=1 pages=3 size=58258`, exit 0).

| unit_id | unit_type | route | batch |
|---|---|---|---|
| homepage | core-homepage | / | 1 / 0 |
| bed-bugs | service-page | /bed-bugs/ | 1 / 1 |
| new-providence-nj | service-page | /bed-bugs/new-providence-nj/ | 1 / 2 |
| chatham-nj | service-page | /bed-bugs/chatham-nj/ | 1 / 3 |

Unit types came from `map-unit-types.ts` (exit 0). Both SERVICE-LOCATION pages map to `service-page`. Sections, section briefs, page briefs and H1s came from `carry-wireframe-briefs.ts` (exit 0). Town pages carry `sibling_place.parent_route: /bed-bugs/` and a parent link.

## Step 0: voice sources

`approved-copy.md` does not exist. `voice_sources` is `["/.spec/shared/business/brand/voice.md"]`. `neutral_draft_approval: null` on every spec.

## Step 0b: customer words

`check-voc-research.ts` exited 1 with `FILE_MISSING` for `/.spec/shared/business/voc/research.md`. The handoff carries `no_customer_words_approval`, so every spec has `voc.research_path: null` and the approval copied verbatim: "operator, 2026-11-25, approved drafting without customer words for the website fixture run". Manifest `source_paths` hold the voice file only.

## Step 5b: area facts

Requested places came from the page brief `area`: New Providence for new-providence-nj and Chatham for chatham-nj. `service_entries` is `{}` because no `facts/local.md` entry has a service as its subject. The homepage and /bed-bugs/ page briefs carry no `area` or `office`, so they cover no place and get no `area_facts`.

```
ALLOCATED chatham-nj 3
ALLOCATED new-providence-nj 4
```

No `EXHAUSTED` or `UNRESEARCHED` lines.

## Step 5d: reviews

`carry-page-reviews.ts` exit 0: `REVIEWS homepage 0`, `REVIEWS bed-bugs 1`, `REVIEWS new-providence-nj 1`, `REVIEWS chatham-nj 0`.

## Decisions

- D1: Internal links. The IA has no link map. Links follow the IA tree: homepage to /bed-bugs/ (section `services-overview`), /bed-bugs/ to both town pages (section `service-area`), town pages to /bed-bugs/ (added by the carry script). `internal-links.yaml` lists the same five links.
- D2: `location_details` (Summit office address, phone, hours) is on all four specs. The homepage and town CTA sections need the phone, and writers cannot read business files. The /bed-bugs/ `office` and `hours` sections need all three.
- D3: Step 2.6c client-gallery framing was not emitted. No route's wireframe sections include `client-gallery`, the business records hold no gallery or project photos, and the canonical framing text claims real project photos from nearby customers, which no record supports. Component gap analysis downstream owns this decision.
- D4: `inputs.content_research: null`. No `content_research_path` was handed off. Consensus topics reach the writers through the section briefs only.
- D5: The homepage has `primary_service: null` per the template, `primary_location: Summit`.

## Data gaps (info, no halt)

- G1: /bed-bugs/ section `guarantee` requires "Treatment guarantee" and "Free re-treatment if bed bugs come back" (consensus source). No business record states a guarantee. The writer gets the general part only and names it under Open.
- G2: `facts/gbp-profiles.yaml` is absent, so no `inputs.offices` (only custom-page and core-contact units use it, and none exist here).
- G3: No legal pages, `team/overview.md` present, `privacy-context.yaml` not applicable.
- G4: Step 6.5 depth scan: none of the unit types are in the incident set. No gaps.

## Prep-failed units

None.

## Notes

- The pre-existing `_batch-assignments.candidate.yaml` held `batches: []`. It was replaced by the real candidate, then renamed to `_batch-assignments.yaml` after the fit check passed.
- `fit` reports `pages=3` for 4 units. Exit 0, so no regrouping was needed.
