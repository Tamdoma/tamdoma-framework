# Page groups for dilutor swaps

## Question

1. At what granularity is a replacement chosen? 1a (rec) group ideas: a `dilutor_refresh` idea carries `slugs`, pages whose eligibility sets share a candidate share one idea; 1b one (site, url) idea with per-page candidate and choice rows; 1c one idea per page.
2. How are groups formed? 2a (rec) first fit over capacity-filtered eligibility: in `dilutors.json` order each page joins the first earlier group whose intersection with it stays non-empty, else starts a new group; candidates already carried by the cap of other sites are removed before grouping; 2b consecutive runs only.
3. Existing ledgers? 3a (rec) an idea without `slugs` covers every source page it names today; a choice binds to its idea's exact `slugs` and a membership change makes it stale.
4. `link_targets_changed` in `check-review-edit.ts`? 4a (rec) no change; 4b accept validated swaps.
5. Halt detail? 5a (rec) the halt names site, URL, group slugs and the counts after fit, exclusion and capacity.

### Carries

Signposts (forks/signposts.md, Taken): 3a removing over adding; 4a structured records decide; 5a no client `.spec`; a fix never widens what passes (overlap cap unchanged). Prior chart issues/chart/recorded-plan-fit/forks/recorded-fit.md Taken (selector rules: exact matching, pending disjointness, carrier reuse).

## Findings

Merged: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- (A,B,C) `rebalance-dilutors.ts` and `predeploy-dilutor-swap.ts` `main` intersect every citing page's eligibility per (site, replace_url); `dilutor-fit.ts` judges per page. B reproduced with `selectSwapCandidates` (2026-11-04).
- (C R1-R3) Per-page rows inside one idea (1b) change the selector keying, `resolveDilutorEntry` whole-parent completion (one null rejects every page), `IdeaOutcome` scalar `dilutor_url`, `swapContexts`, `updateFindings` and `isValidChoiceFile`; groups change none of those readers beyond a slug filter.
- (B F1) Consecutive runs fail on {A},{B},{A}: groups one and three share A and the selector's one unit per (site, candidate) exhausts the third. First-fit joining puts page three into group one.
- (B F2) Pages {A,B} and {A,C} group on {A}; if A cannot take the site while B and C can, the group fails although a per-page repair exists. Filtering candidates at cap before grouping removes the case visible at open; competition between sites inside one run can still exhaust a group.
- (B F3) `isValidChoiceFile` (update-units.ts) checks only supplied `judged_sources`, not equality with the required set; a stable first-slug id with changed membership could report partial work applied.
- (B D4, C R5-R6) The route's swap repair runs at content-verify after the review bracket; `check-review-edit.ts` stays a pure file-tree check. Both seats now pick no change.
- No external operation (B,C).

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. Group ideas. `dilutor_refresh` ideas gain `slugs: string[]`; one helper in `dilutor-opener.ts` builds groups for both openers; `candidate_urls` is the group's intersection; `prepare-briefs.ts` filters sources to `idea.slugs`; `assemble-page.ts` `swapContexts` filters applied ideas to those naming the page; pending-skip and `REBALANCE_SAME_CANDIDATES` key on the idea's group; `idea_id` hashes the URL plus the group's first slug; the selector's output map keys carry the group. A null choice rejects only its group. Decided by removing over adding (C's count of untouched readers) and price (a compatible site stays one choice unit). Rejected 1b (five reader changes, whole-site rejection on one null), 1c (one choice unit per page; refuses two pages one shared candidate).
- 2a. First-fit over capacity-filtered eligibility (fixes B F1; removes B F2 where visible at open). Stated limit: competition between sites in one run can still exhaust a group that a per-page split could satisfy; the halt then names the group (5a). Standing dissent (B): prefers per-page rows until an allocation proof covers both counterexamples.
- 3a. Absent `slugs` reads as every source page the idea names today. A choice file is valid only when its `judged_sources` equal its idea's `slugs`; a changed membership makes the choice stale and the unit is judged again (B F3). No migration command.
- 4a. No change to `check-review-edit.ts` (B,C). Reason: 4a and never widening what passes; the route swaps outside the review bracket.
- 5a. `REBALANCE_NO_CANDIDATES` names site, URL, group slugs and the counts after fit, linked exclusion and capacity; the runbook remedy recommends a fit refresh only for a page-level shortage (B,C).
- Off route: self-eligible-false planned URLs (network-plan allocation, C); reopening ayang's 13 pairs (its bodies already carry hand swaps and its review record correctly refused them, B F4).

Corrections after the combined final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04, binding over the entries above where they differ:
- 2a grouping input (B F1, C S2, C S5): each page's eligibility after removing `replace_url`, URLs already linked on that page, and URLs `maySiteTakeUrl(tally, siteId, url)` rejects (a URL this site already carries stays takeable at the cap); raw sets kept for the halt counts; an idea's `linked` is the union over its group's pages.
- 1a pending-skip (C S1): a pending idea without `slugs` covers every citing page and skips every group of its URL on that site.
- 1a verify brief producer (B F3): `verify-network.ts` `repairBrief` scopes stale-choice sources and unresolved page-repair membership to the declared group; legacy ideas keep site-wide behavior; the applied branch keeps `outcome.slugs`. `predeploy-dilutor-swap.ts` `ideasFor` returns one idea per group (C L5).
- 1a ledger contract (B F4): `ledger.schema.json` `$defs.update_idea` `dilutor_refresh` allows an optional `slugs` array of unique non-empty strings (at least one); new grouped ideas always carry it; `UpdateIdea` matches.
- 3a choice validity (B F2, over C S3): for ideas with `slugs`, `judged_sources` membership equals the declared group (order-free) and every bound body passes the existing unchanged-or-swapped source states; prepare and repair briefs cover the whole group, including already-swapped members, and an existing choice is validated before a group is refused because no member still links `replace_url`. Legacy ideas keep today's validation. Open for the plan (C S3): a group page whose body never linked `replace_url` (already a `dilutor_link_missing` finding).
- 5a counts (C S4): fit, linked exclusion, capacity and same-run reservation (`after_reserved`).
- Rerun (B F5): a rerun while the same group is pending adds no idea and no `REBALANCE_SAME_CANDIDATES`; a previously rejected idea for the same group and identical candidates halts before any ledger write.
- Carrier accounting (B F6 vs C L4): verify's overlap rows and `finalize-network.ts` are consumers expected unchanged; the leaf proves through the real finalize-then-verify path that the site stays an over-cap carrier while any group of the URL is unresolved, and owns the fix there only if that proof fails.
- Same-run reservations (C L7): grouping does not see them; the selector's reservation pass and `after_reserved` cover them, which is 2a's stated limit.
