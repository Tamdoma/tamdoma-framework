# Rebuttal, slot C: reader-output

Disagreement only. Evidence re-read at HEAD fcea18c252, 2026-10-29.

- R1 (D1, near forms): B's two explicit aliases are a second registry beside `PART_LABELS` (`page-kind-parts.ts`), the same drift pattern as the original defect. Folding both sides through the one existing `normalizeLabel` (`assemble-page.ts:246,394,396`) is equality after one shared transform, not a classifier. Material fact the merged pitfall understates: _shared/libraries/ranked-list.ts:3-5 `isRankedListHeading` plus consumer `test-audit-satellite-network/scripts/link-payload-core.ts:135` find the ranked list only when the heading ends in "ranked list". So the fix needs writer guidance that a topn heading keeps that suffix; passing assembly alone can still break audit list detection. This holds under any D1 pick.

- R2 (D2, lists at plan, A): compiling `itemListElement` at plan makes two fill owners (plan for lists, renderer for text) and duplicates the child-list logic the renderer already runs over `sitemapPages` (`site-package-render.ts` packageNav and child listings). One owner at `site-dist.ts` collectSources, where sitemap, body and graph already meet.

- R3 (D2, legacy nodes, B): I keep refuse-plus-replan over retiring enumerated legacy nodes in the renderer. A retirement list must be carried by every future frozen `render.js` and rewrites the meaning of stored `schema.json` at render time. Refusal names site, slug and slot, and replan is an existing route.

- R4 (D3, wording, B): the fixed contact title should be "Contact", not "Contact Us". Fresh plans already title it "Contact" today through `titleize('contact')`, pinned at `arch-plan-satellite-network/test/site-draws-preview.test.ts:432`. The defect is slug-derived titles, not the wording; changing the wording alters every future network for no defect reason.

- R5 (D3, pool-carried titles, B): still rejected on price. It migrates the frozen slug-pool schema (`arch-discover-providers/scripts/build-pools.ts:195-207`) and every saved pool for a case measured never to occur outside contact: 51 of 1310 fixture pool slugs are hyphenless, all single real words that `titleize` gets right (probe, C notes).

- R6 (D4, no new check, B): the existing checks structurally cannot catch this defect, so rule-plus-judgment is the arrangement that already shipped 5 of 5. Exact repeat is verbatim only (`verify-network.ts:1436`); the proper-noun pattern needs two capitalized words (`assemble-page.ts:235`) and the shipped sentence passes it (probe, C notes). The contact-scoped deterministic backstop stands.

- R7 (D5, scope, B): label fields only. Extending refusal to every authored chrome string removes the 4-word floor in two filters at once (`dedupe-chrome.ts:20`, `test-audit-satellite-network/scripts/chrome-repeat.ts:34-37`) and makes short prose fragments collide by chance across both verify and audit. The operator-named fingerprint is labels; that is where the floor should fall.

- R8 (D5, package footer comparator, B): the verify-first point is now answered against the comparator. No footer is constructed in `dev-render-satellite/scripts/site-package-render.ts` or `templates/context.ts` (grep: zero), and the audit itself skips package sites because they "author their own chrome strings" (`chrome-repeat.ts:80-84`). A rendered-footer comparator therefore creates a design-template repair route, not a chrome repair. Out of scope for this leaf.

- R9 (D6, five leaves, A,B): I keep three leaves. The merged notes miss that D6 depends on D4 and D5 outcomes. Under the (A,B,C) agreed writer rule and any verify-side label change, #477, #474 and #475 still share `assemble-page.ts`, `verify-network.ts` and the page-kind templates; five leaves would serialize merges through the same files. Grouping by shared file, not by report count, is the cheaper split.
