# Brief: ranked-list-window

## What

A satellite ranked list no longer has to start at rank 1 or sit under a heading ending in "ranked list". `page-kind-topn_list.md` and its repair contract say: a ranked list is a contiguous run of `ranking.order` starting at any rank, numbered with its true ranks (`<ol start>` equal to the first item's rank), its introduction states the displayed rank range in words ("third through fifth"), (B) and on the planned top-N page the run includes the client's item with its link. `page-kind-comparison.md` tables the same kind of run (C). `_shared/libraries/ranked-list.ts` `rankedListItems(root, order)` finds the list as the one `<ol>` whose items name providers of `order`; `assemble-page.ts` and `link-payload-core.ts` index items by rank minus the list's start. Earned rank order never changes.

## Why

On network dr-v-wellness-2026-11 three review cities share one earned head (Dr. V Wellness, Living Waters, Ward Dean, Inspired Health). Because the writer contract prints "a contiguous run of `ranking.order` from rank 1" under a heading that must end in "ranked list", every ranked page on every review site opens with the same four names under the same heading formula, the footprint the operator rejected in #529 (Tamdoma/tamdoma-framework#544). The order is true data; the formula is not.

## Done-criteria

1. A ranked list on an unplanned page that starts at rank 3 with `<ol start="3">` and true consecutive ranks assembles; it is refused `ranked_list_numbering` when `start` is not the first item's rank and `ranked_list_item_wrong_provider` when an item is not `order[start - 1 + i]`. (C)
2. On the planned top-N page, a list whose run includes the client at its true rank assembles with the branded link in the client's own entry, for a client at rank 1 and at rank 3, through assembly and the link-payload audit; a run that excludes the client is refused.
3. The list is found with a free heading (no "ranked list" ending); a body with no provider list, or with two provider lists, halts `ranked_list_section_missing`; a numbered list of non-provider items before the ranked list is ignored.
4. The writer, repair and link-check instructions (`page-kind-topn_list.md`, `page-kind-comparison.md`, `repair-links.md`, `repair-paragraphs.md`, `check-link-payload.md`) state the same rule the checks enforce, with no "from rank 1" or "ends in ranked list" requirement left.
