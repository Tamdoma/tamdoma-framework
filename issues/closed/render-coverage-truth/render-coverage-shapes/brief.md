# Brief: render-coverage-shapes

## What

Change `.claude/skills/_shared/libraries/render-paragraph-coverage/` (`scripts/lib/route-pairing.ts`, `scripts/lib/data-extractor.ts`, `scripts/lib/coverage-core.ts`, `INDEX.md`, `kit/fixtures/`) and the two hook tests `.claude/hooks/tests/page-map-data-pairing.test.ts` and `.claude/hooks/tests/approved-render-coverage.test.ts` so that:

- every page-map `data_file` claim resolves verbatim (the `_approved` rewrite is gone) and status pages' `home` label is secondary prose (#774);
- a root `content` string is copy (#770);
- whole-value link targets, SectionImage `width`/`height`/`candidates[].*`, typed table header rows and control action ids are not copy (#771 D1, D2, D4; #766);
- after an exact miss, a value of 2 or more words matches when its letters and digits, with digit-flanked `.`/`,` kept, appear in reading order on the page; ordered-list markers are stripped on typed lines; prose paragraphs get the `Label: body` pair; typed values split at blank lines (#771 D3 with A's corrections; #767);
- the mockup gate's matcher (`mockup-paragraph-coverage`) is unchanged.

Observable outcome (B): each mapped route checks its claimed data, reports missing visible copy on that route, and excludes the specified non-copy fields.

## Why

Render coverage at `development-render-verify` is a `repairs_with` gate that closes only on `repairs: []`, so a false finding blocks the blueprint. On Korvat (ecommerce) and Buffalo Exterminators (local business) the checker reported thousands of paragraphs that render or are not visitor text, and halted `PAIRING_UNMATCHED_FILE` on finalize status pages. Repair workers were sent to correct pages.

## Done-criteria

Each fixture below sits under `kit/fixtures/` and is run by `bun run validators:verify-render-coverage-fixtures`; fixture copy is invented (no real review text or reviewer names).

1. #774 `Done when:` "a site whose finalize step adds status pages next to an `_approved` mirror passes render coverage with no `PAIRING_UNMATCHED_FILE` and no unclassified `home` key": a project with an `_approved` mirror page claimed at `src/data/_approved/pages/<x>.json` and a finalize status page claimed at `src/data/pages/404.json` carrying a `home` key pairs both routes and passes with zero unclassified paths; the working and approved copies of the mirrored page differ and only the approved text is rendered, so the pass shows the claimed file was read; one file claimed by two routes still halts `PAIRING_AMBIGUOUS_ROUTE`; a claimed file that does not exist still halts `PAIRING_UNMATCHED_FILE`. Proof: `page-map-data-pairing.test.ts` and the fixture runner.
2. #770: a SECONDARY `{meta, content, pageType, route, slug}` page whose `content` holds a heading, numbered list, table, quote, bold lead and an escaped `(\*)` passes with zero unclassified paths; the same page with one of its paragraphs removed from the HTML fails that route with a missing count of 1 (D).
3. #771 D1, D2, D4: whole-value link targets (`#`, `/…`, `tel:`, `mailto:`, `http(s):`) under names the vocabulary does not classify, SectionImage `width`, `height`, `candidates[].*`, and typed table `blocks[].headers[]` / `blocks[].columns[]` are not reported; a finite number and a typed table body cell removed from the page are still reported missing.
4. #766: action ids (`shopify-cart-add`, `judgeme-write-review`, `formspark`) under `action` / `reviewCtaAction` in bound sections, as data leaves and as shown literals, are not reported while only button labels are visible; a visible one-word label (`Buy`) under an `…Action` name removed from the page is reported missing; the label beside an action removed is reported missing; an `action` id in an unbound section stays reported unclassified.
5. #771 D3 and #767: a value split across inline elements, list items, table cells and decorative separators passes, including both Korvat breadcrumb shapes (`Početna / Trgovina / [Noževi](/trgovina/nozevi/) / Bunka nož 25,5 cm – XinZuo X03` and `Početna > Trgovina > Oštrenje > Brusni kamenovi` rendered as list items with aria-hidden separator spans) and a `1. Step` typed line and a prose `Label: body` paragraph drawn as two elements; a trail with one crumb removed, a trail with two crumbs swapped, a dropped word, and the full product trail above when only its rendered measurement changes from `25,5 cm` to `255 cm` are each reported missing; typed `Price 1234,56` against adjacent elements yielding `Price1234,56` reports missing because its 11 letters and digits fall below the stream floor; the unchanged measurement split across adjacent inline tags in the full trail passes (B).
6. Typed blank-line paragraphs (B,D): a typed value with a blank line inside an HTML comment in its first paragraph and a separate blank line outside the comment yields exactly two typed paragraphs, which pass when rendered on opposite sides of intervening visible text; the same value with one short part (`Od 49 €`) removed from the page fails that route with a missing count of 1.
7. (B) The recorded composition and writer-proof builds pass render coverage for their mapped routes, and removing the rendered `Harrison plumbers` label produces a missing finding on both service routes; the existing render coverage fixtures still pass.
8. `INDEX.md` states each rule above (Algorithm steps 3, 5 and 8, Copy Projection incl. `home` in the archetype key list, Typed Payloads) and no longer describes the `_approved` rewrite; the mockup gate's library files are byte-identical to the base.
