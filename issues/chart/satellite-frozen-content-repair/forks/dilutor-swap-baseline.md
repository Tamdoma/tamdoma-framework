# Dilutor swap baseline

## Question

Q1. #362: reuse update-cycle swap semantics with a pre-deploy finalized-content baseline, or add a separate pre-deploy swap lane?

### Carries

- No liveness bypass: 401/403/429 stay unverified.
- No hand edits of frozen content and no false evidence.
- Related: [split](split.md).

## Findings

- Both maps pick reuse: `run-drip-cadence.ts` `baselineFor` needs a deploy baseline, `network-plan.ts` `checkDrift` rejects unrecorded swaps, and content-review re-entry exists (`satellite-network-v2.md` "Entry"). A separate lane duplicates eligibility and accounting. No liveness bypass. (A,B)
- Maps: `issues/chart/hook-evidence-integrity/slots/map-merged.md` K3, `map-B.md`.
- Fork exchange 2026-10-23: blind notes `slots/dilutor-swap-baseline-B.md`, merged `slots/dilutor-swap-baseline-merged.md`, rebuttal `slots/dilutor-swap-baseline-rebuttal-B.md`. Tier: better-than-training, inspected code on main, read 2026-10-23.
- The content lane already runs an open cycle's `dilutor_refresh`: `prepare-briefs.ts` `resolveSiteIdeas`, `verify-network.ts` `updateFindings` (`dilutor_choice_stale`, `dilutor_swap_pending`), `finalize-network.ts` `resolveCycleSite` → `applyDilutorSwaps`. First deploy already closes any open entry (`deploy-core.ts` finish path, `closeCycleSite(..., "deployed")`). (A,B)
- Every current baseline consumer acts only on a deployed baseline: `deploy-core.ts` `maybeHashIdenticalUpdate` (live sites), `discard-update.ts` `main` (deployed snapshot, halts without one), `network-plan.ts` `checkDrift`. (A; B withdrew the retained content copy in rebuttal D1)
- `affectedSites()` limits every downstream phase (render, photo gate, review, deploy) to open cycle sites, so a cycle naming only the citing sites would skip unbuilt sites at first deploy. An entry per never-deployed site with empty ideas keeps membership with no consumer change. (A; B accepted in rebuttal D2)
- F1 (B): `isValidChoiceFile` binds the choice to each source body's hash, and `resolveCycleSite` records `applied` only for a valid choice whose bodies already link the replacement. The swap repair rewrites those bodies, so the choice may go stale before `applied` is recorded. The finalize test "applied" case sets the choice hash to the already-swapped body (`test/finalize-network.test.ts`), so the real order (judge on old body, then rewrite) is unproven. (A confirmed by reading)
- Q1 (B): `verify-network.ts` `main` emits repair briefs through gate-repairs and does not call finalize; which step records the applied outcome on a `--at content-review` entry is not shown by inspected code.

## Taken

A's pick (autopilot, 2026-10-23): **O1 reuse**, shaped as follows. Reason: the swap engine (choice unit, swap repair, finalize replay, deploy close) already exists; only the opener and the never-deployed baseline are missing, so the fix adds one small entry point instead of a lane.

1. A dedicated opener takes `network_id` and the failed URL. It finds every citing page on every never-deployed site, builds candidates, and calls `openUpdateCycle()` inside the ledger lock with pending `dilutor_refresh` ideas. It writes no drip bookkeeping.
2. Membership: the opener writes a cycle entry for every never-deployed site, with empty `ideas` where nothing cites the URL. `affectedSites()` and its consumers stay unchanged. Entries close on each site's first deploy through the existing finish path.
3. Baseline: `CycleSite` gets a typed baseline union, `deployed {revision, dist_tree_hash} | none`. No placeholder hash fills a deployed field, no retained content copy, and no deployed snapshot is published before a real deploy. Pre-deploy discard stays refused by its existing halt.
4. Candidates: `dilutor-eligibility.json` validated with `assertFitCurrent()`; per site, the intersection of eligible URLs over every page citing the failed URL, minus the failed URL and URLs already cited on any source page. An empty set halts before any write, naming site and URL. The choice unit may still choose null.
5. No liveness probe in the opener. The existing network-build liveness audit stays the one barrier; a dead replacement is swapped by running the opener again.
6. Repeated failures: while a pre-deploy cycle is open, the opener appends a `dilutor_refresh` idea to the open entries instead of halting `UPDATE_CYCLE_OPEN`. Nothing closes the cycle early.
7. Entry: the existing `--at content-review` re-entry; network-plan does not rerun. Which step records the applied outcome on that entry is open for the plan (B Q1), proven by the criterion below.
8. Binding done-criterion (B F1): a one-page swap run in the real order (choice judged on the old body, swap repair rewrites it) ends with `dilutors.json` swapped, the ledger outcome `applied`, no link to the old URL, and valid evidence. If the existing choice-hash transition blocks it, the leaf fixes that transition.

Rejected: O2 separate lane (duplicates choice, repair, outcome and replay); O3 loosening cadence's deploy gate (live-only membership, drip bookkeeping, drops unbuilt sites); O4 re-fit or hand edits (rewrites every page or leaves no record); O5 liveness bypass or hash restamp (locks). B's retained content baseline and opener probe were withdrawn by B in rebuttal. Standing consultant dissent: none.
