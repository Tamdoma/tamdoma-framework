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

Route: prep. Ran `prep/extract-unit-specs`, then `prep/init-manifest`. No pages written.

## Result

- 4 unit specs: 1 category-page (camp-kitchen), 3 product-page (pantry-pack, cooler-tote, camp-kit).
- Manifest at `/.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/manifest.yaml`, 4 units pending, 1 batch.
- `batch-lane.ts fit` passed (exit 0, `batch=1 pages=3 size=62330`). The candidate was renamed to `_batch-assignments.yaml` and is now immutable.
- `internal-links.yaml` written: category links to each product; each product links to the category and the two other products (3 links per product page).

## Gates

- Voice (Step 0): `brand/approved-copy.md` absent. Sources = `brand/voice.md` only (owner-approved 2026-10-01). No neutral-draft approval needed.
- Customer words (Step 0b): `check-voc-research.ts` returned `usable`. `voc/research.md` is in every spec and in each manifest row's `source_paths` after the voice file.
- Display labels (Step 2.6d): IA page names are render-ready for all 4 units. No `RENDER_READY_SOURCE_VIOLATION`.
- Canonical entity refusal (Step 2.6b): no IA-owned entity arrays in any spec.
- Team: `team/overview.md` is absent. Not a halt, because `MISSING_BUSINESS_DATA: team` applies only to homepage, about, service, location, solution, industry, case-study and resource pages. This run has category and product pages only. Ecommerce spec template has no `team` block.
- Legal and area facts: no legal pages in the IA; `facts/local.md` not applicable to ecommerce scope. Step 5b skipped.

## Spec decisions

- Sections come from wireframes: category `hero, category-intro, product-guide, cta`; product `product-title, product-description, specifications, cta`.
- `purchase_facts` (sale quantity, storage and handling, bundle fulfilment, with state, value, source or reason) is copied verbatim from each product record into the spec as an extra `inputs.purchase_facts` block. Writers cannot read the business folder, and the contract template has no field for these. A `shipping` line is also carried (parcel count from the record's Price section).
- Category spec carries `product_grid_guidance` (name, route, price, one-line summary per product) so the `product-guide` section has product facts without a cross-unit read.
- Product prices use the record's price text (`USD 96.00 per case`, `USD 148.00`, `USD 329.00 for the bundle`).
- `category_hierarchy` is `["Camp Kitchen"]` because the IA has no root or parent category.
- `content_origin: authored` and `prep_run: ecommerce-prep-001` on every spec.

## Data gaps (info and warning)

- warning pantry-pack: the record's narrative says "Nine shelf-stable meals ... two people eat well for four days" with pouch-type counts. The supplier-sourced sale unit is a case of 24 pouches. These conflict, and the voice file bars quantity words the supplier sheet does not carry. The meal-count and serving claims were withheld from writer-facing fields. Owner must clarify before any meal or serving claim is written.
- warning cooler-tote: the narrative load claims ("two 2-litre bottles upright plus a small lidded box", "a full day of prepped ingredients for four people", "holds a day of chilled food") are not on the spec list and not sourced to the supplier sheet. Withheld. Only "28 litres" is carried.
- warning cooler-tote: "ice keeps overnight in a car in summer" and "not a three-day cooler" come from the owner's record, not the supplier sheet. Kept because the owner's voice names the limit. The only supplier-sourced storage fact is "store at 4-8 °C"; no record says what it applies to. The customer question "can it sit in the car overnight?" is not answered by any record. Flagged in `source.notes` of the spec.
- warning camp-kit: "cook set for four", "the setup we cook on for a week", "sized to fit one plastic crate" withheld (no sourced serving count or crate size).
- info all units: `content_research` is null (no `_content-research.yaml` supplied).
- info wireframe spec lists: wireframe asks for material, size, weight and capacity. Records carry only part of that set per product (for example pantry-pack has no size, camp-kit has no overall size or capacity). Nothing was invented. The camp-kit table size (60 x 40 cm) sits in features only.
- info IA has no homepage, about, contact or legal pages, so product and category pages carry no link to `/`.

## Directories created

`core-pages/`, `legal-pages/`, `category-pages/`, `product-pages/`, `buying-guides/`, `comparison-pages/`, `commerce-functional/` under the deliverable dir.
