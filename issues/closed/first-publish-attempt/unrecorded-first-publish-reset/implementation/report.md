# Report: unrecorded-first-publish-reset

## Mode

Serial-solo (every wave holds one unit, U1); A implemented the plan itself, no workers.

## Base and head

- Base: `d2939bbfed10e02bfc49179aa38859a37b5456b9` (origin/main, unchanged through the pass; fetch after commit confirmed the same tip, no rebase needed)
- Committed head: `1a59be7c350e6447e83c4fb9b919c5491a20130e`

## Changed files

- `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (commit `1d23dae412`, test-first, red on the head): the `reconcile-unrecorded` sub-case now asserts reset + one `wrangler deploy` + `live` with the fresh deploy's `ver-2` recorded and `NEW_VERSION` never adopted; new `reconcile-unrecorded-noid` sub-case asserts `_deployment_id === null` when the deploy prints no version id; pending-record key-set assertion proves the unchanged legacy shape. Recorded and foreign sub-cases unchanged.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (commit `1a59be7c35`): the `active.created_on <= pending.started_at` compare and the `unrecorded first publication cannot be reconciled without a version id` halt are deleted; the unrecorded branch resets unconditionally. `created_on` removed from `ActiveDeployment` and `readActiveDeployment`. Header comment updated per design correction. `DEPLOY_RECONCILE_UNRESOLVED` retained by the recorded-id branch.

## Commands and results

- `akrogon run-check --name "unrecorded-reset-red" -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts --test-name-pattern "recorded-id first publication"` on base `d2939bbfed` (planning): `check unrecorded-reset-red: 1 .../check-unrecorded-reset-red-1793890165543-3069189.log`; `rerun.exitCode` 1, captured output carries `DEPLOY_RECONCILE_UNRESOLVED` + `NETWORK_INCOMPLETE`.
- `akrogon run-check --name "unrecorded-reset-green" -- bun test --isolate ... --test-name-pattern "recorded-id first publication"` on head `1a59be7c35`: `check unrecorded-reset-green: 0 .../check-unrecorded-reset-green-1793890263949-3087826.log`; 1 pass, 27 expects, ~1.2 s. Proves criteria 1, 3, 5.
- `akrogon run-check --name "redeploy-reconcile-file" -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` on head `1a59be7c35`: `check redeploy-reconcile-file: 0 .../check-redeploy-reconcile-file-1793890275679-3088110.log`; 24 pass / 0 fail, ~10 s. Proves criteria 2 and 4 (unchanged outcomes: 10007 absent reset, recorded-id finish, foreign recorded-id UNRESOLVED, redeploy tag path).
- `bunx tsc --noEmit --strict ... .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`: exit 0, no errors.
- `akrogon verify` on head `1a59be7c35`: `verify leaf 1a59be7c350e6447e83c4fb9b919c5491a20130e: green` (completed within the 30-minute tool timeout).

## Done-criteria

1. Post-`started_at` active version resets and redeploys to live — proven, `unrecorded-reset-green` (criterion test, head `1a59be7c35`).
2. Pre-`started_at` active version resets as before — proven, `pending with no deployment resets and publishes normally` inside `redeploy-reconcile-file`.
3. Unproven active version never recorded — proven, `ver-2`/`!== NEW_VERSION` and `null` assertions inside `unrecorded-reset-green`.
4. Unchanged outcomes — proven by the unchanged tests in `redeploy-reconcile-file` plus full-file green.
5. Legacy pending shape recovers without migration — proven, key-set assertion + recovery inside `unrecorded-reset-green`; `DeployPending` untouched.

## Env and grants

No `Missing:` env lines; no grants or paid operations used; no live Cloudflare call (replay-bound proofs, standing-design recorded-output rule — the second-deploy-over-existing-Worker live behavior was proven at charting).

## Limitations

- A version another actor published to that Worker name during the first-publication window is overwritten by the rerun deploy — accepted cost of Taken 1a.
- A reset pending holder outside `affectedSites` is skipped by the deploy loop, unchanged from prior reset branches (design correction, not adopted).
- No doc files changed: `SKILL.md` and `kit/quickref.md` never stated the removed halt; the closed-leaf design that does is history (plan D6).
