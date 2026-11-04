# Merged map: ranked-provider-lists (#539, #544)

Sources: A, slots/map-B.md, slots/map-C.md, 2026-11-04.

## Q1 (#539) Label for a frozen label-less custom criterion (B,C agree)

Reader derives the label from the criterion's leading snake_case identifier (`treatment_menu_breadth` -> "treatment menu breadth") in both `validateDossierRanking` and `parseRanking` (content-weaver-contract.ts); an explicit label and the two Google labels stay; a criterion with no identifier head still halts (B,C). (C) A stored label equal to the raw criterion key counts as absent, so briefs baked between 2026-10-21 and 2026-11-03 (`prepare-briefs.ts` stores `provider_context`) are covered. Producer keeps requiring `label` on `operator_ranking` (B,C). Rejected by both: neutral label (B), relabel command or model call (B,C), label sidecar (C). Cause history (C): `3fabcbead7` derived label = criterion (cause of #528); `f3ad7b6d3d` replaced it by a halt (cause of #539). Prior chart sameness-contracts chose "fix frozen dossiers as data"; 5a now forbids that (C).

## Q2 (#539) The 14 built bodies that print the raw criterion

- O2a narrow assembly transform replacing the exact legacy criterion occurrence in prose before checks and hashes (B pick). Risk: altering URLs, evidence keys or quotes (B R2).
- O2b nothing extra: with the derived label, `assertMethodologyNote` (`prose.includes(label)`) refuses exactly the bodies that print the key, and content-review routes them to repair-review; the refusal set equals the defect set (C pick). Cost: those pages take a writer repair on the next walk.
- (B Q3) open: whether a rebuild reassembles bodies or only renders stored Markdown.

## Q3 (#544) What may change when cities share the earned head? (B,C agree on no reorder)

- Both: earned rank order is never changed (3a); per-city criterion shopping rejected; rotation and omission of higher ranks rejected.
- O3a (C) the list is a contiguous slice of `ranking.order` starting at any rank and numbered with its true ranks (`<ol start>` = first item's rank; `assemble-page.ts` checks start = index+1 instead of `'1'`); the planned top-N page's slice still includes the client item with its link. (B) did not propose a non-1 start; B's O3a frees intros, headings and blurbs only and records that identical openings remain possible (R3).
- O3b (B,C) drop the "ends in ranked list" heading rule and locate the list structurally: the `<ol>` whose items name providers of `ranking.order`, in `_shared/libraries/ranked-list.ts` `rankedListItems` and its callers (`assemble-page.ts`, `link-payload-core.ts`), halting `ranked_list_section_missing` when zero or more than one list matches (B R4, C). Cost: `page-kind-topn_list.md`, `repair-links.md`, `check-link-payload.md`, fixtures.
- (C F4) prior lock: archetype-templates/forks/heading-repeats.md (A's pick under autopilot, 2026-10-29) keeps the "ranked list" ending in the repair-paragraphs line because of the locator; O3b removes that reason.

## External operations

None (B,C).

## Where slots differ

Q2: B transforms legacy prose at assembly; C lets the existing refusal route repair. Q3: C allows a non-1 starting rank; B keeps rank 1 and frees framing only.
