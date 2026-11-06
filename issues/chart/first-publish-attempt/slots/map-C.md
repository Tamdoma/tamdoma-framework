# Map C: first-publish-attempt (seat C, 2026-11-05)

Stocks: `deploy_pending.json` (`attempt_id`, `previous_version_id`, `uploaded_version_id`, `started_at`, hashes), the Cloudflare Worker with its versions and active deployment, `deploy_log.json`.
Flows: first publication runs one `wrangler deploy` (`deployWorker`, version id parsed from stdout after return); live redeploy runs `versions upload --tag <attempt_id>` then `versions deploy`; rerun reconciles via `deployments status` plus `versions view` tag.
Broken loop: `wrangler deploy` at 4.54.0 takes no `--tag` and no `--message`, so a first-pub version carries no attempt identity. A crash after Cloudflare activates it leaves both pending ids null, reconcile cannot prove ownership, halts by design, and only a manual Worker delete exits.

## Forks

K1. How does a first publication get an attempt identity?
- O1 (pick): first pub uses the same versions pipeline as redeploy (`versions upload --tag`, record `uploaded_version_id`, `versions deploy`). One identity mechanism, the second derivation in reconcile gets deleted. Cost: custom-domain attach must move somewhere (K3), and two unproven wrangler behaviors gate it (K2).
- O2: keep `wrangler deploy`, record the id sooner. Impossible: the id exists only in stdout after the call returns, and deploy accepts no tag or message flag at 4.54.0 (checked in the pinned `cli.js`).
- O3: keep `wrangler deploy`, let reconcile adopt an unrecorded active version by timing or count heuristics. Rejected by lock 3a: it can adopt another actor's publish and finish it under this attempt's hashes.
- O4: embed `attempt_id` in a Worker var or asset and read it back. Pollutes the shipped Worker, is a second identity mechanism, and asset proof needs a live fetch. Rejected.

K2. Does `versions upload` work on a Worker that does not exist yet? Does `versions deploy` then create the first deployment?
- Unknown from code: upload POSTs to `/workers/scripts/{name}/versions` with no existence pre-check in wrangler. Recordings cover upload and deploy only on an existing Worker. This gates K1-O1 and needs the approved proof run (P1 below) before any design locks.
- If upload refuses a fresh name, the fallback is creating the script first with a direct API PUT, then the tagged pipeline. Cost: a new external call, no existing helper (only a scripts list call exists in preflight), one more crash window between create and upload, and its own proof call. It still beats O3/O4.

K3. Where does custom-domain attach live once `wrangler deploy` is gone from first pub?
- Facts: `versions upload` and `versions deploy` do not apply triggers. Wrangler itself says trigger changes need `wrangler triggers deploy`, which exists at 4.54.0 (experimental) and reads `custom_domain` routes from config. Today `wrangler deploy` runs triggers internally after upload, before printing the version id.
- O1 (pick): run `triggers deploy` inside `finishActivatedDeploy` for `prior_state: domain_ready`, before liveness. Finishing steps are already shared and idempotent, so a crash between activation and attach recovers on the reconcile rerun. Cost: reconcile must render the wrangler config (it never does today), and every first-pub finish re-syncs all routes from config.
- O2: run `triggers deploy` only in the normal path after `versions deploy`. A crash in that gap leaves an active tagged version with no domain: reconcile finishes, liveness fails, pending stays, rerun loops forever. This recreates the bug class one step later.
- O3: run `triggers deploy` before `versions deploy`. May fail: the command assumes a current deployment, which a fresh Worker lacks. Needs proof (P1) and still leaves the same gap if it crashes after activation but the attach silently no-ops.

K4. Reconcile shape after unification.
- Pick: tag first for every pending, whatever `prior_state`: active at 100% with tag `attempt_id` means activated; active null or equal to `previous_version_id` means reset via `resetPendingAttempt`; anything else halts. Delete the first-pub-only `uploaded_version_id` derivation. `uploaded_version_id` stays as a recorded fact, not an identity.
- Sub-fork: the current `active.created_on <= started_at` reset branch already discards and overwrites a pre-attempt active version on first-pub pendings (test at redeploy-reconcile.test.ts "pending with no deployment"). Keep it and a timing derivation survives; delete it and a pre-existing Worker under the site name halts instead of being replaced. A must settle this against 3a wording.
- Cost: first-pub reconcile gains a `versions view` call; the 100% guard before reading the tag must carry over, so a split deployment never counts as ours.

K5. Pendings already stuck under the old code (lock 7a: recover on rerun; lock 3a: unprovable version must halt).
- These have both ids null and an untagged active version. No tagged rerun can ever prove them, so K1/K4 alone leave them halted forever, against 7a.
- O1 (my pick, flag for A): reset and publish fresh over it, never adopt it (its hash never enters `deploy_log.json`). The site was `domain_ready`, so no recorded live version is taken over, and current code already overwrites pre-attempt actives (K4). Cost: a foreign publish to that Worker name inside the window gets overwritten; if A reads 3a as barring this too, O1 falls.
- O2: keep halting; operator deletes the Worker once per stuck site. Intake shows site-8 and site-9 already recovered this way, so O2's real cost depends on whether any stuck pending exists in a client repo today (Q5).

K6. Scope across lanes.
- Pick: network mode only. Per-site and per-pitch routes write no pending record and never reconcile; a crashed `wrangler deploy` there just reruns and overwrites. Touching `deployWorker` for them widens the change into lanes with no defect. `shutdown-core` also uses the deploy shape and stays untouched.
- Cost of the pick: `deployWorker` and `deployedVersionId` survive for those lanes, so the deploy call does not disappear from the file, only from the network first-pub branch.

## What this could break or invite later

R1. Inactive tagged orphan versions pile up after crashes between upload and deploy. Harmless now; Cloudflare version retention limits could bite after many crashed attempts on one site (model-knowledge, unchecked).
R2. `triggers deploy` is experimental at 4.54.0. The pin holds it today; the next wrangler bump must re-prove it, and recordings must cover its argv and output.
R3. Route re-sync in finishing steps stomps any route edited outside config on that Worker. Same exposure as `wrangler deploy` today, but it would now also run on reconcile finishes.
R4. An orphan Worker with versions but no deployment counts against account script quota and changes what `deployments status` answers; `readActiveDeployment` only treats "no deployments" and code 10007 as absence (proof P2).

## Proof calls needed before handoff

P1. On the approved throwaway `tamdoma-proof-562`: `versions upload --tag` on a fresh name, `versions deploy` as first deployment, `deployments status` and `versions view` answers at each stage, then delete. All inside the existing approval and token.
P2. Same run, capture the exact `deployments status` result for a Worker with a version but no deployment.
P3. Needs new operator approval (name it to A): `triggers deploy` attaching a real `custom_domain`. The throwaway proof can only cover workers.dev; a custom domain needs a hostname in an account zone.
P4. Only if K2 fails: direct API script create (PUT) with the existing token, then delete.

## Practitioner questions

Q1. K2 and K3-O3 answers (P1 settles both).
Q2. Is `triggers deploy` attach eventually consistent enough that liveness right after it flakes more than after `wrangler deploy` today?
Q3. Does `versions upload` on a static-assets-only Worker behave the same as the recorded case (recordings used the same shape: assets, no entry script)?
Q4. Tag and message limits: attempt ids are UUIDs and already ride the redeploy path, so no new risk seen.
Q5. Does any client repo hold a stuck pre-fix `deploy_pending.json` today? Decides K5-O1 versus O2.

## Evidence (read 2026-11-05)

- Operator: INTAKE.md observation (site-8/site-9 orphans, manual delete, both DONE after); map brief locks (proof approval, token upload+delete proved by A).
- Better-than-training (code read): `deploy-core.ts` in `runSingleSiteDeploy`, `deployWorker`, `deployedVersionId`, `uploadWorkerVersion`, `activateWorkerVersion`, `readActiveDeployment`, `readVersionTag`, `resetPendingAttempt`, `reconcilePendingSite`, `finishActivatedDeploy`; `contracts.ts` type `DeployPending` (TS type only, no JSON schema file for the pending record); `run-network.ts` reconcile-first loop.
- Better-than-training (pinned package): wrangler 4.54.0 `cli.js` in `versionsUploadHandler`, deploy command args (no tag, no message), `triggersDeploy` and the `triggers deploy` command, deploy's internal trigger step before printing `Current Version ID:`.
- Practitioner (captured live 2026-10-16): `data/recordings/wrangler-4.54.0/` cases p1-deploy-first, p1-versions-upload, p1-versions-deploy, p1-versions-view, p1-deployments-status-absent and -deployed. Every versions case ran on an existing Worker.
- Practitioner (prior design): satellite-route blueprint design, section "Redeploy and reconciliation": first pub kept `wrangler deploy` for the custom domain, identity from the printed id, unrecorded active halts.
- Model-knowledge only: R1 retention limits; that a script-create PUT would work under the existing token.

## Fog

G1. Why site-9 got "Worker does not exist" and site-8 a code error is unrecorded (output overwritten). If the common crash point is wrangler's internal trigger step after activation, K3 ordering matters more than K1; if it is mid-upload, K1 covers it. The unified pipeline covers both only with K3-O1.
G2. Whether a half-created Worker from a crashed `wrangler deploy` can hold a version with no deployment (not just an active one). P2 covers the read side; what states the old crash actually produced is unknowable now.
G3. Dry-run behavior of the new first-pub branch: the current live branch in `runSingleSiteDeploy` is not dry-run-gated the way pending writes are, and I did not trace how the wrangler runner answers in dry-run. The implementation must not change dry-run call counts silently.
