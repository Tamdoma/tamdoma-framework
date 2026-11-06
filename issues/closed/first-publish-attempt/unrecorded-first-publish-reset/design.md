# Design: unrecorded-first-publish-reset

## Binding decisions, verbatim

From issues/chart/first-publish-attempt/forks/unrecorded-first-publication.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. In `reconcilePendingSite`, a pending first publication (`previous_version_id` and `uploaded_version_id` both null) with an active deployment resets through `resetPendingAttempt`, whatever the active version's `created_on`. The `created_on <= started_at` compare and the `unrecorded first publication cannot be reconciled without a version id` halt are deleted. Nothing is adopted: the rerun deploys again through the existing first-publication path and must pass liveness. Unchanged: no active deployment resets; a recorded id that is active finishes; a recorded id with a different active version halts (evidence of another actor); the redeploy tag path. Reason: signpost 1a, one rule instead of a timing derivation plus a halt, no new external operation; 3a, no unproven version passes. All seats converged (B, C, D withdrew 1b). Accepted cost: a version another actor published to that Worker name during the first-publication window is overwritten, the same exposure the deleted pre-window branch already accepted; the rerun deploys the current dist rather than halting on a changed one.
- 2a. Sites stuck today with a legacy pending recover on the next `network-deploy` run, with no migration or manual delete (7a).
- Out of scope: tagging first publications; a run lock; non-network lanes.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md; D: none), A's, 2026-11-05, restating 1a with no new mechanism:
- (C) The code `DEPLOY_RECONCILE_UNRESOLVED` stays: the recorded-id branch still raises it. The header comment on `reconcilePendingSite` becomes: "The tag is the redeploy identity; a first publication is identified by its recorded version id, and one that recorded none resets and deploys again rather than adopting the active version." The `created_on` field of `ActiveDeployment` (`readActiveDeployment`) is removed with the compare, since nothing else reads it.
- (B) The fresh deploy records the version id it parses, or null when Wrangler prints none, as today; the unproven active version is never recorded.
- (B) not adopted: retrying reset holders outside `affectedSites`. A reset first publication outside an open cycle's sites is skipped by the following deploy loop exactly as today's no-deployment and pre-window resets are; it is not new with this change, and widening the deploy selection is a separate mechanism with no report.

Signposts carried (issues/chart/first-publish-attempt/forks/signposts.md, Taken): 1a delete the second derivation, no parallel path; 3a never adopt or pass an unproven version; 4a framework code and fixtures only, no client `.spec`, live calls only under operator approval; 7a a stuck site recovers on rerun.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the defect is shown failing on the base first with the existing wrangler replay (a pending first publication facing an active version created after `started_at`); proofs use the replay, whose second `deploy` on an existing Worker is the recorded `p1-deploy-existing` case; the live behavior of a second `wrangler deploy` over an existing Worker was proven at charting (forks/unrecorded-first-publication.md, Findings); the leaf makes no live call.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`reconcilePendingSite` first-publication branch and its header comment; `readActiveDeployment` and the `ActiveDeployment` type, where the now-unused `created_on` field is removed with the compare);
- the design section "Redeploy and reconciliation" where it states the unrecorded first-publication halt (`issues/closed/satellite-network-simplify/satellite-route/blueprint-route/design.md` is history; the skill's own docs, if they state the halt, change with the code);
- the existing reconcile and network-deploy tests and the wrangler replay helper, where proof cases land.

Consumers of the changed state: `run-network.ts` reconcile-first loop and its following deploy of `affectedSites`; `resetPendingAttempt`; `deploy_pending.json`, `deploy_log.json` and the ledger.

Exclusions: `DEPLOY_RECONCILE_UNRESOLVED` in `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json` and `kit/quickref.md` (the recorded-id branch still raises it); the first-publication `wrangler deploy` call and `deployWorker`; the redeploy tag pipeline; per-site and pitch lanes; frozen wrangler recordings; client `.spec`.
