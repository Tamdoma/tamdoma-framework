# Merged map: first-publish-attempt (#562)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (A,B,C,D)

- Stocks: `deploy_pending.json` (`attempt_id`, `prior_state`, `previous_version_id`, `uploaded_version_id`, `started_at`, hashes), the Cloudflare Worker (versions, active deployment, triggers), `deploy_log.json` and the ledger.
- Flows: first publication (`prior_state: domain_ready`) runs one `wrangler deploy`, and the version id is parsed from stdout after it returns; redeploy runs `versions upload --tag <attempt>` then `versions deploy`; a rerun reconciles first (`reconcilePendingSite`), then resets (`resetPendingAttempt`) and deploys again, or finishes.
- (D, from the pinned wrangler 4.54.0 `cli.js`) `deploy` creates the Worker and activates an untagged version, then runs `triggersDeploy` (workers.dev and custom domain) before it prints `Current Version ID:`. A trigger failure (D: eventual-consistency 10007 on a brand-new script, matching site-9) throws after activation with no id printed. (C,D) `deploy` takes no `--tag` or `--message` at 4.54.0.
- Loop: the first publication records nothing tying the active version to the attempt; reconcile halts; the only exit is a manual Worker delete, after which reset and a fresh deploy succeed (intake).

## Today's reconcile for a first publication (A, deploy-core.ts `reconcilePendingSite`)

1. no active deployment: reset.
2. `uploaded_version_id` recorded and active: finish; recorded but a different version active: halt.
3. no id recorded and active `created_on <= started_at`: reset, so a pre-attempt version on that Worker name is overwritten by the next deploy (C: pinned in redeploy-reconcile.test.ts "pending with no deployment").
4. no id recorded and active created after `started_at`: halt `DEPLOY_RECONCILE_UNRESOLVED`. This is #562.

## Q1 identity for a first publication (B,C,D agree; A raises an alternative)

- O1 (B,C,D pick) one tagged pipeline for first and later publications: `versions upload --tag`, record the id, `versions deploy`; reconcile by tag for every pending, deleting the first-publication id derivation. Cost (B,C,D): custom-domain attach must move out of `wrangler deploy` (`wrangler triggers deploy`, experimental at 4.54.0 (C), or the `/domains/records` REST call (D)), inside `finishActivatedDeploy` so a crash between activation and attach repairs on rerun (C); whether `versions upload` accepts a Worker that does not exist yet is unknown (B,C,D); a custom-domain proof needs a real hostname on an account zone, a new operator approval (B,C,D); non-network lanes keep `deployWorker` (C,D).
- O2 (A) keep `wrangler deploy`; delete step 3's timing compare and step 4's halt: a first publication with no recorded version id has nothing to adopt, so reconcile resets and the rerun deploys again over whatever is active. Nothing unproven is adopted: the redeploy runs the normal path and must pass liveness. Accepted cost: a version another actor published to that Worker name inside the attempt window is overwritten, the same exposure step 3 already accepts before the window. Step 2's recorded-but-different halt stays (it is evidence of another actor). Proof stays inside the approved throwaway: `wrangler deploy` creates `tamdoma-proof-562`, a second `wrangler deploy` over it (the rerun over an orphan), `deployments status`, delete.
- Rejected by all: adopting an unrecorded version by timing or count (3a); embedding the attempt id in the shipped Worker (C).

## Q2 sites stuck today (7a)

- (C) under O1, a legacy pending with null ids and an untagged active version can never prove ownership; C picks reset and publish fresh over it, never adopt. (B,D) keep halting unless ownership is proven or the lock is read otherwise. Under O2 the legacy case and the new case are the same rule.

## Pitfalls

- (B,C) split deployments: only a 100% active version counts as ours. (C,R4) a Worker with versions but no deployment must read as absent (`readActiveDeployment`). (D) the replay fixture and live wrangler phrase "no deployments" differently; both must stay matched. (C,G3) dry-run call counts must not change silently. (B,D) `deploy_pending.json` is a TS type only, no schema.

## Where slots differ

- Q1: O1 (B,C,D) versus O2 (A).
- Q2: reset over legacy orphans (C) versus halt (B,D).
