# Merged notes, forks claim-rule and town-pages (#722), 2026-11-19

From slots/claim-town-{A,B,C,D}.md. Tags name the slots whose notes state the line.

## claim-rule
- Root: one claim rule in writer-brief § 5, and every other copy (location-page validation, review lane, coverage check) points to it, or the next phase undoes the writer (A,B,C,D).
- T1, T2, T3 land as locked (A,B,C,D); T3 also at the `target_word_count` comment in extract-unit-specs.md (~:411-413) (A,C).
- T4 lands on framework fields: served place keyed on `inputs.primary_location` (A,B,C,D); `serving_office` and `pest_town_facts` drop (A,B,C,D).
- T4 carve-out: a `source_paths` file backs only what it is; a VOC quote backs that a customer said it, never a business fact; a voice file backs tone (B,D). Record scope: an offer recorded under one office never combines across offices (D).
- T4 place itself: state, kind of place, seasons and weather need no row (A,B,C,D); county needs a record (B,D); county on the free list (A,C). Evidence: the seed's risk note says only Erie County was tested.
- Conditional about the reader's building lands, carrying no frequency claim like "like most homes here" (D).
- T6 lands (A,B,C,D). T7: no unit file restates the pre-T2 area rule in any form, five places today (D); location-page validation line (A,B,C).
- T8 to the #721 leaf (A,B,C,D). T9 lands, worded on `area_facts`, `primary_location`, `inputs.reviews` when present (A,B,C,D). T10 lands (A,B,C,D). T11 and decision 6 are consumer-side (A,B).
- U1 recorded only, T1 still names `word_ceiling` (A,B,C,D). U2-U5 to wireframe-brief-control's intake (A,B,D), U2/U5 recorded only (C). U6 splits: reviews (#720 leaf), sibling mark (town fork), `pest_town_facts` to place-pages with #719 (B,D). U7 to place-pages (A,B,C,D). U8 recorded only, flagged for the design phase (A,B,C,D). U9 recorded in write-batch-budget, output per worker about tripled (B,D).
- Proof: one real write-batch run on a synthetic 16-18 section service spec with a multi-subject low-ceiling section, trade topics with no record and one unbacked business claim; the reviewing seat reads it (A,B,C,D).
- Open: press-release Rule Zero is outside writer-brief's website scope (D question).

## town-pages
- Root: siblings share one stem and topic set and the writer cannot see it writes one of many; the stage that knows writes a mark once (A,B,C,D).
- Mark writer: `carry-wireframe-briefs.ts`, which already reads page-plan (A,B,C); prep instructions (D).
- Mark shape: sibling route list in `page_brief.siblings` (A); boolean `page_brief.sibling_place` from `page_role` plus a 2+ route stem (C); `inputs.sibling_place: {place, office, full_page}` from `page_role` geo_area (parent.route) and city_service (the service page with the same `services`) (B); `inputs.serving_office` plus `inputs.parent_route` (D).
- Fixture fact: page-plan has `page_role`, `office`, `area`, `parent.route` on geo_area and `services`, `parent.route` (office landing) on city_service (`ia-spine/ia/buffalo/run/page-plan.yaml:20-27,243-270`).
- Rule: T5 body without its trigger (A,B,C,D); shared material defined by substance, not wording, since the soft rule left 14 of 16 sections saying the same things (D); quote rule covers any customer quote, not only reviews (D); `operator` topics exempt (B).
- Rejected: route-ends-in-`primary_location` trigger, label against slug (A,B,C,D); a similarity gate (A,B,C,D).
- Lands alone; #703, #709, #710, #711, #719 deepen later with no rewrite (A,B,C,D).
- One leaf for all of #722, since claim loosening without the town rule is a measured regression (pilot row 3) (B). Blocked by the #721 leaf (B); no edge (A).
- Proof: same real run with two synthetic sibling specs and their parent; the reviewing seat reads them side by side and records its choice; a sentence-overlap count is only evidence (A,B,C,D). Mark proven by the carry script's own test (A,B,C).
