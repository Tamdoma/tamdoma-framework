# Upgrade recovery: merged notes

Sources: A's own inspection 2026-10-23 and `upgrade-recovery-B.md`. Paths relative to `.claude/skills/dev-render-satellite/scripts/`.

## Q1. #374 unfinished upgrade

- Pick: a built upgrade-listed target plans `to_version` whatever its file version; the three-way branch in `variant-assignment.ts` `ensureNetworkAssignments` step 1 and its "matches neither" halt go. Step 2 still validates slots and profile against the target table. Cost: one branch removed plus recovery tests. (A,B)
- Same rule for the non-target branch of step 1, which today keeps `raw.rendererVersion` when an upgrade-listed file holds a third version, so the occupancy group would be wrong in a subset render. Make it `upgradeListed ? to_version : raw.rendererVersion`. (A)
- Rejected: write assignments only after render. Photo gate needs the file before prepare, frozen bundles read it before render, and it does not recover files already stranded. (A,B)
- Evidence: better-than-training, inspected `ensureNetworkAssignments` steps 1-2 and `render-sites.ts` `resolveRendererVersion` (upgrade intent beats build record), 2026-10-23. (A,B)
- Pitfalls: keep the no-upgrade mismatch halt, module/profile/theme-mode validation and source parsing (design parts). Done-criterion: record A, file B, upgrade to C migrates with slots and source kept; an incompatible target module still halts before writes; a repeat C run writes nothing. (A,B)
- B's added question (cancel a failed upgrade back to the recorded renderer): A answers that the existing route covers it. A rerun without upgrade halts with "pin the old renderer or request renderer_upgrade", and an upgrade request to A's version migrates the file back under the same rule. No new fork. (A)

## Q2. #365 built seed duplicates

- Pick: a site is releasable when it is a render target, listed in the upgrade, and `source=seed`, even when built. Same rule in the pair dedupe and the profile dedupe (`protectedFlag` defined twice). Review/fixture records and every untouched site stay protected and win collisions. Existing draws, capacity checks and target-only writes stay. Cost: one shared predicate, regressions. (A,B)
- Rejected: a separate reassignment operation. More flags and a second route while the upgrade route still deadlocks. Releasing all built seeds on ordinary repair changes sites nobody asked to change. (A,B)
- The surviving two-protected-holders halt names the route: list the colliding seed sites in an upgrade (same version allowed). (A,B)
- Pitfalls: same-version upgrade must work (step 1 accepts file at `to_version`); repeat runs stable; insufficient pools halt before writes; legacy profileless built seeds gain distinct profiles. Done-criteria as listed in B's notes. (A,B)

## Q3. Prepass failure accounting

- Pick: a halt from `planFavicons` or the `ensureNetworkAssignments` prepass in `render-sites.ts` `renderSites` appends one failed `network-build` phase_log entry through `appendPhaseLog`, then rethrows the original halt. No site-render entry, no `dev_source` ledger write, `RENDERER_VERSION_UNAVAILABLE` deferral unchanged. (A,B)
- Why it matters beyond the report: `cast-satellite-status-report/scripts/gather-network-state.ts` reads the latest failed entry as the halt, so without an entry STATUS shows the previous run's halt. (A)
- Rejected: exit-code-only (stale status), wrapping all of `renderSites` (duplicate receipts, breaks intentional no-write guards). (A,B)
- Open, deferred: other early validation failures stay as they are. (B)

## Points where slots differ

- None on picks. A adds the non-target branch consistency in Q1 and answers B's cancellation question with the existing route.
