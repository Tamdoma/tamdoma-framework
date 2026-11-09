# reservation-size

## Question

How many candidates does a pending dilutor_refresh idea reserve, keeping fair-share non-overlap and the carrier cap (#573)?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section link-plan-drift.

## Findings

Merged A/B notes: slots/reservation-size-merged.md; B rebuttal: slots/reservation-size-rebuttal-B.md (B withdrew same-site-only scope; accepts recompute on every run with a no-write no-op).

- better-than-training · dilutor-opener.ts selectSwapCandidates/passOneMatching: pass 1 max-flow matching under the cap, pass 2 round-robin; earlier pending same-site URLs excluded before matching (A,B), read 2026-11-08.
- better-than-training · dilutor-contract.ts projectedDilutorTally counts pending candidate_urls as per-site carriers; DILUTOR_MAX_SITES_PER_URL = 3; carrier reuse free (A,B).
- better-than-training · update-units.ts isValidChoiceFile/resolveDilutorEntry bind the exact ordered list, identity, group membership and body validity (A,B).
- better-than-training · subroutines/units/dilutor-choice.md: one candidate fitting every source or null; finalize-network.ts records null as NO_REPLACEMENT_CHOSEN (A,B).
- better-than-training · issues/closed/recorded-plan-fit/fair-share-candidates design Q3 kept pass 2 and rejected a list bound; dead-url-withdrawals criterion 5 requires no change on untainted reruns (B).

### Charting proof P2 (2026-11-08)

- command: `bun <scratchpad>/proofs.ts` calling `selectSwapCandidates` from `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`.
- inputs: one idea on site s10 with 6 eligible URLs and an empty tally; then a second s10 idea with the same pool, the first list as its pending list and those URLs carried by s10.
- identity: local operator shell, no credentials. version: framework 654ed8b6a2, bun 1.4.4.
- result: first list holds 6 of 6; second idea exhausted with counts eligible_on_citing_pages 6, after_linked 6, after_cap 0, after_reserved 0 (reproduces #573's shape).
- cleanup: none needed (pure call, scratch script deleted).
- limits: proves today's selector behavior only; the re-share and no-op rules are the leaf's own criteria.

### Base observation (2026-11-08)

- command: `NO_COLOR=1 bun test ./<file>` at framework 654ed8b6a2, bun 1.4.4, local shell, no credentials.
- result: .claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts (9 pass); 0 fail.
- cleanup: none needed. limits: today's cases at the base only.

### Base observation, leaf review follow-up (2026-11-08)

- command: `NO_COLOR=1 bun test ./<file>` at framework 654ed8b6a2, bun 1.4.4, local shell, no credentials (B's leaf review F3/F9).
- result: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts (18 pass); .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts (23 pass); .claude/skills/write-satellite-content/test/update-units.test.ts (14 pass); 0 fail.
- cleanup: none needed. limits: today's cases at the base only.

## Taken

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
