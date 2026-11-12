# Slot B final-shape check, 2026-11-12, HEAD 7ec8aee5c6

## reconcile-forward

- F20: R1's “reset in this run” plus R2 does not survive a crash after pending deletion for a holder outside `affectedSites`. Reachable sequence: a domain_ready-prior pending holder serves its identified attempt with changed inputs; another site's cycle is the latest affected set; reset atomically writes domain_ready + failed deploy row, deletes pending, then the process dies before redeployment. Next invocation sees no pending and never selects this site, so neither shortcut's latest-entry condition runs and the network can report DONE while the superseded Worker still serves. This is a gap in the added crash mechanism, independent of the earlier closed-cycle/preflight dissent. Keep the reset pick, but derive the replacement obligation across invocations from the reset entry until a completed replacement, rather than only tracking resets made during the current process. Evidence T2, read 2026-11-12: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` `resetPendingAttempt`; `scripts/run-network.ts` `runNetworkDeploy`; `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` `affectedSites`; `test/redeploy-reconcile.test.ts` “a reconcile-halted pending holder outside the affected set forces NETWORK_INCOMPLETE” already constructs a deploying holder excluded from the latest affected set.

## public-liveness

none
