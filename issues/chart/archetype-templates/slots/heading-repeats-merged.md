# Fork notes merged: heading-repeats (A from heading-repeats-A.md, B from -B.md, C from -C.md)

## Options
- Floor for identical heading text (A,C). A normalized body heading carried by pages on two or more distinct sites is a deterministic floor finding on each affected site's page, peers contributing but never receiving, routed to `paragraphs` like `cross_site_sentence_repeat`, with one kind-map entry and one resolving line in `repair-paragraphs.md` (C). Exempt: section-root display titles and headings the ranked-list locator requires (text ending "ranked list") (C). Judge mandate unchanged; verify.md step 2 notes that identical heading text is floor-reported so the judge does not widen (C; A had the same aim through "the judgment is for what the floor missed"). Round-1 2a deletion dropped as a judge change (C); A keeps the exempt bullet consistent with the floor by narrowing it to section-root titles and ranked-list headings. Reason: #504's defect is identical text; the floor re-flags only exact current-text collisions, recomputed each run, and the #505 floor-only runs fell 49 to 2 (A,C). Cost: conventional headings repeated across sites become one-line renames in the same repair (A,C).
- Defer heading work to #505's settlement and hand off only the Source-line change with a narrowed destination, or park the heading handoff (B). Reason: #505 moves the uncertainty from detection to stable acceptance and coordinated repair; a floor does not remove the verdict-refresh loop (B F3).
- Rejected by all: keep 2a as picked (widens the non-converging judge, A,B,C); generation-side change alone (no convergence guarantee, B,C; B keeps it as a candidate for #505's investigation).
- B rejects the floor as a loop repair: parallel rewrites can pick the same new heading, the shape judge remains, changed bodies stale the verdict (B F1-F3). A,C answer: the floor is not offered as a loop repair; it settles the identical-text class without growing the judge.

## Evidence
- `repeatFindings` recomputes from current normalized text each run, no memory, two or more distinct sites, items to affected sites only (A,B,C). Normalization: lowercase, punctuation to space, whitespace collapsed (B).
- Routing: copy codes map to `paragraphs`, bucket per page, `group: bucket.site_id`, `batch-lane.ts repair` partitions within the group (B,C). `routeCopyVerdict` already gives each repair the colliding peer passages; writers lack only their siblings' replacement choices (B).
- Verdict hash binds body hashes, so any repair stales the judge's verdict and verify.md step 2 rejudges (B F3). The written HALT Protocol (`_shared/common-boilerplate.md`) caps repair rounds at two per check per artifact; #465 removed per-page lifetime counters (B F4), so "no round bound" in #505 is not accurate for the written contract.
- Measured fixture headings: `workspaces/seo/satellite-network/test/fixture-network/sites/` 4 sites, 75 pages, 335 heading occurrences, 13 texts shared across sites, 62 pages carrying them; "Why this site exists" 4/4, "Next step" 21 times on 4 sites, "Next steps" 23 on 2, "Conclusion" 12 on 2 (A,B). `homepage-chain/seed/sites/` 2 sites, 7 shared texts (B). Canonical one-site fixture bodies reuse "Ready when you are" in 6 of 25 (C).
- Closed: #400 chose prose floor plus judge (B,C); #428 warns against flagging text the writer cannot change (C, removed by the ranked-list exemption); #465 removed repair memory (B,C).

## Pitfalls
- Framework-required heading forms become unfixable (C), removed by the exemption.
- One page gets a floor item and a judge item for the same heading (C), bounded to one repair, removed by the verify.md scoping note.
- Parallel identical replacements re-collide (B,C), re-flagged exactly, not as a finer shape.
- Fixture tests reusing one body across sites may newly fail (C), fixed in the leaf.
- Deferral presented as delivery (B), removed by narrowing the destination if deferral is chosen.

## Open
- Does this chart need #505 to hand off: no (A,C); only with a narrowed destination or a park (B).
- Should floor findings be repaired before the paid judge runs at all (C)? Why did #505's rounds pass the two-round HALT bound (B)? Both belong to #505.

## Where slots differ
1. Floor now (A,C) vs defer to #505 (B).
2. Exempt bullet: narrowed to section-root titles and ranked-list headings (A) vs left as is with a verify.md scoping note (C).
