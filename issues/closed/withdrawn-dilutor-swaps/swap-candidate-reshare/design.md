# Design: swap-candidate-reshare

## Binding decisions, verbatim

Signposts (A's picks under full autopilot, verbatim from forks/signposts.md `## Taken`):

A's picks under full autopilot (operator words "Full autopilot mode (signposts autopilot, too)", door pane t3k 2026-11-08), not operator words:

1a, 2a, 3a, 4a, 5a, 6a, 7a.

Account: this session puts first removing failures at their source with the fewest new parts, keeping consumers independent and normal runs free of new spend. It gives up full feature builds (#575 shared memory, #576 a paid generation lane by default), new repair commands and waiver switches. No handed chart is dropped.

### reservation-size (forks/reservation-size.md `## Taken`, verbatim)

A's pick under full autopilot (not operator words), 2026-11-08: **1a**.

Decision: every opener run (predeploy swap and rebalance, shared opener path) selects over its new ideas plus every pending `dilutor_refresh` idea on never-deployed sites with open entries that has no currently valid choice after withdrawal subtraction (resolveDilutorEntry/isValidChoiceFile, not file existence), network-wide. The projected tally is rebuilt from saved carriers plus fixed and unaffected pending reservations, omitting only the mutable ideas. Pass 1 then pass 2 as today; reservation size is the resulting fair share. Changed candidate arrays are replaced and new groups appended together under the locked ledger; exhaustion commits no partial reassignment and halts with the existing counts.

Binding avoidance mechanisms: valid choices (positive or null) keep list, order and choice bytes; a fixed list that blocks a new idea halts naming that pending idea with the existing content-review/choice/finalize lane as remedy; only candidate arrays change, never idea identity, source group, repair intent, outcomes, deployed or closed entries, or rebalance keeper membership; deterministic order, and a run with no changed list, new group or mandatory drain writes nothing (no ledger bytes, no empty cycle); same-site lists disjoint and the 3-site cap charged once per site/URL.

Reason: fairness across appends, not only within one run, removes the starvation class at the selector (signposts 5a, 6a).

Rejected: one candidate or a fixed bound (fewer judge alternatives; any constant exhausts a small pool); overlapping pools or reserving only the eventual pick (same-site double choice, cap overrun); re-share or shrink valid choices (invalidates paid choices); same-site-only re-share (B, withdrawn: other sites' pass-2 reservations still starve); widen fit (#573 had positive eligibility).

Standing dissent: none.

Drawing:

```text
run N+1: new ideas + unchosen pending ideas (all sites)
   tally = saved carriers + fixed reservations
   pass 1: one each (max matching)  -> pass 2: round-robin leftovers
   unchanged? -> write nothing
```

Excluded: the verify-network withdrawn-link check (forks/withdrawn-link-check.md) belongs to withdrawn-link-halt.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Use small selector checks for matching and cap arithmetic, and existing real predeploy/rebalance invocations over temporary fixture roots for sequential appends, persisted rewrites, fixed-choice preservation and no-op writes. Reuse existing fixture and cleanup helpers; no new machinery or model call. (A,B) Criteria 2-4 are consequential edges written at charting. One deliberate break: keeping pending lists as exclusions turns criterion 1 red.

## Leaf architecture

Owned surfaces: `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (selectSwapCandidates callers, recordSwapIdeas, pending idea collection, tally rebuild), `predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts` call sites, `update-cycle.ts` only where the drain must coexist, `.claude/workspaces/seo/satellite-network/runbook.md` predeploy_dilutor_swap and rebalance_dilutors text, and tests.

Literal behavior: mutable ideas = pending dilutor_refresh ideas on never-deployed sites with open entries for which `resolveDilutorEntry`/`isValidChoiceFile` yields no valid choice after withdrawal subtraction; they enter selectSwapCandidates as ideas (with recomputed eligibility intersections and linked exclusions from their current sources, preserving idea_id, replace_url, slugs) instead of `pendingBySite` exclusions; the tally comes from `projectedDilutorTally` minus exactly the mutable ideas' lists; ideas ordered config-site, existing ideas, then new.

State changed and consumers: pending ideas' `candidate_urls` can change. Consumers: dilutor-choice units (`update-units.ts` isValidChoiceFile binds the exact list: only unchosen ideas move), verify-network applyDilutorResolutions and updateFindings, finalize-network, `repeatsRejectedCandidates`. Open for the plan: whether the existing early no-write return in both openers covers the new no-op rule or needs a compare of proposed against current lists.

Exclusions: valid choices, deployed or closed entries, completed outcomes, rebalance keeper selection, eligibility and saved dilutors unchanged.
