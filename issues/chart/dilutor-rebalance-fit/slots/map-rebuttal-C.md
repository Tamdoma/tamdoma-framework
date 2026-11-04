# Rebuttal C on the merged map (2026-11-04)

## Q1: B's O1b (one (site, url) idea with per-page candidate and choice rows) breaks four places O1a leaves alone

- R1 Selection. `dilutor-opener.ts` `selectSwapCandidates` and `passOneMatching` take one `eligible` pool per idea and return one list per `${site}/${replace_url}`. Per-page rows inside one idea need one pool per row, so the matching node is the page anyway; O1b is O1a with the grouping hidden inside the idea and a second shape for the selector to key on.
- R2 Whole-parent completion. `update-units.ts` `resolveDilutorEntry` marks `applied` only when every `judged_sources` entry reads swapped, and `finalize-network.ts` `resolveCycleSite` writes `NO_REPLACEMENT_CHOSEN` for the whole idea on a null. Under O1b one page without a fitting candidate rejects every page of the site, and `rebalance-dilutors.ts` `REBALANCE_SAME_CANDIDATES` then compares the whole parent list on rerun. Under O1a a null rejects only its group; the compatible pages still apply. B's "whole-parent completion only when every page resolves" is the halt the operator reported, moved one step later.
- R3 Outcome shape. `IdeaOutcome` applied carries one `dilutor_url` (`update-cycle.ts`), read as a scalar by `assemble-page.ts` `swapContexts` (count guard per page) and `verify-network.ts` `updateFindings` applied pass. Per-page choice rows need a map there, plus `isValidChoiceFile` (elementwise `candidate_urls` compare, scalar `dilutor_url` in list). O1a changes none of these readers beyond the slug filter in `swapContexts`.
- R4 Q3 as merged imports B's shape: "or legacy scalar choice" exists only under O1b. Under O1a the choice file keeps today's shape and the only legacy case is an idea without `slugs`.

What would change my pick: a consumer that needs one idea per (site, url) as an identity, for example a status report keyed on `idea_id` per URL. I found none: `cast-satellite-status-report` and `audit-core.ts` read `placed_dilutor_urls`, not ideas (grep 2026-11-04).

## Q4: B's O4a (accept target changes matching recorded swaps) adds a ledger read to a pure check for a state the route never produces

- R5 `check-review-edit.ts` `recordLane` and `compareLane` read only the file trees under `target`; `check` takes `<target> <record.json>` and nothing else (main, read 2026-11-04). Accepting "recorded, validated swaps" means loading the ledger, `update-choices/` and `resolveDilutorEntry` inside the review check, and deciding which `before` targets map to which `after` targets. That is a second swap validator next to `assemble-page.ts`'s count guard.
- R6 On the route the swap body rewrite is `repair-links.md`'s swap repair, dispatched by `verify-network.ts` `updateFindings` (`dilutor_swap_pending`) at content-verify, after the review check has run; the next review records a fresh `before.json` (`write-review-copy/SKILL.md` record step). `lanes/satellite.md` step 1 orders the reviewer to keep every dilutor link target. O4a would let a review session do what that line forbids, with the ledger as the excuse, and widens what the check passes (lock).

What would change my pick: evidence that the route runs a swap repair while a review `before.json` is still the comparison base, for example content-verify repairs returning the walk to content-review without a new record. The runbook re-entry table sends body defects to content-review, where the record step runs again.

## Q5

Agree with B's counts; after grouping the halt should also print the group's `slugs` so an exhausted group names its pages.
