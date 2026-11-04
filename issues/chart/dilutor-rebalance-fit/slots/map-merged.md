# Merged map: dilutor-rebalance-fit (#543)

Sources: A, slots/map-B.md, slots/map-C.md, 2026-11-04.

## Cause (A,B,C)

`rebalance-dilutors.ts` and `predeploy-dilutor-swap.ts` `main` open one `SwapCandidateIdea` per (site, replace_url) and intersect every citing page's eligibility set; `dilutor-fit.ts` judges per page, so widening fit grows each set, not the intersection. Downstream is already per page (`DilutorSwap.page_slugs`, `judged_sources[]`, `resolveDilutorEntry`, verify `updateFindings`) (C). B ran `selectSwapCandidates` with disjoint pools: confirmed.

## Q1 Granularity

- O1a (C pick) group ideas: `dilutor_refresh` idea gains `slugs: string[]`; one helper in `dilutor-opener.ts` walks citing pages in `dilutors.json` order and starts a new group when the running intersection with the next page would be empty; compatible sites stay one idea, disjoint pairs become two; `candidate_urls` = group intersection; `prepare-briefs.ts` filters sources to `idea.slugs`; `assemble-page.ts` `swapContexts` filters applied ideas to those naming the page; pending-skip and `REBALANCE_SAME_CANDIDATES` key on (url, group); `idea_id` hashes url plus the group's first slug (stable across reruns). Later groups never share a URL with earlier ones, so the selector's same-site disjoint rule never blocks (C). Schema: idea object open, no edit (C).
- O1b (B pick) one (site, url) idea with per-page candidate and choice rows; widens `IdeaOutcome`, choice file, `isValidChoiceFile`, finalize, verify, assemble (C counts five surfaces). B: binds an exact source set, whole-parent completion only when every page resolves.
- Rejected by both: always one idea per page (C: refuses two pages one shared candidate, narrows what passes; B: naive split loses lists); widen fit only.

## Q2 Capacity (B)

B: charge each distinct (site, replacement URL) once; reuse within one parent allowed; never raise the 3-site cap. (A) Under O1a each group picks a different URL, so per-URL site tallies stay as today.

## Q3 Existing ledgers (B,C agree)

Read an idea without `slugs` (or legacy scalar choice) as covering every current source page, at the existing reader boundary; no migration command.

## Q4 `link_targets_changed` in `check-review-edit.ts check satellite`

- O4a (B pick) accept target changes matching recorded, validated swaps (exact multiset).
- O4b (C pick) no change: on the route the swap is `repair-links.md`'s swap repair dispatched by content-verify after `dilutor_swap_pending`, outside the review bracket; the operator's hand swaps inside the review window are what the check exists to refuse. (B E8) says the documented re-entry runs review first; consistent with C (swaps land after review).

## Q5 Halt explanation (B)

B: report page/URL identity and counts after fit, exclusion, capacity, reservations; recommend fit refresh only for page-level shortage. (A) After grouping, the intersection case is gone; the remaining halt is real shortage.

## Off route candidates (C)

Self-eligible-false planned URLs are network-plan allocation. Reopening ayang's 13 pairs: bodies already carry hand swaps; its blocker is the stale review record.

## Where slots differ

Q1: groups (C) vs per-page rows in one idea (B). Q4: no change (C) vs accept validated swaps (B). Q5: B adds diagnostics.
