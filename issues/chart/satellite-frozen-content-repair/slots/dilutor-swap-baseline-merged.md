# Dilutor swap baseline: merged notes (A, B)

Sources: A's own research 2026-10-23; B's blind notes `slots/dilutor-swap-baseline-B.md`.

## Options

- **O1 reuse `dilutor_refresh` and the existing choice → repair → finalize loop, opened before first deploy by a small dedicated opener.** (A,B) The content lane already handles an open cycle end to end: `prepare-briefs.ts` `resolveSiteIdeas`, `verify-network.ts` `updateFindings` (`dilutor_choice_stale`, `dilutor_swap_pending`), `finalize-network.ts` `resolveCycleSite` → `applyDilutorSwaps`. First deploy already closes an open entry (`deploy-core.ts` finish path calls `closeCycleSite(..., "deployed")` for any site with an open entry). Cost: an opener, a baseline type change, correct site membership.
- **O2 separate pre-deploy swap lane.** Rejected (A,B): duplicates choice, repair, outcome and replay rules.
- **O3 loosen cadence's deploy gate in `run-drip-cadence.ts`.** Rejected (A,B): membership is live-only, the commit carries drip bookkeeping, and `affectedSites()` would then drop unbuilt sites.
- **O4 redraw/re-fit the network or hand-edit frozen files.** Rejected (A,B): a fresh plan re-allocates every dilutor and rewrites every page; hand edits leave no recorded outcome.
- **O5 bypass liveness or restamp hashes.** Rejected by lock (A,B).

## Where A and B differ

- **Baseline for a never-deployed site.**
  - B: a typed union `deployed {revision, dist_tree_hash} | finalized_content {tree_root, tree_hash}`, with an immutable retained copy of finalized content so discard can restore it.
  - A: a typed union `deployed {revision, dist_tree_hash} | none`. No retained content copy. Every current baseline consumer only acts on a deployed baseline: `deploy-core.ts` `maybeHashIdenticalUpdate` (live sites only), `discard-update.ts` (restores a deployed snapshot and halts without one), `network-plan.ts` `checkDrift` (runs against a deployed snapshot). A content copy is a second snapshot mechanism with no consumer except a pre-deploy discard nobody asked for. Pre-deploy discard stays refused with its existing halt.
- **Site membership (R1).**
  - B: separate repair membership from the network's pending first-deploy set.
  - A: the opener writes an entry for every never-deployed site, with empty `ideas` for sites that cite nothing dead. `affectedSites()` then still returns every pending site, deploy closes each entry on first deploy, and no consumer of `affectedSites()` changes.
- **Candidate probing.**
  - B: the opener probes candidates with existing liveness rules before writing.
  - A: no probe in the opener. The existing network-build liveness audit stays the one check; a dead replacement is swapped by running the opener again. This keeps outside calls out of the leaf.

## Agreed details (A,B)

- Candidates: `dilutor-eligibility.json` validated with `assertFitCurrent()`; per site, the intersection of eligible URLs over every page citing the failed URL, minus the failed URL and URLs already cited on a source page (`applyDilutorSwaps()` skips pages already containing the replacement). Empty set halts before any write, naming site and URL. The choice unit may still choose null.
- Entry: `--at content-review` re-entry already exists (`satellite-network-v2.md` "Entry"); network-plan does not rerun.
- Repeated failures (B Q2): while a pre-deploy cycle is open, running the opener for another URL appends a `dilutor_refresh` idea to the open entries instead of halting `UPDATE_CYCLE_OPEN`; the cycle stays open until each site's first deploy.
- Invalidation: changed bodies flow through the existing producers; photos on changed inline-placed pages go through #369's refusal and `done --placements`; build, audit and review rerun.

## Pitfalls and what removes each

- R1 unbuilt sites skipped at first deploy: entry per never-deployed site (A) or separate membership (B); done-criterion with a multi-site fixture where only some sites cite the dead URL.
- R2 a content baseline posing as a deploy: typed baseline union; no deployed snapshot is published before a real deploy.
- R3 sources change mid-cycle: existing source-bound choice files (`isValidChoiceFile` body hashes) already re-judge.
- R4 empty or duplicate candidate: halt before writes; exclude already-cited URLs.
- R5 earlier swaps lost on a second failure: append to the open cycle, never close early.

## Open questions

- Does content-verify's repair loop run finalize's `resolveCycleSite` so the applied outcome and `dilutors.json` swap are recorded on a `--at content-review` entry, or must the entry be earlier? Open for the plan if unresolved.
