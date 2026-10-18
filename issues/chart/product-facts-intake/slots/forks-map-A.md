# Fork map A: product-facts-intake

Repo at origin/main e8668e9fc. Reading delegated to Explore (Haiku), spot-checked lines cited.

## Stock and flows
- Stock: per-product markdown at `/.spec/shared/business/products/sample-products/<slug>.md`, described only as "price, specs, images" (`.claude/workspaces/website/blueprints/ecommerce-website.md:610-611`).
- Inflow: Phase 1 info-gathering is manual. The operator or the main-session agent fills the files (`:636-645`). Its required list asks for "Sample product data (at least 2-3 products per department)" with no per-product fact list (`:653-662`). The validation step checks only that files exist (`:645`).
- Outflow: extract-unit-specs maps the record into fixed product fields: name, category, brief, features, specifications, price (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:603-611`). The product-page writer requires those six and has optional variants, usage, cross-sell (`subroutines/units/product-page.md:118-129`, `:146-160`). The writer states only what records hold (`libraries/writer-brief.md:27`).
- Existing null convention: `null` means no source data, `[]` or blank means consulted and empty (`extract-unit-specs.md:601`).

## Wrong target
The balancing loop (intake check, then copy review) targets file presence and copy quality, not "every fact a buyer needs to purchase is recorded". Missing facts surface only after launch through client correction (#205 Urgency). The loop runs on the wrong sensor: the client.

## Q-shape
Leaning: one `purchase_facts` block per product record with three named facts: units per sale unit, storage and handling, and bundle items that ship separately with timing. Each holds a value or `not applicable`. Absent means unknown. The info-gathering required list names the block. extract-unit-specs carries it to a new required product-page input, and the writer states every value that is not `not applicable`.
- Required schema fields alone: forces junk values on single, shelf-stable, non-bundle products.
- Guided questions only: no record, so nothing downstream can check it.

## Q-sensor
Leaning: the checkpoint at info-gathering refuses when any product record lacks one of the three facts (unknown), and the product-page writer's required-field check refuses a unit spec missing the block. No new copy verifier.

## Q-existing
Existing stores are not migrated. A rebuild runs the same intake.

## Pitfalls
- "Sample product data" wording suggests partial catalogs. Whether all products or samples get the block needs B's read of the catalog route.
