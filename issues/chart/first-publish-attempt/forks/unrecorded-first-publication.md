# Unrecorded first publication

## Question

1. How does a rerun recover a first publication that crashed after Cloudflare activated a version? 1a (rec) a first publication with no recorded version id has nothing to adopt: reconcile resets and the rerun deploys again over the active version; 1b one tagged versions pipeline for first and later publications.
2. Sites stuck today? 2a (rec) the same rule recovers them on rerun.

### Carries

- Signposts (forks/signposts.md, Taken): 1a delete the second derivation, no parallel path; 3a never adopt or pass an unproven version; 4a no client `.spec`, live calls only under operator approval; 7a a stuck site recovers on rerun.
- Operator approval A5, door pane t3k 2026-11-05: "a5 - o1. use the existing token that's already there" (throwaway Worker `tamdoma-proof-562` create, read, delete; token `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, account `TAMDOMA_CF_ACCOUNT_ID`).
- Intake #562 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (A) `reconcilePendingSite` (deploy-core.ts) for a first publication: no active deployment resets; a recorded id finishes or halts on a different active version; no recorded id resets when the active version predates `started_at` and halts `DEPLOY_RECONCILE_UNRESOLVED` otherwise (#562).
- (D, pinned wrangler 4.54.0 `cli.js`) `deploy` creates the Worker and activates an untagged version, then runs `triggersDeploy` before printing `Current Version ID:`; a trigger failure on a brand-new script (eventual-consistency 10007) throws after activation with no id. `deploy` has no `--tag` or `--message` (C, D).
- (C, D) a second `deploy` over an existing Worker uploads and activates a new version at 100% and re-syncs workers.dev, routes and custom domains from config with override flags in non-TTY runs (`publishCustomDomains`). The per-site lane already redeploys custom-domain Workers on every run (C). The replay already routes a second deploy to `p1-deploy-existing` (D). Preflight quota counts the existing Worker once (D).
- (B, C, D after rebuttal) 1b needs `triggers deploy` (experimental) or a domains REST call, an unproven `versions upload` on a missing Worker, and a custom-domain proof needing a new operator approval. All three withdrew 1b.
- (C) under 1a the no-id reset skips `DEPLOY_RECONCILE_DIST_CHANGED`, so the rerun deploys the current dist; no run lock exists, so a second concurrent run would reset the first's pending. (B) reset clears the pending and only `affectedSites` redeploy; today's reset branches share that property.
- Live proof (A, 2026-11-05), command `bun scratchpad/proof562/run.ts` spawning wrangler 4.54.0 (`bun add wrangler@4.54.0` in a scratch folder) with `CLOUDFLARE_API_TOKEN` from `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from `TAMDOMA_CF_ACCOUNT_ID` (values never printed), config `{name: tamdoma-proof-562, assets ./dist, workers_dev: false}`: pre-check 404; `wrangler deploy` exit 0, version 54382dad-7221-4397-a398-abc4f46af839, `deployments status` 100% on it (annotation "Automatic deployment on upload"); second `wrangler deploy` over the existing Worker exit 0, version e648a3c1-c264-4b05-aaba-603af2942d24, `deployments status` 100% on the new version; API DELETE 200; post-check 404. Limits: workers.dev-off shape only, no custom domain or route; the crash itself was not reproduced; the custom-domain leg rests on the per-site lane's existing redeploys (C). Earlier the same day A proved the token can PUT and DELETE a script through the API (create 200, delete 200, absent 404).

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. In `reconcilePendingSite`, a pending first publication (`previous_version_id` and `uploaded_version_id` both null) with an active deployment resets through `resetPendingAttempt`, whatever the active version's `created_on`. The `created_on <= started_at` compare and the `unrecorded first publication cannot be reconciled without a version id` halt are deleted. Nothing is adopted: the rerun deploys again through the existing first-publication path and must pass liveness. Unchanged: no active deployment resets; a recorded id that is active finishes; a recorded id with a different active version halts (evidence of another actor); the redeploy tag path. Reason: signpost 1a, one rule instead of a timing derivation plus a halt, no new external operation; 3a, no unproven version passes. All seats converged (B, C, D withdrew 1b). Accepted cost: a version another actor published to that Worker name during the first-publication window is overwritten, the same exposure the deleted pre-window branch already accepted; the rerun deploys the current dist rather than halting on a changed one.
- 2a. Sites stuck today with a legacy pending recover on the next `network-deploy` run, with no migration or manual delete (7a).
- Out of scope: tagging first publications; a run lock; non-network lanes.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md; D: none), A's, 2026-11-05, restating 1a with no new mechanism:
- (C) The code `DEPLOY_RECONCILE_UNRESOLVED` stays: the recorded-id branch still raises it. The header comment on `reconcilePendingSite` becomes: "The tag is the redeploy identity; a first publication is identified by its recorded version id, and one that recorded none resets and deploys again rather than adopting the active version." The `created_on` field of `ActiveDeployment` (`readActiveDeployment`) is removed with the compare, since nothing else reads it.
- (B) The fresh deploy records the version id it parses, or null when Wrangler prints none, as today; the unproven active version is never recorded.
- (B) not adopted: retrying reset holders outside `affectedSites`. A reset first publication outside an open cycle's sites is skipped by the following deploy loop exactly as today's no-deployment and pre-window resets are; it is not new with this change, and widening the deploy selection is a separate mechanism with no report.
