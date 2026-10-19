---
skill: write-content
result: DONE
coverage: complete
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
inventory:
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/camp-kitchen.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/cooler-tote.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/camp-kit.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/manifest.yaml
---

# Write Content Prep: granite-run-supply

Handoff: ecommerce-prep-001. Scope: ECOMMERCE. Route: prep (extract-unit-specs, then init-manifest).

## Result

4 unit specs written (1 category-page, 3 product-page), 1 batch, manifest initialized with all units pending. `batch-lane.ts fit` passed (`batch=1 pages=3 size=62330`) and the candidate was published as `_batch-assignments.yaml`.

## Step 0 and 0b

- Voice sources: `/.spec/shared/business/brand/voice.md` only. No `brand/approved-copy.md` exists. No neutral draft approval needed.
- Customer words: `check-voc-research.ts` returned `usable`. `inputs.voc.research_path` is `/.spec/shared/business/voc/research.md`. No no-customer-words approval needed.

## Steps not applicable

- Team overview: not read. Product and category pages are outside the in-scope content types that require `team/overview.md`, and the ecommerce spec template has no team block.
- Legal sources (2.8), local framing (2.6c), area facts (5b): no legal pages, not local scope, no `facts/local.md`.
- Canonical entity check (2.6b): no IA-owned entity arrays in any spec.
- Render-ready labels (2.6d): IA page names and product record names supply every `product_name`, `product_category` and `category_name`.

## Decisions

- `purchase_facts` from each product record is copied verbatim into `inputs.purchase_facts`, and the shipping line into `inputs.product_shipping`, because writers may not read the product records.
- The category spec carries per-product facts as `category_description_points` text. Product routes live in `internal_links` only.
- `category_hierarchy` holds `["Camp Kitchen"]` because the IA has no parent or root for it.
- Each product page links to the category plus the two sibling products (3 links). The category page links to all three products.

## Data gaps

- info: all four units have `content_research: null` (no `content_research_path` in the handoff) and `target_word_count: null`.
- warning, pantry-pack: the product record says "nine shelf-stable meals", "two people ... four days" and gives per-kind pouch counts. The supplier spec sheet carries only "case of 24 pouches", and the brand voice bars quantity claims the sheet lacks. Left out of the spec. Owner should confirm.
- warning, cooler-tote: the record gives bottle counts and "a full day of prepped ingredients for four people". The spec sheet carries only 28 litres and the 4-8 °C storage note. Left out. The "ice keeps overnight in a car" and "not a three-day cooler" lines are kept as owner record text with no spec sheet source.
- info, camp-kit: the record's "fits one plastic crate" claim has no spec-sheet measure. Left out.

## Cleanup

Removed the empty output directories for buying guides, comparison pages and commerce-functional pages. Only `core-pages/`, `legal-pages/`, `product-pages/` and `category-pages/` remain.
