# Review A: emdash-fleet-backup

Base `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`. Reviewed head `8095ca722`. Verdict: **fix**.

## Verification evidence

- Read `plan.md`, `brief.md`, `implementation/report.md`, the skill source (`backup-store`, `deployed-commit`, `cf-builds`, `backup-site`, `run-backup`, `write-heartbeat`, `run-schedule-install`, drill key selection) and the L8 extension diff.
- Checks were run by implement A at this head and are unchanged since (no commit after `8095ca722`): suite 134 pass, `skills:typecheck`, `skills:scan`, `hooks:parity`, `contracts:verify` all rc 0. I did not rerun them.
- Live read-only probes against the TAMDOMA fixture (names and timestamps only, no values printed):
  - Builds list for worker tag `a046e42030c342a39476811e5ede7c34` (5 successful Builds).
  - Single-Build endpoint for the newest manual Build.
- Docs: `extension.md` and `extension.yaml` list the two new phases in the same order. No other documented behavior is stale. `docs/reference-index.md` count was updated by U9. No `AREA.md` is in the diff.

## Fixes

### F1. `emdash-fleet-register` halts on every freshly launched L8 site

- Realistic source: the real L8 launch. `deploy-core.ts` bring_up (`triggerBuild` at lines 2486, 2621, 2767) and go-live (line 2914) start production Builds through the Builds API. Those Builds record `build_trigger_source: "manual"` and `commit_hash: ""`. Then the new extension phase `emdash-fleet-register` runs `backup` right after `emdash-acceptance`.
- Trace (live Builds list of the V0 fixture, which came from L8's own launch): successful Builds in time order were manual `701dc973` (10:06:51), push `0f66faac` (10:12:44, `bcfd66f43`), manual `29abcb1a` (10:12:47), manual `11077d87` (10:17:36). The newest successful Build before any manual repair was manual with an empty hash. `resolveDeployedCommit` (`libraries/deployed-commit.ts`) selects the newest successful Build and, since commit `cb3a67adf`, treats the empty hash as absent. It halts `DEPLOYED_COMMIT_UNVERIFIED` ("newest successful Build has no commit_hash").
- Consequence today: the phase pair this leaf adds to the L8 extension (`emdash-fleet-register`, then `emdash-restore-drill`) fails for a new site, so "a restore drill runs before handoff" (brief, What) is not met by the flow it wires in. Criterion 3 requires a site "launched through L8's extension up to `emdash-acceptance`". The V2 evidence passed only after an out-of-flow empty push (`2bb110512`, push Build `76f1338b` at 10:28:09) made a push Build the newest. The report lists this as limitation 1 ("after any manual rebuild") and "Unverified criteria: none", which understates it: it is the normal state after launch, not an edge case.
- Why the Builds API cannot fix it alone: the single-Build endpoint for the manual Build returns `commit_hash: ""` and has no other commit field (keys: `build_uuid,status,build_outcome,initializing_on,running_on,stopped_on,created_on,modified_on,trigger,build_trigger_metadata,pull_request,deploy_hook`). So the commit of a manual Build is not recoverable from Cloudflare.
- Criterion hit: 3 (live `register` and `backup` on a site launched through L8's extension up to acceptance), plus the brief's pre-handoff promise.
- Repair options for A (the design says the commit comes from the newest successful Build, so option 1 may need a locked decision changed and then the pass ends with `failed` per the skill):
  1. For a manual Build, resolve the commit as the tip of the Build's `branch` at `running_on` from local history (`git rev-list -1 --before=<running_on> <branch>`), and record in the manifest that it was inferred. Keep the deployment-window check.
  2. Make the launch flow end on a push-triggered Build, so the newest successful Build always has a commit (touches L8 and L4 surfaces, outside this leaf's owned paths).
  3. Keep the halt, but have `emdash-fleet-register` fail with a message naming the cause and the operator step, and re-prove criterion 3 on an unrepaired L8 launch.
- Test that would catch it: a `resolveDeployedCommit` or `backup-site` test fed the real Build sequence above (manual newest) expecting the chosen behavior. The existing test "halts DEPLOYED_COMMIT_UNVERIFIED when the newest successful Build was started manually with an empty commit_hash" asserts the halt as correct, so it passes today while the flow it must serve fails.

## Nits

- N1. `objectExists` (`libraries/backup-store.ts`) treats any `DeployHalt` from `r2 object get` as "absent", so a network or auth failure during the write-once check on a `sites/` key lets the put proceed. Deferred: `run_id` is a per-second UTC timestamp, so a real collision needs two runs in the same second for one worker. Promote to Fix with a trace of two runs sharing a `run_id` or a transient failure followed by an overwrite of an existing `sites/` object. Real not-found wording is now known (`The specified key does not exist.`).
- N2. A site whose child dies before its result line (for example `siteContext` halts on a missing `.env` name) is not in the heartbeat and writes no alert (`run-backup.ts` `deadResult`). Exit code 1 still fails the systemd service, and a stale heartbeat is the watch signal. Deferred: no bucket or inbox is known at that point, and L12 owns delivery. Promote with evidence that L12's watch cannot tell a stale heartbeat from a missing site.
- N3. After a failed daily run, `_runner/backup/<worker>.json` holds the failed record and the drill without `--run-id` halts with `INVALID_CONFIG` ("pass --run-id of a good run"). Plan D5 said the drill lists the newest `sites/<worker>/` folder. Deferred: the halt is explicit and `--run-id` works. Promote with evidence that a drill is needed after a failed run and the operator has no way to find a good `run_id`.
- N4. The report records `delete_refused: false` in the lock proof record and the V3 live evidence still holds pre-fix color-code text. Both are disclosed and covered by read-back and a unit test.
- N5. `compactTimestamp` is duplicated between U7 and `backup-site.ts` (already in the report).

## Tests versus criteria

Each criterion has a proof: 1 (suite), 2 to 5 (live evidence with independent read-back), 6 (live plus `FLEET_LINGER_OFF` and rendered-timer unit tests), 7 (`skills:typecheck`). The only gap is F1: no test or evidence covers the manual-newest Build sequence that L8's launch produces.

## Verdict

`fix` for F1. Everything else is `nits`.

## Re-check after check.fix (2026-10-02)

Base `ac98d5c13`. Prior reviewed head `8095ca722`, reviewed head `f19bbd933` (code head `489f60bbb`, then the operator's settings-only commit `f19bbd933`, not leaf work). I read the repair diff `8095ca722..HEAD` (U10, U11, docs, U12) and the evidence in `implementation/evidence/v2b/`. I did not rerun checks: no code changed since the recorded run at `489f60bbb` (161 pass, typecheck, scan, parity, contracts ok).

### F1 confirmed fixed

- Repair: operator option 1. `resolveDeployedCommit` takes the tip of the Build's branch at `running_on` for a manual Build (`git rev-list -1 --first-parent --before=<running_on> origin/<branch>`), halts `DEPLOYED_COMMIT_UNVERIFIED` on a missing branch, ref or empty result, and records `deployed_commit_source: inferred` (required in schema and `contracts.ts`). The deployment-in-window check still applies.
- Live proof on the real flow: manual Build `021feed7` (empty commit, newest successful) then `run-register` gave `deployed_commit_source: inferred` and `deployed_commit` `2bb110512ee6`, equal to an independent `rev-list` at `running_on`. Window, export sha256, media sha1 and the no-presigned-URL check all true. Criterion 3 passes on the flow the brief names.
- Docs: `design.md` step 7 and `plan.md` IN7 changed together with `backup.md` step 7. No other documented behavior changed.
- Defect introduced by the repair: none found.

### New nit

- N6. The inference reads the local `origin/<branch>` ref and the design forbids `git fetch`. A client checkout whose `origin/main` is behind the remote at `running_on` would infer an older commit, and only committer dates are named as the ceiling. Deferred because the operator chose local history and the manifest records `inferred`. Evidence that would promote it: a real backup where the checkout's `origin/main` lagged the remote and the recorded commit differed from the deployed one. Cheapest cure then: name the staleness in the ceiling note of `backup.md` and `design.md`.
- N7. Live V3 and V5 evidence predates the credential isolation of per-site children (already disclosed in the report). The real-subprocess unit test covers it.

## Verdict (re-check)

`nits`. F1 is fixed and no defect was introduced by the repair.

## Re-check after merge-pass repair (2026-10-02)

Base `ab700d4cc` (refreshed by the merge seat). Prior reviewed head `e212f06f6`, reviewed head `2c5c2e691`. I read only the repair diff (two hook test files, 7 insertions, 7 deletions) and the report's round 3 section. I did not rerun checks: the report records `hooks:selftest` 2059 pass, 0 fail plus parity, contracts, the fleet suite, typecheck and scan green on this head, and the diff is test-only.

- F7 confirmed fixed. `D1_ORDER` now lists `emdash-fleet-register` and `emdash-restore-drill` before `emdash-go-live-ready`, matching `extension.yaml`. The route check now resolves each phase's own `skill` and subroutine folder, so every phase still must have a route in its skill's route map and an existing subroutine file. The attachment, order and splice assertions are unchanged.
- F8 confirmed fixed. The pin count is 93 and `medium` is 61, matching the one added skill (`admin-emdash-fleet`, pinned `medium`). No other assertion was loosened.
- Defect introduced by the repair: none found. Documented behavior: no doc changed.
- N6 and N7 from the earlier re-check stand unchanged.

## Verdict (re-check 2)

`nits`. F7 and F8 are fixed and nothing blocking was introduced.
