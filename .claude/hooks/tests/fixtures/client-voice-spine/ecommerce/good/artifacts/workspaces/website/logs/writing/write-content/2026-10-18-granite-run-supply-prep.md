---
skill: write-content
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/camp-kitchen.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/cooler-tote.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/camp-kit.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Prep log: granite-run-supply (ecommerce-prep-001)

Route: prep only. Scope: ECOMMERCE. No pages written.

## Result

- 4 unit specs: 1 category-page (camp-kitchen), 3 product-page (pantry-pack, cooler-tote, camp-kit). All `status: pending`, `prep_run: ecommerce-prep-001`.
- Voice sources: `/.spec/shared/business/brand/voice.md` only. No `approved-copy.md` exists.
- Customer words: `check-voc-research.ts` returned `usable`. `voc.research_path` set on every spec.
- Purchase facts: copied verbatim from the three product records. `check-purchase-facts.ts` exit 0 for all three.
- Manifest: `/.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/manifest.yaml`, 4 units, 1 batch.
- Batch fit: `batch-lane.ts fit` exit 0 (`batch=1 pages=3 size=63535`). Candidate published as `_batch-assignments.yaml`. A stale placeholder candidate (`batches: []`) was replaced before the check.

## DATA GAPS

- info camp-kitchen (category-page) inputs.content_research: no data source available
- info pantry-pack (product-page) inputs.content_research: no data source available
- info cooler-tote (product-page) inputs.content_research: no data source available
- info camp-kit (product-page) inputs.content_research: no data source available

## Decisions

- `inputs.team` omitted: the ecommerce spec template has no team block and `team/overview.md` is required only for the in-scope content types, which exclude product and category pages. No `team/` folder exists.
- `category_hierarchy` holds only `["Camp Kitchen"]`. IA and catalog overview give one category level.
- Category spec carries one short per-product point (price, sale unit, key facts) copied from the product records, because category writers may not read product specs.
- Area facts (Step 5b) skipped: ecommerce scope, no `facts/local.md`.
- Core pages (homepage, about, contact) and legal pages are not in the IA inventory, so no specs were made. `core-pages/` and `legal-pages/` directories were created per the always-create rule.

## Source conflicts for writers

- pantry-pack: the record description says "Nine shelf-stable meals" and "two people eat well for four days". The supplier sale unit is a case of 24 pouches, and the brand voice bars quantity claims the spec sheet lacks. Both claims were left out of the spec. Owner should confirm.
- cooler-tote: the "two 2-litre bottles" and "four people" fit claims are not in the spec sheet and were left out.
- camp-kit: "cook set for four", "fits one plastic crate" and "the setup we cook on for a week" are not in the spec sheet and were left out.

## Approvals

- `neutral_draft_approval`: not needed, voice source exists.
- `no_customer_words_approval`: not needed, VOC research usable.
