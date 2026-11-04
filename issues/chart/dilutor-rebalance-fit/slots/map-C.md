# Map C: dilutor-rebalance-fit (#543)

Read 2026-11-04. Code is the framework working tree, not the consumer copy the report inspected.

## Cause, confirmed in code

`rebalance-dilutors.ts` `main` builds one `SwapCandidateIdea` per (site, replace_url) and intersects every citing page's eligibility set (`citingSlugs.every(...)`). `predeploy-dilutor-swap.ts` `main` does the same over body-linking pages. `dilutor-fit.ts` judges per (site, slug), so widening fit grows each set and not their intersection: the runbook `rebalance_dilutors` remedy cannot clear a disjoint pair. Everything downstream is already per page: `DilutorSwap.page_slugs` (`link-allocator.ts` `applyDilutorSwaps` swaps one row per named page), `judged_sources[]` in the choice file, `resolveDilutorEntry` and verify `updateFindings` loop per slug. Only the idea and its choice are per site.

## F1. Granularity of a `dilutor_refresh` idea (the fix)

- O1a (pick) Idea covers a page group: add `slugs: string[]` to the `dilutor_refresh` idea. The opener walks the citing pages in `dilutors.json` order and starts a new group whenever the running intersection with the next page would be empty. One rule, no mode: a fully compatible site stays one idea with today's list, a disjoint pair becomes two ideas. `candidate_urls` is the group intersection. Cost: `update-cycle.ts` type, both openers through one helper in `dilutor-opener.ts`, `prepare-briefs.ts` filters `update.sources` to `idea.slugs`, `assemble-page.ts` `swapContexts` filters applied ideas to those naming the page, `idea_id` gains a group discriminator (today `site-dilutor-<hash(url)>`, one per site), the pending-skip and `REBALANCE_SAME_CANDIDATES` checks key on (url, slugs), `lists` map key in the selector gains the group. `dilutor-choice.md` text changes from "every source page" to the brief's sources, which are then the group. `page-brief.schema.json` idea object is open to extra fields (read 2026-11-04), so no schema edit.
- O1b One idea per (site, page, url) always. Simpler rule, but it doubles choice units on every compatible site and the selector's one-unit (site,url) pair node then refuses two pages of one site the same candidate, so a fit that works today exhausts. Rejected: narrows what passes.
- O1c One idea per (site, url) with per-page `candidate_urls` maps and a per-page `dilutor_url` in the outcome. Widens `IdeaOutcome`, the choice file, `isValidChoiceFile`, finalize, verify and assemble. Rejected: adding across five surfaces where one field does it.

Why greedy runs cost nothing in the selector: a later group's intersection never shares a URL with an earlier group's (a shared URL would have kept the page in the earlier group), so the existing same-site disjoint rule never blocks a group pick. Ideas for different replace URLs on one site keep today's rule unchanged.

## F2. Which pages count as citing (rebalance measures `dilutors.json` rows, predeploy measures bodies)

- O2a (pick) Keep both measures; the grouping helper takes an ordered slug list and the eligibility map. Cost: none beyond F1.
- O2b Unify on bodies. Changes what verify and rebalance agree on (`verify-network.ts` overlap rows count `dilutors.json` carriers). Rejected: unrelated to the halt.

## F3. `link_targets_changed` from `check-review-edit.ts check satellite`

- O3a (pick) No change. The check records body link targets before the review lane and `lanes/satellite.md` step 1 says keep every dilutor link target. On the route, the swap rewrite is `repair-links.md`'s swap repair, dispatched by verify at `content-verify` after `dilutor_swap_pending`, outside the review bracket. The operator's path put hand swaps inside the review window, which this check exists to reject. Cost: the operator's network still needs a fresh `record` before its next `check`, and the 38 hand swaps carry no ledger idea, so their provenance is only the edit log.
- O3b Let `check satellite` accept link-target changes that match an applied `dilutor_refresh` outcome. Adds a ledger read to a pure invariant check for a case the route never produces. Rejected: widens what passes (lock).

## F4. Existing open ledgers after the type change

Pending `dilutor_refresh` ideas without `slugs` exist on ayang (the operator's rerun) and in fixtures. Options: read absent `slugs` as "every current source page" (one line in `prepare-briefs.ts` and `swapContexts`, the behaviour those readers have today), or require the field and halt. Pick: read absent as all pages. It is not a fallback that hides a failure; it is the field's documented meaning for ideas opened before it existed, and it is the only recovery legal in the state that needs it.

## What each option invites later

- O1a: a page can belong to one group only; a page linked by two over-cap URLs holds two ideas (as today). Pass 2 extension still offers lists that may miss the only body-suitable URL (prior chart B2); the choice `null` path and `REBALANCE_SAME_CANDIDATES` keep catching it, now per group. Group count per site is bounded by the page count, so the choice-unit load grows only on disjoint sites.
- O1b would make capacity accounting pessimistic in the common case and raise `REBALANCE_NO_CANDIDATES` on networks that pass today.
- O3a leaves the operator's workaround as an untracked state the framework never reproduces; nothing to maintain.
- F4 "halt" would strand the one live network this issue is about.

## Practitioner questions and pitfalls

- Q1 The intake wants one idea per (site, page, URL) or per (site, URL) with per-page choices; O1a is neither and gives both as special cases. State that in the design so the operator is not surprised by group ideas.
- Q2 `idea_id` must stay stable across reruns for `uniqueIdeaId` and the `REBALANCE_SAME_CANDIDATES` comparison: hash url plus the group's first slug, not the slug list, so a group that grows after a fit refresh is still the same idea.
- Q3 Verify's `pairs` map keys (site, url) and treats any pending idea as covering the pair. With groups, a site is still an over-cap carrier until every group applies; the current "pending wins" rule already covers it, and a rejected group with no pending sibling sets `widenFit`. Check this in `verify-network.test.ts`.
- Q4 `swapContexts` today pushes every applied idea for the page's site; with two groups on one site, page B must not be checked against group A's `dilutor_url` or `dilutor_swap_count_mismatch` fires. The slug filter in F1 is the fix; add the two-group assembly case to the tests.
- Q5 The self-eligible-false observation (planned URL not eligible on its own page) is network-plan allocation, not rebalance. Rebalance only moves over-cap URLs. Record as off route unless A widens scope.
- Pitfall: `predeploy-dilutor-swap.ts` has no `REBALANCE_SAME_CANDIDATES` twin; grouping there must still key its pending-skip on (url, slugs) or a second run re-opens a group.
- External operations: none. The fix is file and ledger reads and one ledger write; no proof call needed.

## Evidence

Tier better-than-training (code read 2026-11-04): `rebalance-dilutors.ts` `main` intersection; `predeploy-dilutor-swap.ts` `main` intersection; `dilutor-opener.ts` `selectSwapCandidates`, `passOneMatching` (pair node single unit), `recordSwapIdeas`, `uniqueIdeaId`; `update-cycle.ts` `UpdateIdea`, `IdeaOutcome`; `update-units.ts` `resolveDilutorEntry`, `isValidChoiceFile`; `finalize-network.ts` `resolveCycleSite` and the `applyDilutorSwaps` call; `link-allocator.ts` `applyDilutorSwaps`, `DilutorSwap`; `prepare-briefs.ts` dilutor choice unit block; `assemble-page.ts` `swapContexts` and the swap count guard; `verify-network.ts` `updateFindings`, overlap rows and the `DILUTOR_SITE_OVERLAP` halt; `check-review-edit.ts` `satelliteBody`, `comparePage`; `dilutor-contract.ts` `eligibleBySlug`, `EligibilityPage`; `page-brief.schema.json` idea object; tests `rebalance-dilutors.test.ts`, `dilutor-opener-select.test.ts`, `predeploy-dilutor-swap.test.ts`.
Tier practitioner: `subroutines/units/dilutor-choice.md`, `subroutines/targeted/repair-links.md`, `write-review-copy/subroutines/lanes/satellite.md`, runbook `rebalance_dilutors` and `predeploy_dilutor_swap`, `satellite-network-v2.md` phase order, prior chart `recorded-plan-fit/forks/recorded-fit.md` Taken (Q3 selector rules, B2 dissent), closed leaf briefs `fair-share-candidates`, `recorded-citation-refresh`.
Tier operator: INTAKE.md observation, 13 pairs and the 38-page workaround; signposts Taken 3a, 4a, 5a.
Tier model-knowledge: exact capacity sharing across pages of one site is a lower-bound flow problem, not a matching; the greedy-run grouping avoids it.

## Fog

- Whether A wants the 13 disjoint pairs on ayang reopened as group ideas after the fix, given the bodies already carry the hand swaps: the opener would find the URL gone from `dilutors.json` rows and open nothing. The network's real blocker is the stale before record, not the opener.
- Whether a group should prefer the largest intersection rather than the first run in page order. Page-order runs are deterministic and cheap; the alternative is an optimisation with no observed need.
