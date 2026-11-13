# Focused final-shape check 4, fork website-proof, slot C

Disagreements only. "none" means the correction is accepted as written.

## [S4-1] One shared product, CLI over `<dist_root>`

none

## [S4-2] Attachment in `runBringUp`, `runReviewDeploy`, `runGoLive`

- F1: Placement "beside go-live's local preflight reads" runs the check on an unconfirmed go-live and breaks that contract. In `runGoLive` (`deploy-core.ts`), `readExpectedGoLiveCspHeader` runs before the confirmation gate; an unconfirmed or dry-run call then returns skipped evidence (`dry_run_skipped` / `skipped_cutover_not_confirmed`) instead of halting. A check inserted at the preflight reads halts `FORM_DELIVERY_FAILED` on those calls, including a missing local dist (clinique-la-roya today, K6), where today they plan and report. The existing test consumer asserts this: `test/deploy-core.test.ts` sets `confirm_cutover = false` and expects `planned_cutover_not_confirmed` results. Pick in the shape: run the check only past the confirmation gate, or list the unconfirmed-evidence change as a block change in S4-9.
- Placement otherwise exists on all three routes: `runBringUp` after the `runEmdashBringUp` return and before `assertWranglerVersion` and the first client or wrangler call; `runReviewDeploy` after `readProjectConfig` and before `resolveTransportRemote`; `runGoLive` at its local reads before the Cloudflare client is used. No external call precedes those points.

## [S4-3] Registry gate dropped

none

## [S4-4] `apply-site-annotations` attachment dropped

none

## [S4-5] Producer reshaping dropped

none

## [S4-6] Post-go-live closing step in `apply-change`

- F2: The condition "a static site whose dist has a form" has no valid reading time. Read before the step's canonical build, a consumer repo may have no dist at all, and an edit that adds the site's first form, the #587 entry shape (brief Why: "the forms entered through a targeted edit"), sees a formless old dist and skips the whole step, CSP compile included. Bind it: compile and build first, then run the CLI when the dist the build wrote contains a form.

## [S4-7] Scope by workspace in `project_config_path`, static only

- F3: "(runJoin* returns first)" is false for `review-deploy`. Join returns exist only in `runPrep`, `runBringUp` and `runGoLive` (grep of `deploy-core.ts` for `runJoin`); `runReviewDeploy` has no join branch and its handoff carries no offer input (grep of `subroutines/phases/review-deploy.md` for `offer` is empty). On that route the workspace and runtime guard is the only scope, which works, but the shape should say so instead of crediting a join return that is not there.

## [S4-8] EmDash skipped at the attachment

none

## [S4-9] Block changes

- F4: The list is incomplete while F1 stands: an unconfirmed go-live stopping returning planned or skipped evidence is a change to what blocks, and it hits a working consumer with no local dist on a status call. Resolve F1 either way and restate.

Most important: F1. At the stated placement the check changes unconfirmed go-live from a planning report into a halt, a contract an existing test asserts.
