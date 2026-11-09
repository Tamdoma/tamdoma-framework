# Design: withdrawn-link-halt

## Binding decisions, verbatim

Signposts (A's picks under full autopilot, verbatim from forks/signposts.md `## Taken`):

A's picks under full autopilot (operator words "Full autopilot mode (signposts autopilot, too)", door pane t3k 2026-11-08), not operator words:

1a, 2a, 3a, 4a, 5a, 6a, 7a.

Account: this session puts first removing failures at their source with the fewest new parts, keeping consumers independent and normal runs free of new spend. It gives up full feature builds (#575 shared memory, #576 a paid generation lane by default), new repair commands and waiver switches. No handed chart is dropped.

### withdrawn-link-check (forks/withdrawn-link-check.md `## Taken`, verbatim)

A's pick under full autopilot (not operator words), 2026-11-08: **1a**.

Decision: after applyDilutorResolutions and updateFindings, verify-network compares the current parsed bodies (`bodyLinks`, exact URL, outside the generation-hash gate, whatever the manifest calls the link) of every configured site's written pages against the ledger's `withdrawn_dilutors`; peers are read without joining the writable affected set; unwritten planned pages are not evidence. A hit on (site, slug, URL) is covered only when this run emits an actionable existing repair for it: `dilutor_choice_stale` with a nonempty, withdrawal-free candidate list and the page in the idea's group, or `dilutor_swap_pending` with a healthy, non-withdrawn selected replacement. Choice or swap repairs that cannot act (empty or tainted list, withdrawn selected replacement) are not emitted; their rows join the uncovered set. Uncovered hits halt with a named code (for example `VERIFY_WITHDRAWN_DILUTOR_LINK`) listing URL, site, pages and remedy, ordered like DILUTOR_SITE_OVERLAP (only when no other repair buckets remain; rows shown in output meanwhile). Remedy: `predeploy-dilutor-swap.ts <network_id> <url>` for never-deployed sites, publish cadence for deployed sites; no deployed-keeper exemption. Rejected (null) choices give no exemption.

Binding avoidance mechanisms: per-page coverage by an emitted repair, never a pending status elsewhere; assessment after rejections persist; body targets, not metadata; peers read-only; late ordering so the halt never suppresses actionable repairs; non-actionable repairs suppressed so the halt can fire; read-only check.

Reason: the owner of acceptance enforces the permanent withdrawal (signposts 1a, 6a) using the existing swap lane and opener as remedy (4a).

Rejected: generic writer repair (no authority to pick a replacement, loops); immediate halt (blocks the fixing lane); site-level exemption for any pending idea; metadata-only check; warn or waive.

Off route: withdrawn URLs left only in saved plans with clean bodies; live served-site audits (both B Q1/Q2, accepted by B).

Standing dissent: none.

Drawing:

```text
apply resolutions -> update findings -> scan bodies vs withdrawn set
   hit covered by emitted actionable repair? -> repair runs
   uncovered and no other buckets           -> halt + opener remedy
```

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

reservation-size is copied for its fixed-choice rule, which this leaf relies on when classifying stale and pending repairs; the selector change is owned by swap-candidate-reshare, not this leaf.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Proof uses bun tests in write-satellite-content's verify-network suite with fixture sites, as the DILUTOR_SITE_OVERLAP tests do; no model call. Criteria 3-5 are consequential negatives written at charting. One deliberate break: exempting any page with a pending idea turns criterion 5 red.

## Leaf architecture

Owned surfaces: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (main ordering after applyDilutorResolutions and updateFindings, a read-only peer body read, the withdrawal halt beside the overlap halt, and updateFindings' suppression of non-actionable choice or swap repairs), `.claude/workspaces/seo/satellite-network/runbook.md` (the halt and its remedy), and tests.

Literal behavior: withdrawn set = ledger `withdrawn_dilutors[].url` (ledger.schema.json); body targets from `bodyLinks` over each written page; coverage keyed by (site_id, slug, url); the halt uses `haltErr` with a code naming the withdrawal (for example `VERIFY_WITHDRAWN_DILUTOR_LINK`) and runs only when `buckets.size === 0`, like `DILUTOR_SITE_OVERLAP`; uncovered rows appear in the run's output while other buckets exist.

State changed and consumers: updateFindings no longer emits a choice or swap repair that cannot act. Consumers: repair dispatch (repairs.json), repair-links.md swap repairs, finalize-network. Open for the plan: how peers' written pages are enumerated without `loadSite` (manifest or sitemap inventory) and how a missing peer body file is reported through the existing read failure.

Exclusions: no change to the swap selector, saved dilutors cleanup or live-site audits (Off route). The withdrawal assessment makes no page, plan or peer-content writes. Existing resolution synchronization and verification/repair output writes retain their current owners. (A,B)
