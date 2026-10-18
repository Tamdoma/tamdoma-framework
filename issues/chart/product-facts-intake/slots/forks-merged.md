# Merged fork map: product-facts-intake

Sources: [forks-map-A.md](forks-map-A.md), [forks-map-B.md](forks-map-B.md). Repo at origin/main e8668e9fc.

## System
- Stock: per-product Markdown at `/.spec/shared/business/products/sample-products/<slug>.md`, "price, specs, images" (`ecommerce-website.md:610-611`). No typed purchase-fact field anywhere (A,B).
- Inflow: manual info-gathering. Required list names samples, 2-3 per department, and store-wide shipping policy, not the three facts (`:637-658`). Validation checks file presence (`:645`), and the next phase asks for at least one sample (`:1224-1227`) (A,B).
- Outflow: prep copies generic product fields into the unit spec (`extract-unit-specs.md:183`, `:603-611`). The writer reads only its unit spec, never the catalog (`product-page.md:73-99`), and writes only what records hold (`writer-brief.md:27`) (A,B).
- Wrong sensor: `check-writing-pages.ts` reads only `content_origin` and `inputs.sections` (`:116-126`). B P1 showed it passes a page missing count and care facts. The copy reviewer reads records but its fact list omits purchase facts (`write-review-copy/subroutines/lanes/website.md:25`). The client is today's only sensor (A,B).
- Wrong target: intake admits samples, not every product the run writes (B F3, A pitfall).

## Forks
- Q-shape: a `purchase_facts` block in the existing per-product record (structured frontmatter), with `sale_quantity`, `storage_handling` and `bundle_fulfilment`. Each is known (value plus source) or not applicable (with reason). Intake asks guided questions to fill them (A,B; O4 from B).
- Q-unknown: absent or unresolved means unknown, never not applicable. A single item is a known quantity of one (B A1). Shelf-stable does not prove "no handling" (B A2).
  - A: absent alone marks unknown, no third stored state.
  - B: an explicit `unknown` state naming the open question.
- Q-census: every product page the run authors or revises, from the inventory prep already iterates (`extract-unit-specs.md:319-321`), not the samples (B Q1, A).
- Q-sensor (B T1-T3, A narrower):
  1. Prep is the admission point: a product in scope with an unknown fact, or without a record, stops that product's writing, naming product, fact and question.
  2. Prep carries the block into the unit spec with the record reference, and a shared validator checks the spec matches the record.
  3. The existing website copy-review lane checks each known fact reaches visible copy before METADATA, by meaning, not wording.
  4. A's info-gathering checkpoint refusal is folded into 1, because prep sees the real census.
- Q-existing: no backfill. The procedure documents a source-first update for finished stores through the existing selected-page rewrite (`parallel.md:99-107`). Face Med repair is separate work (A,B).

## Off route
- Face Med Store adoption, once its consumer checkout and sources are named (B Q4).

## Proposed leaves
1. purchase-facts (#205): intake guidance, record block, prep transport and admission, writer requirement, review lane check (B L1, A).

## Proof
- Real: one intake-record → prep → product writer → copy review run with source-backed inputs, artifacts kept (B P2). Labelled variations: single item, non-bundle, unknown count, fact dropped in prep, page omission, changed quantity, lost bundle timing.
- Open: which existing machinery launches that prep, writer and review chain, and its recorded launch probe.
