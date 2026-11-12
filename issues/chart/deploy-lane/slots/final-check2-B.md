# Slot B second final-shape check, 2026-11-12, HEAD 7ec8aee5c6

## reconcile-forward

- F21: R3's `recorded` predicate is insufficient to finish regardless of current dist. Reachable renderer state: activation and passing deploy-log write succeed, then the process stops before snapshot publication; the operator rebuilds, and reruns. `finishActivatedDeploy.recorded` passes for the old active version/build, but the remaining `publishSnapshot` copies today's site tree and stamps the old pending revision/dist hash. This creates a snapshot of undeployed files and can close the update cycle against false provenance. R3 must distinguish the recorded deployment from unfinished source-sensitive work: never publish changed sources under the pending hashes. An already-valid matching snapshot and a missing snapshot require different handling. Evidence T2, read 2026-11-12: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` `finishActivatedDeploy` writes the log before snapshot publication, and `recorded` checks no snapshot; `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` `publishSnapshot` copies the current siteRoot without comparing its dist/build hashes to supplied metadata. Existing `test/redeploy-reconcile.test.ts` “post-step crashes rerun the remaining finishing steps with no second deploy” includes the receipt/live-before-snapshot state; adding a rebuild at that point exercises the new R3 defect.

## public-liveness

none
