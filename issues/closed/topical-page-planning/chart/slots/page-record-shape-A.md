# page-record-shape · A

## Q1: recommend A
- Research already records a slug with a source per entry (`arch-discover-providers/subroutines/discovery/search-pools-citations.md:24`) and already freezes bound records for questions: `{question, slug, group}` (`build-pools.ts:388`). The frozen slug pool drops everything but the slug (`build-pools.ts:374`, `frozen-pools.schema.json` slug-pool).
- A extends the existing question pattern to article, topic_hub, topn_list and comparison: `{slug, title, group}` per record, with hubs as the group records. generate-sitemap draws hubs first, then only leaves whose group is a drawn hub, and takes `display_title` from the record. This deletes `resolveParentUrl`'s modulo (`generate-sitemap.ts:283-289`) and `titleize(rawSlug)` (`:482`).
- B keeps flat slugs and guesses topic from slug words. It keeps the guess that caused #68 and #75, and it has no title source except the slug.
- Size: A touches the research instruction, build-pools, the frozen schema and generate-sitemap. B touches generate-sitemap and adds a matcher. A is a little larger and removes the problem class.
- Pitfalls: a drawn hub with no leaves, or a leaf group with no drawn hub, must halt at plan. Published routes are never re-slugged (satellite-update-loop). Comparison pages compare two named providers (#75 example `eco-comparison-peel-25`), so their subject may need to come from the provider pair, not a topic pool.

## Q2: operator intent, no code answer
- QJ as recorded bans every other rank item link. The generator gives topn_list the full order and review pages only `providerOrder.slice(0, count)` (`generate-sitemap.ts:447,482`).
- A: every non-client entry is plain text. Consistent, and readable-outbound-links stays as written. Reviewed providers are reached from the section nav only.
- B: entries link their review pages, the list is cut to reviewed providers. Every entry is clickable. readable-outbound-links criteria 4 and 5 must allow internal review-page links in rank items.
- C: B plus Google profile links for unreviewed entries. Consistent with QG-O1 but mixes internal and external destinations in one list.
- Lean: B, if QJ was about external links only. Ask the operator.
