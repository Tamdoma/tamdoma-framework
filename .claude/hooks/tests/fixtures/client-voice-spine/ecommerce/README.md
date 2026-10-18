# Ecommerce lane fixture

FIXTURE data for the ecommerce capture case. Granite Run Supply is an invented online camp-kitchen gear store. Never publish it.

- `business/` is the store's business data in the ecommerce blueprint layout: identity, brand voice, `voc/research.md`, and the product tree (`products/catalog-overview.md` plus `products/sample-products/<slug>.md`). Each product record carries a `purchase_facts` frontmatter block with `sale_quantity`, `storage_handling` and `bundle_fulfilment`; `known` entries carry a value and source, `not_applicable` entries a reason. `pantry-pack` proves the sale-quantity shape as a case count, `cooler-tote` and `camp-kit` prove the single-item quantity of one and carry the storage and bundle shapes.
- `inputs/` holds the FIXTURE IA (one CATEGORY page and three PRODUCT pages), the meta mapping, the batch objective and the two wireframes.
- `records/missing-record/` and `records/missing-fact/` are complete `products/` trees the driver copies wholesale: `missing-record` lists all three products but ships only the cooler-tote and camp-kit records, `missing-fact` ships all three with `pantry-pack` missing its `sale_quantity` entry.
- `pages/omit-fact/pantry-pack.md` is a written product page with the sale quantity omitted. `--page-variant omit-fact` overwrites the written page with it before the review record.
- `broken/` is the fixture's `business/` and `inputs/` without `business/products/catalog-overview.md`, so the pre-launch gate fails by name. `--fixture broken` points the gate at it.
- `<case>/` holds one real capture per run: `meta.json`, one numbered folder per session (handoff, session record, child transcript, hook captures, return text), `scripts.json`, `artifacts/business/` (the consumer `.spec/shared/business` tree), `artifacts/workspaces/website/` (unit specs, manifest, pages, logs, handoffs), `review/` (before, after, check, log, diff, and `planted-page.json` when a page variant ran) and `verdict.md`.

Replayed by `.claude/hooks/tests/capture-ecommerce.test.ts`. The ecommerce case always runs alone, on a clean committed tree, and builds its own scratch consumer under `<evidence-root>` like the website cases. Live runs need an operator grant.

## Recapture

```bash
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-record --prep-only
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-fact --prep-only
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant omit-fact
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant contradict-fact
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant equivalent-fact
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --fixture broken
```

The bare run records to `good/`; `--records` and `--page-variant` record to the variant name. `--fixture broken` is expected to exit non-zero naming `catalog-overview.md` with no session dir.
