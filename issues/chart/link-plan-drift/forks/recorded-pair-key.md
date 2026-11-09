# recorded-pair-key

## Question

What key decides that a recorded link-plan/dilutors pair is still valid on a network-plan rerun (#574)?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section link-plan-drift.

## Findings

Merged A/B notes: slots/recorded-pair-key-merged.md; B rebuttal: slots/recorded-pair-key-rebuttal-B.md (B withdrew its halt-on-written-content position; no remaining disagreement).

- better-than-training · network-plan.ts planSites recorded branch `if (!updateRun && isPlanRecorded(ledger))` loads both files with no comparison (A,B), read 2026-11-08.
- better-than-training · link-allocator.ts: only `generated_at`/`verified_at` come from `now`; counts by digestMod, order by hashOrder with lexical tie-break (A,B). network-plan.test.ts "a rerun with the same --now produces byte-identical artifacts" (A).
- better-than-training · `updateRun` means any cycle history exists (B). checkDrift protects snapshot sites only (B).
- better-than-training · verify-network.ts loadSiteInputs halts `PLANNED_PAGES_MISSING` when a planned slug is not woven; the links pass judges `client_link_missing`/`client_link_extra`, and repair subroutines list `dilutor_link_missing` and `outbound_link_unplanned` (A), read 2026-11-08. These are the existing checks that reconcile written content after a plan change.
- Fit bootstrap deadlock (A,B): moved to forks/replan-fit-pages.md.

### Charting proof P3 (2026-11-08)

- command: `bun <scratchpad>/proofs.ts` calling `allocateSiteLinks` from `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` on a review_or_comparison sitemap (home, topn_list, provider_review, about), 60 citations, seed `s1`, rank placement, branded anchor.
- inputs: the same arguments with `now` 2026-01-01 and 2026-11-08; then a changed `clientUrl`.
- identity: local operator shell, no credentials. version: framework 654ed8b6a2, bun 1.4.4.
- result: raw JSON equal `false`; with `generated_at` and `verified_at` masked equal `true`; changed client URL masked equal `false`.
- cleanup: none needed (pure call, scratch script deleted).
- limits: proves allocateSiteLinks alone; does not prove allocateEligibleDilutors or network-plan's full re-derive path with placement, anchors and the cap tally, which the leaf's own criteria prove.

### Base observation (2026-11-08)

- command: `NO_COLOR=1 bun test ./<file>` at framework 654ed8b6a2, bun 1.4.4, local shell, no credentials.
- result: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts (73 pass); 0 fail.
- cleanup: none needed. limits: today's cases at the base only.

## Taken

A's pick under full autopilot (not operator words), 2026-11-08: **1a**.

Decision: on a non-update recorded rerun (no cycle history), network-plan derives the link-plan/dilutors pair through the ordinary fresh allocation path (config order, same peer anchor totals, same evolving cap tally, never seeded from the recorded pair), masks `generated_at` and every `verified_at`, and compares canonical documents with array order kept. Match: the recorded bytes stay. Mismatch: both files are replaced together inside the existing phase A/B all-sites stage boundary. An allocation refusal halts with its existing code; never falls back to the recorded pair.

Binding avoidance mechanisms: masked comparison (an unchanged rerun with a different `--now` leaves both files byte-identical); update runs, appended pages, recorded append fits, swaps and checkDrift untouched; written content bytes never touched by network-plan, reconciled by the existing content-prep, writing and content-verify lane; a successful plan claims the plan contract only.

Reason: the derivation is the key, so every input the allocator reads is covered without a hand-kept list (signpost 5a). Decided by signpost 5a.

Rejected: 1b slug equality (misses client target URL, placement, rank/home slug, anchor type, eligibility, page kind); 1c stored input hash (schema bump, drifting dependency list); halt on written content (B, withdrawn: no existing check or recovery could clear it, signpost 4a); always reuse or warn (ships disagreeing files).

Standing dissent: none.

Drawing:

```text
rerun (no cycle history)
  derive pair from current inputs
  mask generated_at / verified_at
  equal? -- yes --> keep recorded bytes
         -- no  --> stage new pair (phase A), rename all sites (phase B)
```
