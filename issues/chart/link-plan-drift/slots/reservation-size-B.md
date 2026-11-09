# reservation-size: blind notes B

## Pick, reason, cost

D1. Keep the existing two-pass selector and its multiple-candidate lists. When a genuinely new same-site refresh idea arrives, re-share candidates across that site's new ideas and all its pending refresh ideas without a currently valid choice. Existing mutable ideas join the selector as ideas, rather than entering `pendingBySite` as permanent exclusions. Run the same maximum matching first and round-robin extension second. The reservation size is the resulting fair share, not a fixed number per idea.

Pass 2 exists for a reason: eligibility is judged from a page's subject/title and a citation's title/URL, while dilutor-choice reads actual source paragraphs and must find one candidate fitting every grouped source. One subject-eligible candidate may fail that judgment while another succeeds. Keeping alternatives reduces avoidable `NO_REPLACEMENT_CHOSEN`, follow-up evidence work and another paid choice. A singleton is sufficient for matching capacity, not a guarantee of a usable textual replacement.

D2. Treat a currently valid choice as fixed, including a valid null choice. Use `resolveDilutorEntry`/`isValidChoiceFile` against current bodies, group membership and the post-withdrawal candidate list. File existence alone is insufficient. Leave a valid choice's idea/list/order untouched, and reserve its whole existing list under today's contract. A valid positive choice continues toward application; a valid null choice continues to the existing finalizer's `NO_REPLACEMENT_CHOSEN` rejection. Do not pay to judge either again merely because another withdrawal arrived.

A withdrawal drain remains mandatory and may make a previously valid choice stale, even if only an unselected alternative was removed. Honor that existing rule. Classify the drained entry afterward. Already-invalid or absent choices join the mutable pool and need the judgment the current workflow already requires.

This deliberately does not reclaim unused alternatives from a still-valid choice. If its fixed list blocks the new idea, halt with the relevant pending idea named and the existing content-review/choice/finalize lane as the remedy. Completing that work releases its unused reservations. This is a real boundary of the no-rejudgment option, not proof of inadequate fit. Do not promise that every sequence of withdrawals succeeds while chosen work remains unfinished.

D3. Rebuild the projected tally from saved carriers plus fixed/unaffected pending reservations, omitting only the mutable ideas being reassigned. Do not remove an entire site's carrier entry from an existing tally: a URL can also be saved on that site or reserved by an idea that stays fixed. Then call the existing selector over the full participating batch in deterministic config-site and existing-idea order, followed by new ideas. Admit each final list once. Keep same-site lists disjoint and the three-site cap charged once per site/URL, with saved-carrier reuse still free.

Recompute the existing groups' eligibility intersections and linked exclusions from their current source pages, preserving their `idea_id`, `replace_url`, `slugs`, outcome and planned metadata. Legacy slugs-less ideas retain their site-wide citing-page contract. Do not regroup a pending idea's sources in this reservation fix.

D4. Put the re-share/rewrite and append decision in the shared opener/recording path used by both predeploy swaps and rebalance, against the locked current ledger. The drain path is precedent for replacing pending candidate arrays, but it is not itself a batch allocator. The present mains plan from `ctx.ledger`, and their locked callbacks mainly recheck coverage. That is not enough for a new multi-idea reservation rewrite.

On successful matching, replace only the changed mutable lists and append genuinely new groups together. On exhaustion, append no new idea and commit no partial fair-share reassignment. Preserve the existing withdrawal persistence and mandatory drain behavior, including explicit unreplanned-drain failures. A rerun with no new group or withdrawal taint does not re-share or rewrite anything. Never edit page bodies, eligibility or saved dilutors here.

Cost: more local source/choice reads and one joint selection over mutable same-site work. No extra paid rejudgment for a currently valid choice. New ideas need their normal choice judgment. A stale choice already needs rejudgment, and a withdrawal drain can still invalidate prior paid work as it does today. Fixed choices can impose an existing-lane sequencing stop.

## Rejected options

O1. Reserve exactly one candidate, remove pass 2, or use an arbitrary fixed limit such as two. A singleton reduces the choice judge's options and can turn a viable second candidate into a null rejection. Any fixed limit greater than one can still exhaust a small pool, and even one old reservation can block a later idea whose only possible URL it holds while the first idea has alternatives. Matching all mutable work addresses that case without guessing a quota.

O2. Re-share every pending idea, including valid choices, on each append. Changing the ordered candidate array invalidates the existing choice even when its selected URL still fits. That introduces repeat paid judgments and can disturb already-swapped source resolution.

O3. Give pending ideas overlapping lists, or count only their eventual chosen URL before it is chosen. Independent judges can pick the same URL on a site, breaking fair-share's disjointness and leaving swap application inconsistent. Across sites, unreserved offers can exceed the carrier cap. Every currently live offered candidate must remain reserved.

O4. Release a valid choice's unused alternatives while leaving its recorded ledger list unchanged, or rewrite its choice file to match a smaller list. The first violates the live-list reservation contract. The second manufactures a different judgment binding. Relaxing positive-choice validity is a separate design change, unnecessary to resolve unchosen hoarding here.

O5. Widen fit after every after_reserved/after_cap exhaustion, or require a full content cycle between all withdrawals. #573 has positive eligibility already. Re-sharing solves the unchosen case locally; completing fixed chosen work is needed only when that constraint actually blocks allocation.

## Evidence

All read on 2026-11-08. Tests were inspected, not executed.

F1. Tier `operator`: intake #573 reports one site-10 pending idea with 23 candidates, a later withdrawal failing despite 24 eligible URLs, and ineffective fit widening. The report does not establish whether the earlier idea has a valid choice. It supports reclaiming mutable reservations but cannot establish that invalidating a paid choice is required.

F2. Tier `better-than-training`: `dilutor-opener.ts`, `selectSwapCandidates` and `passOneMatching`. Pass 1 solves a constrained assignment; pass 2 offers remaining capacity round-robin. Earlier pending lists are currently excluded before matching, explaining why fairness within one call does not extend to later same-site arrivals. Selector tests cover greedy-blocked matching, carrier reuse, disjoint lists and pass-2 alternatives.

F3. Tier `better-than-training`: `subroutines/units/dilutor-choice.md`, unit instructions. The judge selects one candidate fitting every supplied source body or null. `finalize-network.ts`, `resolveCycleSite`, records null as `NO_REPLACEMENT_CHOSEN`. Both openers use `repeatsRejectedCandidates`; the same rejected ordered list triggers `REBALANCE_SAME_CANDIDATES`, including in predeploy.

F4. Tier `better-than-training`: `update-units.ts`, `isValidChoiceFile` and `resolveDilutorEntry`. Validity requires exact ordered candidates, cycle/idea identity, grouped source membership and current body validity. Already-swapped bodies remain resolvable. Tests explicitly reject reordering, added candidates and a post-drain subset. Therefore shrinking a valid idea is not free under the current contract.

F5. Tier `better-than-training`: `dilutor-contract.ts`, `projectedDilutorTally` and `maySiteTakeUrl`. Saved carriers and every pending candidate contribute site reservations. The count is per site, and existing carriers reuse without new cap cost. Rebuilding the tally without mutable ideas preserves these distinctions.

F6. Tier `better-than-training`: `recordSwapIdeas`, `pendingIdeas`, `coveredCitingSlugs`, and update-cycle.ts `drainPendingIdeaUrls`. Existing code rewrites pending arrays under the ledger mutation, tracks full drains and preserves group coverage semantics. Both openers currently call the same selector but primarily plan new ideas, not old mutable groups.

F7. Tier `better-than-training`: fair-share-candidates brief Done-criteria/design Leaf architecture/plan Decisions; dead-url-withdrawals (#551) brief Done-criteria; dilutor-page-groups (#543) brief Done-criteria. They require disjoint lists, cap safety, persisted withdrawal subtraction, unchanged reruns and stable page-group/choice bindings. Re-sharing must preserve these functional contracts while extending fairness across calls.

F8. Tier `better-than-training`: runbook Commands, predeploy_dilutor_swap and rebalance_dilutors. The existing content-review update lane completes chosen work. Reservation/cap shortage is explicitly distinct from page-level fit shortage. Signposts 4a/6a require existing recovery routes and named halts.

## Pitfalls and removers

R1. Old pending reservations remain in the tally during re-sharing and recreate the reported starvation. Rebuild from saved carriers and all fixed/unaffected ideas, excluding the precise mutable entries. Include those entries in the matching batch, then reserve their final lists once.

R2. A valid choice is silently made stale, or a stale file is treated as fixed. Use the existing semantic choice resolver after withdrawal subtraction. Preserve valid positive and null choices. Keep existing withdrawal-triggered invalidation rather than inventing a new validity exception.

R3. A later narrow idea fails even though an earlier mutable idea can move. Re-run pass-1 matching over both, not just a round-robin trim of the earlier list. Proof case: old idea can use A/B and held both; new idea can only use A. Old must move to B, new gets A.

R4. New allocation uses a stale pre-lock snapshot or commits only some changed lists. Plan and record against the locked ledger as one shared batch. A failed reassignment cannot publish half of a new reservation layout. The already-recorded withdrawal remains effective.

R5. Reordering candidate arrays bypasses rejected-list detection or churns choices. Preserve deterministic ordering and no-op reruns. A repeated identical rejected pool still halts with the existing remedy. Do not invent a new idea ID merely to evade rejection history.

R6. Resharing changes group members or crosses a deployed/closed entry. Retain existing group/legacy-source contracts, never rewrite completed outcomes, and keep existing never-deployed/open-entry eligibility. Valid fixed choices can still cause a sequencing halt, as D2 states explicitly.

## Questions missing from the fork

Q1. If a valid choice's broad list blocks a new idea, is finishing that existing work acceptable, or must unused alternatives be reclaimable immediately? The latter requires an explicit change to choice binding and reservations. It is not a free consequence of fair sharing.

Q2. Should future work extend reassignment to unchosen reservations on other sites when those consume all global cap slots? This fork's reported case and proposed re-share scope are same-site. No claim is made that it maximizes choices over every pending idea in the network.
