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

# Write Content Prep: granite-run-supply

Route: prep (handoff ecommerce-prep-001). Scope: ECOMMERCE. 4 units: 1 category-page, 3 product-page.

## Steps

- Voice (Step 0): sources = `brand/voice.md` only. `brand/approved-copy.md` does not exist. No neutral draft approval needed.
- Customer words (Step 0b): `check-voc-research.ts` printed `usable`. `voc/research.md` is in every spec and in `source_paths` after voice.
- Purchase facts (Step 2.9): all three product records are complete. `check-purchase-facts.ts` exit 0 for pantry-pack, cooler-tote, camp-kit.
- Batch fit (init-manifest 4.5): `batch-lane.ts fit ... write-batch` exit 0 (`batch=1 pages=3 size=63535`). Candidate published as `_batch-assignments.yaml`: 1 batch, 4 units.
- `team/overview.md` is absent. Not required: product and category pages are not in the in-scope content types for the team HALT, and the ecommerce spec template carries no `inputs.team`.

## Data gaps

- info camp-kitchen (category-page) inputs.content_research: null, no content research provided.
- info pantry-pack, cooler-tote, camp-kit (product-page) inputs.content_research: null, no content research provided.
- Record conflict, pantry-pack: record description says "Nine shelf-stable meals ... two people eat well for four days"; `purchase_facts.sale_quantity` (supplier spec sheet 2026-09) says case of 24 pouches. Voice file forbids quantity claims the supplier spec sheet does not carry. Meal count, serving count and trip length are left out of `product_description_brief`, and `source.notes` tells the writer not to state them. Owner should reconcile the record.
- category-page `category_hierarchy` has one level (`["Camp Kitchen"]`): no parent category in IA or catalog-overview.
- IA has no explicit link map. `internal-links.yaml` follows the wireframe contracts: category-to-each-product, each product back to the category.
