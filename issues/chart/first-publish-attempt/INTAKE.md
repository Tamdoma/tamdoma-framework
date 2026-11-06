# Intake: first-publish-attempt

## Scope

#562 (network-deploy cannot recover a site after Wrangler crashes mid first upload; the orphan Worker halts reconcile with DEPLOY_RECONCILE_UNRESOLVED until deleted by hand)

## Provenance

- GitHub: Tamdoma/tamdoma-framework#562
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#562

# network-deploy cannot recover a site after Wrangler crashes mid first upload: the orphan Worker halts reconcile with DEPLOY_RECONCILE_UNRESOLVED until it is deleted by hand

Source: Tamdoma/tamdoma-framework#562
URL: https://github.com/Tamdoma/tamdoma-framework/issues/562

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

During the network-deploy phase of satellite-network-v2 (network `sbb-greenwich-ct-2026-11`, 2026-11-04), `dev-cf-pages-deploy` could not recover two sites after the Wrangler upload crashed partway through their first publication.

- site-8: Wrangler exited with a code error.
- site-9: Cloudflare returned a "Worker does not exist" error.

Each crash left a half-created Worker on Cloudflare (`sbb-greenwich-ct-2026-11-site-8`, `sbb-greenwich-ct-2026-11-site-9`) that the deploy records did not know about. On rerun, both sites stopped with `DEPLOY_RECONCILE_UNRESOLVED` ("unrecorded first publication cannot be reconciled without a version id"). Each had an active Worker version, but the pending record held no version id, so the runner would not adopt it. Both sites stayed stuck until the operator deleted the orphan Workers by hand. The next run then cleared the stuck record and deployed both fresh. Final `deploy_log.json` for both sites is DONE.

Machine issues seen in the same run: wrong Node version for Wrangler (worked around with a temporary PATH) and a stale local DNS cache (flushed). Whether either caused the crashes: Not provided.

## Location

- Workflow: satellite-network-v2, network-deploy phase, `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts`
- Reconcile decision: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, `reconcilePendingSite` (about lines 675-756) and the first-publication path in `runSingleSiteDeploy` (about lines 550-590)
- Evidence in the origin repo: `seo/satellite-network/sbb-greenwich-ct-2026-11/site-8/09-deploy/` and `site-9/09-deploy/`. These now hold the later successful run only. The operator session transcript holds the failed runs (search "half-made copy", "orphan", "DEPLOY_RECONCILE_UNRESOLVED").
- Wrangler 4.54.0

## Reproduction

1. Run network-deploy for a site that is not yet live (first publication, `prior_state` domain_ready).
2. Have `wrangler deploy` crash after Cloudflare has created the Worker and activated a version, but before the deploy script parses a version id from stdout.
3. Rerun network-deploy.

Seen on 2 of the network's sites in one run. Exact Wrangler error text for each crash: Not provided.

## Expected behavior

A crashed partial first upload is recoverable without manual Cloudflare deletion, for example by detecting an orphan Worker with no matching record and replacing it, or by recording the Worker version before upload.

## Urgency

Blocks deploy of each affected site. Workaround: delete the orphan Worker on the site's Cloudflare account by hand, then rerun network-deploy.

## Suspected cause

For a first publication, `runSingleSiteDeploy` writes `deploy_pending.json` with `previous_version_id: null` and `uploaded_version_id: null`, then runs `deployWorker`. `uploaded_version_id` is only set from `deployedVersionId(deployStdout)` after Wrangler returns. When Wrangler crashes after Cloudflare has already activated a version, the pending record keeps both ids null. No attempt tag is set on this path (the tag is only used by the live-site `uploadWorkerVersion` path).

On rerun, `reconcilePendingSite` finds an active deployment, skips the `previous_version_id` and `uploaded_version_id` branches, then compares `active.created_on <= pending.started_at`. The orphan version was created after the attempt started, so it falls through to `halt("DEPLOY_RECONCILE_UNRESOLVED", "unrecorded first publication cannot be reconciled without a version id")`. Nothing in the first-publication path ties the Cloudflare version to the attempt, so the script cannot tell its own crashed upload from another actor's publication and halts by design ("Ambiguity halts rather than guessing which actor published"). The only exit is `readActiveDeployment` returning null, which happens after the Worker is deleted, leading to `resetPendingAttempt` and a fresh deploy. That matches what the operator saw.

Contributing conditions: the Node version mismatch and stale DNS cache may have triggered the Wrangler crashes. The evidence read does not show this.

Whose view: both. Reporter described the orphan and refusal. Agent traced the halt to `reconcilePendingSite`.

Files read: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (lines 520-600, 625-756), `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` (call site line 173), site-8 and site-9 `09-deploy/deploy.log` and `deploy_log.json`, and operator transcript excerpts.

Not inspected or would disprove: `deployWorker` and `deployedVersionId` bodies, the "Redeploy and reconciliation" design doc, and the Wrangler crash output itself (overwritten by the successful rerun). If the crash output showed Wrangler printed a version id that `deployedVersionId` failed to parse, the cause would be the parser instead.

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: own reports since 2026-11-03 (limit 50), "DEPLOY_RECONCILE_UNRESOLVED" (limit 10), "reconcilePendingSite orphan Worker" (limit 10), "deploy pending reconcile" (limit 10), "dev-cf-pages-deploy Worker" (limit 10). #555 is the same phase but a different defect (account re-pick).

## Source: operator door pane t3k 2026-11-05

ok, elid, tell me exactly what you need. Consolidate all issues (the new ones as well), and tell me what you need. After you get everything you need from me, then chart it all out on autopilot. Also, there is one Akron issue that just flowed out through this conversation with you. Even on full autopilot mode, if the agent thinks it will need something from me during the charting process, the slot A has to ask me before. his is specific for that part that talks about API keys as something that only I can do.

Operator answers, door pane t3k 2026-11-05: "a1 - approved, a2 - yes | a3 - remove this issue completely, we're not testing that for now | a4 - approved | a5 - o1. use the existing token that's already there. If it doesn't have the permissions, check and tell me | a6 - seed it. It can also discover it after the signposts as well (if manual or automatic), but anything after that, no more."

Session context: full autopilot (signposts: A), consultants B codex fw-slot-b, C pi fw-slot-c, D agy fw-slot-d, from the operator's earlier words in this door session.

## Agent findings

none yet
