---
skill: write-content
result: DONE
coverage: complete
units: []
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

# Prep log: granite-run-supply

Handoff: ecommerce-prep-001. Scope: ECOMMERCE. Route: prep.

## Result

4 unit specs, internal links map, manifest and published batch assignments written. `batch-lane.ts fit` exit 0 (`batch=1 pages=3 size=62330`), so `_batch-assignments.candidate.yaml` was renamed to `_batch-assignments.yaml`.

By type: category-page 1, product-page 3. One batch of 4 units.

## Voice and customer words

- Voice sources: `/.spec/shared/business/brand/voice.md` only. `brand/approved-copy.md` does not exist. No neutral draft approval needed.
- Customer words: `check-voc-research.ts` returned `usable`. Every spec points at `/.spec/shared/business/voc/research.md`. No no-customer-words approval needed.

## Skipped steps

- Step 2.6c (local framing), Step 2.8 (legal sources), Step 5b (area facts): not applicable. No local scope, no legal pages, no `facts/local.md`.
- `team/overview.md`: absent. Not required, because category and product pages are not in the in-scope content types for the team check. No `inputs.team` emitted.
- Step 2.6b: no canonical entity enumeration fields in any spec.
- Step 2.6d: all display labels come from IA page names (Camp Kitchen, Pantry Pack, Cooler Tote, Camp Kitchen Kit).
- No `content_research_path` or word count targets were handed off. `content_research` and `target_word_count` are null.

## DATA GAPS

- info camp-kitchen (category-page) inputs.content_research: no source available.
- info pantry-pack, cooler-tote, camp-kit (product-page) inputs.content_research: no source available.
- warning pantry-pack (product-page) inputs.purchase_facts.sale_quantity: the product record omits this key, though `catalog-overview.md` says every record carries all three. Set to null. The sale unit (case of 24 pouches) is carried in `product_features` and `product_specifications`.
- warning pantry-pack (product-page) inputs.product_description_brief: record says "nine shelf-stable meals" and "two people eat well for four days". Both are quantity claims the spec sheet does not carry, and they conflict with "a case of 24 pouches". Left out. Owner decision needed.
- warning cooler-tote (product-page) inputs.product_description_brief: record's "two 2-litre bottles upright plus a small lidded box, or a full day of prepped ingredients for four people" is a capacity claim the spec sheet does not carry (it carries 28 litres). Left out. Owner decision needed.
- warning camp-kit (product-page) inputs.product_description_brief: record's "cook set for four", "fit one plastic crate", "folds to the length of the crate" and "cook on for a week" are capacity or size claims the spec sheet does not carry. Left out. Owner decision needed.

## Notes

- `inputs.purchase_facts` is not in the contract field list. It is the product record's own block, copied as is so writers can state known facts and stay silent on `not_applicable` ones without reading the product record.
- `camp-kitchen` category_hierarchy is `["Camp Kitchen"]`: `catalog-overview.md` lists it as the only top-level category.
- Category `product-guide` facts are carried in `category_description_points` (one point per product) because the category spec has no product list field.
- Output directories created: `core-pages/`, `legal-pages/`, `category-pages/`, `product-pages/`.
