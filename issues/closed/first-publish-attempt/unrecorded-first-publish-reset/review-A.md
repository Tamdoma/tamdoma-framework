# Review A: unrecorded-first-publish-reset

- Base: `d2939bbfed10e02bfc49179aa38859a37b5456b9` (origin/main)
- Reviewed head: `1a59be7c350e6447e83c4fb9b919c5491a20130e`
- Verify receipt: `akrogon verify` on the committed head → `verify leaf 1a59be7c35...: green` (implement pass).

## Findings

None.

## Judgment

The diff matches plan D1–D4 verbatim and the design correction block:

- `reconcilePendingSite` tail: `active.created_on <= pending.started_at` compare and the unrecorded `DEPLOY_RECONCILE_UNRESOLVED` halt deleted; unconditional `resetPendingAttempt` + `return "reset"`. The unrecorded branch is only reachable past `active === null`, so `active` is non-null there; no reader remains for `created_on` (grep clean).
- `ActiveDeployment`/`readActiveDeployment` `created_on` removed with the compare; generic narrowed accordingly. Typecheck of the touched file clean.
- Header comment is the design's exact wording; `DEPLOY_RECONCILE_UNRESOLVED` retained in halt codes, schema and quickref; the recorded-id branch still raises it (test `reconcile-foreign` sub-case keeps asserting it).
- Reset uses the pre-existing `resetPendingAttempt` and deploys through the untouched first-publication path — no new external operation, per Taken 1a.

Done-criteria vs tests:

- C1/C3/C5: the flipped `reconcile-unrecorded` sub-case asserts exit 0, `live`, pending removed, exactly one `deploy`, second deployment `ver-2`, `_deployment_id === "ver-2"` and `!== NEW_VERSION`, `DEPLOY_PENDING_RECONCILIATION` failed entry then one completed entry, and `site-1: deployed`; the `reconcile-unrecorded-noid` sub-case asserts `_deployment_id === null` under the stripped `Current Version ID` line. Red evidence on base recorded at planning (`check unrecorded-reset-red: 1`, output carries `DEPLOY_RECONCILE_UNRESOLVED` + `NETWORK_INCOMPLETE`); green on head (`check unrecorded-reset-green: 0`). Legacy shape proven by the eight-field key-set assertion; `DeployPending` untouched.
- C2: `pending with no deployment resets and publishes normally` unchanged and green.
- C4: `reconcile-recorded`, `reconcile-foreign`, `pending-never-created`, `redeploy-happy`, `kill-post-deploy` all unchanged and green in the 24/24 file run (`check redeploy-reconcile-file: 0`).

Test order and locking: test commit `1d23dae412` lands before the fix `1a59be7c35`; `Test-Change:` trailer cites criteria 1/3/5 and states the recorded/foreign expectations are unchanged. Proofs ran through the commands plan.md names on the final head; the green file run follows the last change to the test file and the product file.

Scope: only `deploy-core.ts` and the one test file changed. No docs claim the removed halt (`SKILL.md`, `kit/quickref.md` checked); no `AREA.md` touched. No env, grants or paid ops; no live calls, consistent with the replay-bound standing design and the 2026-11-05 live proof.

The `ver-2` literal in the test overrides is deterministic fixture output (the planted version is `ver-1`, the fresh deploy's is `ver-2`); tied to the fixed replay, so no Nit.

Accepted limits already recorded: foreign version in the first-publication window is overwritten (Taken 1a); reset holder outside `affectedSites` stays skipped (design correction).

## Verdict

ready
