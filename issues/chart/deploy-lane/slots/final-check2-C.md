# Second final-shape check: deploy-lane, slot C

## reconcile-forward

- FC1 R3 fails on a reachable state: crash after the deploy log is written but before the snapshot step, then a rebuild. `finishActivatedDeploy` (`deploy-core.ts`) with `recorded` true still runs `publishSnapshot(site_root, revision: attempted_build_record_hash)` when the snapshot is missing or stale, so it would snapshot the rebuilt sources under the old revision, and it closes whatever `openCycleSite` returns, which after a republish rebuild is the new cycle's open entry (`satellite-network/lib/update-cycle.ts`), marking the undeployed rebuild's cycle "deployed". R3's "whatever the current dist" may only skip the dist compare when the snapshot already records the attempted revision and no newer cycle entry is open; otherwise snapshot and cycle steps must not run.
- FC2 Debt rule needs two precisions or it breaks existing ledgers: (a) the debt marker must be the new distinguishable reset entry only (`event_type` exists on phase-log entries in `libraries/ledger.ts` `appendPhaseLog` and `satellite-ledger.ts`, so no schema change), never the legacy `DEPLOY_PENDING_RECONCILIATION` code, which reconcile halts and post-pending failures also write (`deploy-core.ts` `recordReconcileHalt`; `subroutines/validation/post-deploy/index.ts` `recordDeployFailure`), or built networks holding such an old entry after their last completed deploy suddenly owe one; (b) debt adds a site to the candidate set only, and the existing loop guards in `run-network.ts` `runNetworkDeploy` (`domainReadyForDeploy`, `DEPLOYABLE_STATES`) must still apply, or a halted or handed-off site with an old reset entry gets a deploy attempt.
- Q3 placement: none.

## public-liveness

- FC3 Once-per-host resolution must keep every returned address, not pin the first: each DoH answer carries two anycast addresses (fork Findings P1), and `checkLiveness` (`subroutines/validation/liveness/index.ts`) retries the GET up to 60 times, today re-resolving through the hostname each attempt. Pinning all attempts to address[0] makes one edge node that is not yet serving the fresh certificate fail the whole check while the second address serves. Resolve once, then fail over across the returned addresses across attempts (the `domain-readiness.ts` probe-all-candidates pattern).
- Query shape, per-request cap, seam shape, shutdown consumer: none.
