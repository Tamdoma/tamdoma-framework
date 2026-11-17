---
skill: write-content
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/plumbing-repair.yaml
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/drain-cleaning.yaml
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/water-heaters.yaml
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/leak-detection.yaml
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/sewer-repair.yaml
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/about.yaml
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/privacy.yaml
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/internal-links.yaml
  - /.spec/workspaces/spine/context/writing/spine/unit-specs/_batch-assignments.yaml
  - /.temp/composition-spine-3255017/content/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Write Content prep log: spine-writer-001

Route: prep (extract-unit-specs, then init-manifest). Scope LOCAL, business type SAB.

## Voice and customer words

- Voice sources: `/.spec/shared/business/brand/voice.md` only. `brand/approved-copy.md` does not exist.
- Customer words: `voc/research.md` is missing (`FILE_MISSING`). Continued under the handoff approval: "operator, 2026-11-17, approved drafting without customer words for the composition-spine fixture run". Every spec has `voc.research_path: null` and carries that approval.

## Units (7, one batch)

| unit_id | unit_type | route |
|---|---|---|
| plumbing-repair | service-page | /plumbing-repair/ |
| drain-cleaning | service-page | /drain-cleaning/ |
| water-heaters | service-page | /water-heaters/ |
| leak-detection | service-page | /leak-detection/ |
| sewer-repair | service-page | /sewer-repair/ |
| about | core-about | /about/ |
| privacy | legal-page | /privacy/ |

Unit types came from `map-unit-types.ts` (exit 0, no unmapped IA rows). Wireframe sections, page briefs and the meta-mapping H1 were carried by `carry-wireframe-briefs.ts` (exit 0). `batch-lane.ts fit` passed (`batch=1 pages=3 size=64524`), and the candidate was published as `_batch-assignments.yaml`.

## Decisions

- D1: `internal_links: []` on every spec and `links: []` in `internal-links.yaml`. The IA has no internal linking map and no location pages, so no link is invented.
- D2: `primary_location: "Fairbrook"` on service pages, from the business address, the service area record and the meta-mapping H1s.
- D3: Service pages carry `inputs.service_record`, the unit's own line from `business/info.md#Services`, so writers need no business-folder read.
- D4: Business contact fields (phone, email, hours, service area) sit in `inputs.business` for the CTA and hero briefs. The full service list is not carried, to avoid duplicating IA-owned entities.
- D5: USPs restated as customer benefits from `business/info.md#USPs` without adding claims.
- D6: Privacy has no `legal/privacy.md` source and no `legal/privacy-context.yaml`. The unit proceeds as standard content, with no `legal_source` or `privacy_context`.

## DATA GAPS

- warning: `area_facts: facts/local.md missing, no area facts allocated` (Step 5b skipped). No wireframe section asks for local area content, so no unit is area-using.
- info: `content_research_path` not provided. Service specs carry `content_research: null`.

## AREA FACTS

None allocated.

## PREP-FAILED UNITS

None.

## Open

- `check-voc-research` could not run on a research file. Customer words stay absent until `voc/research.md` exists.
