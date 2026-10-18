# Brief: purchase-facts

## What
Each per-product record gains a `purchase_facts` frontmatter block: `sale_quantity`, `storage_handling` and `bundle_fulfilment`, each known (value plus source) or `not_applicable` (with reason). Info-gathering asks for them for every product the run will write. Prep stops a product with an absent fact or no record, carries the block and its record reference into the unit spec, and one shared validator checks spec against record. The product writer requires the block. The website copy-review lane checks each known fact reaches visible copy. The blueprint documents a source-first update for finished stores (A,B).

## Why
Intake lists samples and "price, specs, images", not purchase facts (`.claude/workspaces/website/blueprints/ecommerce-website.md:612-613`, `:655-664`). Prep copies only generic fields (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:603-611`), and the writer reads only its unit spec (`subroutines/units/product-page.md:73-99`). The deterministic page check ignores product inputs (`.claude/skills/test-verify/scripts/check-writing-pages.ts:314-324`), so the client was the only sensor (#205).

## Done-criteria
1. Info-gathering names the three facts and requires them for every product page the run authors or revises, not only samples.
2. Prep stops a product in scope whose record is missing or lacks a fact, naming product, fact and question. A `not_applicable` fact with a reason passes, and a single item records quantity one.
3. The unit spec carries the block and the record reference. The validator refuses a spec that drops or changes a record fact.
4. Known facts appear in the visible product copy before METADATA, in the writer's own words.
5. Copy review flags a page that omits or contradicts a known fact, and passes a page stating it in different words.
6. The blueprint states the source-first update for a finished store.
7. Real runs at this leaf's head, recorded with revision, date and command: one full prep, writer and review chain showing criteria 4 and 5's good case, prep-only runs on the missing-record and missing-fact variants showing criterion 2, and review runs on the planted pages showing criterion 5 (B F1). Criterion 3 is shown by the validator on direct inputs.
8. Normal verification replays the recorded product chain through its real local consumers, fails on missing or inconsistent required evidence, and needs no live model at merge (B F2).
