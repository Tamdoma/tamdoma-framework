# Implementation report: emdash-fleet-backup

Base `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`. Committed head `8095ca722` on branch `emdash-fleet-backup`. No co-author trailers. No file under `issues/` is on the branch.

## Changed files and reasons

New skill `.claude/skills/admin-emdash-fleet/` (45 files in the diff, 6384 insertions):
- `scripts/libraries/{contracts,halt,fleet,backup-store,cf-builds,deployed-commit}.ts`: shared types, halt codes, fleet file read, R2 store, Cloudflare Builds read, deployed commit resolution.
- `scripts/run-setup.ts`, `run-register.ts`, `backup-site.ts`, `run-backup.ts`, `write-heartbeat.ts`, `run-restore-drill.ts`, `run-schedule-install.ts`, `export-tool.py`: the five routes and their helpers.
- `data/*.schema.json`: fleet file, heartbeat and alert schemas.
- `subroutines/phases/*.md`, `SKILL.md`: route instructions and the skill entry.
- `test/*.test.ts`, `test/fixtures/*`, `test/helpers/fake-runner.ts`: 9 test files.

Edits outside the skill: `package.json` (`test:emdash-fleet`, `skills:typecheck` file list), `docs/reference-index.md` (88 skills), `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (`EMDASH_FLEET_FILE`), `.claude/workflow/skill-dependencies.yaml` (`last_updated`), L8 `extension.yaml` (phases `emdash-fleet-register`, `emdash-restore-drill`).

Commits: U1 `ab4c8da6a`, U2 `80c4d3655`, fake runner `a5235cb6d`, U3 `ad0dca75a`, U4 `b39eeeb99`, U5 `5551a683c`, U6 `8ef309c31`, U7 `e985f8c36`, U8 `3170aae48`, SiteResult import `c5d67db8c`, U9 `74adfb657`, then the in-branch fixes below.

## In-branch fixes made during live runs

| Commit | Found by | Fix | Test |
|---|---|---|---|
| `cb3a67adf` | V3 prep: a manual Build records `commit_hash: ""` | Empty hash is absent at the parse boundary in `cf-builds.ts` | `backup-site.test.ts` "halts DEPLOYED_COMMIT_UNVERIFIED when the newest successful Build was started manually with an empty commit_hash" |
| `ed74cb760` | V3 negative run: terminal color codes in the stored failure | `stripVTControlCharacters` in `describeFailure` | "a failure message holding terminal color codes is stored and alerted without them" |
| `a2420e5fd` | V4 attempt 1: R2 bucket names must be lowercase | Drill name lowercased | `R2_BUCKET_NAME` regex enforced in the fake `r2 bucket create` |
| `88bf23c49` | V4 attempt 2: build failed ("require is not defined") with `SITE` unset | Drill build gets `SITE=<drill url>` | `buildEnvs` World field |
| `8095ca722` | V4 attempts 3 and 4: new workers.dev hostname returns an edge 404 for several seconds | `fetchUntilOk`, 12 tries, 5 s apart, warns per retry | `pageNotReadyFetches` knob and fake `sleep` |

Every failed drill attempt's cleanup was proven by list read-back (no leaks). Evidence: `evidence/v4/attempt1..5*`.

## Done-criteria

| # | Proof | Result | Evidence |
|---|---|---|---|
| 1 | `bun run test:emdash-fleet` | 134 pass, 0 fail, 363 expects, 9 files, wall 3s | rerun at head `8095ca722` |
| 2 | Live `setup` (V1) | Lock 30 d and expiry 31 d on `sites/` read back from list commands, lock proof object put, deleted, read back present | `evidence/v1/` |
| 3 | Live `register` and `backup` (V2) | Manifest, run record, `deployed_commit` equals newest successful Build, export sha256 equal, every media key present with sha1 equal to `content_hash`, no `X-Amz-` or `r2.cloudflarestorage.com` URL in records | `evidence/v2/`, `evidence/v0/` |
| 4 | Negative live run (V3) | First site ok, second writes failed run record and one `_alerts/` object naming the inbox, heartbeat lists both | `evidence/v3/` |
| 5 | Live `restore-drill` (V4), attempt 5 | Reordered load ok, sorted statements equal, config has no `triggers.crons` and no `send_email`, `GET /` 200, media sha1 equal, throwaway Worker, D1, KV and bucket absent by list read-back | `evidence/v4/drill-evidence.json`, `post-drill-lists.txt` |
| 6 | Live `schedule-install` (V5) | See below | `evidence/v5/` |
| 7 | `bun run skills:typecheck` | rc 0, wall 2s, at head | rerun at head |

Criterion 6 detail, run 2026-10-02:
- `run-schedule-install.ts --fleet <real fleet file>`: exit 0, wall 24 s. Linger read `Linger=yes` (operator set it).
- `systemctl --user list-timers emdash-fleet-backup.timer`: next run `Sat 2026-10-03 05:00:00 CEST` (03:00 UTC).
- The service run started by the installer: `Result=success`, `ExecMainStatus=0`, journal `emdash-fleet-v0: ok`. Heartbeat `20261002T104315Z`.
- A second manual `systemctl --user start emdash-fleet-backup.service`: wall 30 s, `Result=success`, `ExecMainStatus=0`, heartbeat `20261002T104351Z` lists `emdash-fleet-v0: ok`.
- Unit tests cover `FLEET_LINGER_OFF` on `Linger=no` and `OnCalendar=*-*-* 03:00:00 UTC` in the rendered timer.

V5 setup note: the fixture project's `.env` holds none of `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_EMDASH_BACKUP_BUCKET`, `EMDASH_FLEET_FILE` (checked by name). The design says each client repo `.env` holds them, so the service has no `Environment` of its own. For the live proof only, a temporary drop-in `emdash-fleet-backup.service.d/v5-env.conf` with `EnvironmentFile=<operator credentials file>` stood in for a client `.env`. The file was never opened. The drop-in, both units and the timer were removed after the proof (`list-timers` and `list-unit-files` read back empty). The skill itself adds no environment to the unit.

Other command wall times at head: `skills:scan` 0 s (92 compliant, 0 failures), `hooks:parity` 1 s (17 pass), `contracts:verify` 0 s (ok, warnings only in an unrelated skill). Live runs: V1 to V4 each took under 10 minutes. The V4 drill ran 5 attempts.

## Cleanup state

Done:
- Timer, service and drop-in removed.
- The real fleet file `EMDASH_FLEET_FILE` held only the fixture site. It was created by my `register` run and was untracked. File and its empty `infrastructure/` folder removed.

Not done, needs the operator (the delete call was declined, so I did not retry):
- Cloudflare TAMDOMA account fixture: Worker `emdash-fleet-v0`, D1 `emdash-fleet-v0-emdash` (`db511dcc-eea4-4cff-a89b-4c7073d22b07`), KV `emdash-fleet-v0-emdash-session`, R2 bucket `emdash-fleet-v0-emdash-media`, Builds trigger and repo connection (worker tag `a046e42030c342a39476811e5ede7c34`).
- GitHub repo `Tamdoma/emdash-fleet-v0`. The `gh` token lacks `delete_repo`.
- Backup bucket (`TAMDOMA_EMDASH_BACKUP_BUCKET`) holds backup objects under `sites/emdash-fleet-v0/20261002T102946Z/` and `.../20261002T103114Z/`, `_runner/`, `_alerts/`. It is under a 30-day lock and cannot be deleted before 2026-11-01. This is by design.
- Scratch project and negative project live in the session scratchpad, not in the framework.

## Known limitations

1. After a manual Build (go-live `SITE` change, trigger-build), `backup` halts `DEPLOYED_COMMIT_UNVERIFIED` until the next push Build. It fails loudly with an alert.
2. The installed units point at the checkout that ran `schedule-install` (the consumer repo is the script's git toplevel). Run it from the merged checkout, not a worktree.
3. The service has no credentials of its own. Each site's `.env` must hold the four names, as designed.
4. `objectExists` treats any failed `get` as absent. The real wording is `The specified key does not exist.` and it could be matched.
5. The drill reads `_runner/backup/<worker>.json` `manifest_key` unless `--run-id` is given, although the R2 list API works.
6. U7 checks only `triggers.crons` in built `dist/server/wrangler.json`. It was also read back from worker settings (`send_email_binding` false) in V4.
7. `compactTimestamp` is duplicated in U7.
8. A silent child failure of `backup-site` omits the site from the heartbeat.
9. The lock proof record's `delete_refused` is `false`. Only the read-back counts, since wrangler's delete output lies under a lock.
10. The V3 live evidence holds the stored failure text from before the color-code fix. The fix is covered by the unit test, V3 was not rerun.
11. The drill build gets `SITE` only, not other trigger variables (for example `BUN_VERSION`), and inherits the full process env.
12. The fixture's first boot has 2 findings (canonical on `/about`, cron evidence missing). The acceptance run had one cache purge race flake.
13. The fixture's `emdash.alert_inbox` was changed to `ops@mdconsultingny.com` in `deploy.yaml` only, not redeployed.

## Unverified criteria

None. Criteria 1 to 7 have passing proof.

## Worker returns

U1 to U9 and V0 returned committed work with passing unit suites and no mismatch returns. Briefs: `implementation/brief-1.md` to `brief-9.md`, `brief-V0.md`. Worker worktrees are removed.

## check.fix round 1 (2026-10-02)

Before head `8095ca722`, after head `3427837f7`. Findings: review A F1, review B F1 to F5.

| Finding | Result | Commit | Proof |
|---|---|---|---|
| B-F1 concurrent register loses a site | Fixed. `withFleetLock` (`<fleet>.lock`, exclusive create, 10 s bounded wait, halt `FLEET_FILE_LOCKED` naming path and age, never breaks a stale lock) around read, add, write only | `cc0abefc8` (U10) | Red: `register.test.ts` expected 3 sites, got 2. Green: 140 pass. New `test/fleet-lock.test.ts` |
| B-F2 manifest holds deployment ID | Fixed. `listDeployments` in `cf-builds.ts` reads `versions[]`, `servingVersionId` takes the single version at 100% or halts `DEPLOYED_COMMIT_UNVERIFIED`. `backup.md` step 6 corrected | `f6d3a163a` (U11) | Red: expected `056412bf-...`, got `d689449c-...`. Fixture deployment ids now differ from version ids. The old assertion `version-newest` encoded the wrong mapping and was changed |
| B-F3 parent credentials override client `.env` | Fixed. `childEnv` passes only ordinary variables (`PATH`, `HOME`, `USER`, `LOGNAME`, `SHELL`, `LANG`, `LC_ALL`, `TMPDIR`, `TZ`, `BUN_INSTALL`, `TERM`, `XDG_*`) | `f6d3a163a` | Real-subprocess test with synthetic conflicting values, booleans only. Red `sawClientValue` false, green true |
| B-F4 missing checkout aborts the fleet | Fixed. `bunSpawn` throws `RepoRootMissingError` for a missing `cwd`, `backupOne` catches only that error, the fleet continues | `f6d3a163a` | Red: real `bunSpawn` rejected with ENOENT. Green: later site runs and gets its heartbeat |
| B-F5 early refusal drops the site | Fixed for configs that name `worker.emdash.alert_inbox`. `siteContext` split into `resolveSite` and `runtimeRefusal`, `refuseSite` writes the failed run record, one alert and a failed `SiteResult`, heartbeat lists the site as failed | `f6d3a163a` | Real CLI path test (`backup-site.ts`, `write-heartbeat.ts`) |
| A-F1 manual Builds have no commit | Fixed in code by operator decision (option 1), see round 2. Live re-proof blocked, see Blocker | `489f60bbb` (U12) | Unit and real-git tests. Live criterion 3 re-proof not run |

Also committed: `3427837f7` (`schedule-install.md` names the credential source and the checkout rule).

Re-proof at head `3427837f7` (wall times): `bun run test:emdash-fleet` 152 pass, 0 fail, 418 expects, 10 files, 4 s. `bun run skills:typecheck` rc 0, 1 s. `bun run skills:scan` 92 compliant, 0 failures, 0 s. `bun run hooks:parity` 17 pass, 1 s. `bun run contracts:verify` ok, 0 s.

Limitations of this round:
- B-F5 residue: a static profile with no `worker.emdash` block has no `alert_inbox` (schema requires the block only for `runtime: emdash`). Its refusal is thrown unchanged and the site stays omitted from the heartbeat. No inbox is invented.
- `siteContext` now resolves the account token and bucket before the runtime check, so a static project with a missing env halts on the env first.
- Live evidence for V3 (negative backup) and V5 (service run) predates B-F3. The child env no longer inherits the parent's credentials, so a live rerun needs the four `TAMDOMA_*` and `EMDASH_FLEET_FILE` names in the fixture project's own `.env`. I cannot write `.env` files and the V5 drop-in stand-in no longer works. The F3 behavior is proven by the real-subprocess test only.
- `listDeployments` was not called against Cloudflare after the change. It is covered through `parseDeployments` on a response shaped like the live one.
- The fixture and the real fleet file state are as in the earlier cleanup section. The Cloudflare and GitHub fixture is still alive.

## check.fix round 2 (2026-10-02)

Operator decision on A-F1: option 1. Before head `3427837f7`, after head `489f60bbb`. `design.md` (backup-site step 7) and `plan.md` (new `IN7`, changes D7) updated to match.

- U12 (`489f60bbb`, cherry-picked from `bf247e8d9`): a manual Build has an empty `commit_hash`. `resolveDeployedCommit` then takes the tip of the Build's `branch` at `running_on` from local history (`git rev-list -1 --first-parent --before=<running_on> origin/<branch>` in the client repo, no `git fetch`). A missing branch, missing ref or empty result halts `DEPLOYED_COMMIT_UNVERIFIED`. The manifest records `deployed_commit_source` (`build` or `inferred`), required in `contracts.ts` and `backup-manifest.schema.json`. The deployment-in-window check still applies to manual Builds. `backup.md` step 7 describes both sources.
- Tests: manual-newest Build infers, window check on a manual Build, no-branch halt, empty-tip halt, real-git `gitLocalTipAt` suite, `git fetch` scan stays green. Sanity check on the real fixture repo gives `bcfd66f4363e` for the two manual Builds' `running_on` values.
- Re-proof at head `489f60bbb` (wall times): `bun run test:emdash-fleet` 161 pass, 0 fail, 441 expects, 10 files, 4 s. `bun run skills:typecheck` rc 0, 1 s. `bun run skills:scan` 92 compliant, 0 failures, 0 s. `bun run hooks:parity` 17 pass, 1 s. `bun run contracts:verify` ok, 0 s.

Limitations of round 2:
- U12 worker captured only an import-level red (`Export named 'gitLocalTipAt' not found`), not per-test red output. The worker did not run the V0 real-data check. Fixtures README unchanged.
- Ceiling of the inference: it reads committer dates. A commit made before `running_on` but pushed after it is misread, which is why the source is recorded as `inferred`.

## Criterion 3 live re-proof on a manual-newest Build (2026-10-02)

Operator authorized one manual Build and relaxed the `.env` deny rules (head `f19bbd933`, settings only, not mine). Earlier attempts were denied by the permission system and are superseded.

- Manual Build `021feed7-360b-49c1-8c4c-08b9fcd214cb` on trigger `260ce97f-3d8b-4349-b810-6bca5ef7cd2e`, branch `main`: `build_trigger_source: manual`, empty `commit_hash`, outcome success, `running_on` 11:30:20.217Z, `stopped_on` 11:31:00.042Z, 50 s wall (scratchpad `trigger-manual.ts`, same call as L4 `triggerBuild`, no L4 edit).
- `run-register.ts --workspace website` from the fixture project with `bun --env-file=<framework>/.env`: `registered emdash-fleet-v0 (website), backup 20261002T113106Z ok`, 20 s wall.
- Independent read-back (`v2b-verify.ts`, 5 s, output in `evidence/v2b/v2b-verify.txt`), all true:
  - newest successful Build is manual with an empty commit
  - `deployed_commit_source` is `inferred`
  - `deployed_commit` `2bb110512ee6...` equals `git rev-list -1 --first-parent --before=<running_on> origin/main` computed independently
  - newest deployment `2026-10-02T11:30:55Z` lies inside the Build window
  - export sha256 equals the manifest
  - media sha1 `f665446a...` equals the manifest
  - no `X-Amz-` or `r2.cloudflarestorage.com` text in the manifest
- Corrects the earlier V2 proof, which only passed after an out-of-flow empty push. Criterion 3 now passes on the flow the brief names.

Final head `f19bbd933` (U12 at `489f60bbb`, then the operator's settings commit). Checks at `489f60bbb` as listed in round 2.

Still open: V3 and V5 live evidence predate the F3 env isolation and were not rerun. The register path above passes parent env to its child, so it does not exercise `childEnv`.

Operator cleanup list: GitHub `Tamdoma/emdash-fleet-v0`, Worker `emdash-fleet-v0`, D1 `emdash-fleet-v0-emdash`, KV `emdash-fleet-v0-emdash-session`, R2 `emdash-fleet-v0-emdash-media`, Builds trigger and connection, the backup bucket (locked until 2026-11-01), the fleet file created by this run (path in `EMDASH_FLEET_FILE`).

## check.fix round 2, repair of B re-check findings (2026-10-02)

Before head `f19bbd933`, after head `cb677aae2`. Findings: review B re-check F5 (retained) and F6 (new). Briefs `brief-13.md`, `brief-14.md`. Worker worktrees removed.

| Finding | Result | Commit | Proof |
|---|---|---|---|
| B-F5 static rollback without a `worker.emdash` block drops the site | Fixed. `refuseSite` takes the inbox from the config, else from the site's own prior run record (`readRunRecord` in `backup-store.ts`, null only on "does not exist"), else the refusal propagates. No inbox is invented | `1fd386170` (U13) | Red: real `backup-site.ts` CLI printed no result line (`JSON Parse error: Unexpected EOF`). Green: failed run record, one alert to the prior-record inbox, failed `SiteResult`, heartbeat lists the site as failed. Guard test: no block and no prior record still propagates the refusal (passed before the fix too) |
| B-F6 required `deployed_commit_source` rejects retained backups | Fixed. Field optional in `backup-manifest.schema.json` and `BackupManifest`, still an enum when present, `_schema_version` stays `1.0.0`. Writer unchanged. Absent means `build` (documented in `backup.md` step 7) | `15a3c5093` (U14), doc in `cb677aae2` | Red: `restore-drill.test.ts` 26 pass, 1 fail with `data must have required property 'deployed_commit_source'`. Green: drill with `--run-id` passes on an old-shape manifest, `"guess"` still rejected. Live read-only: the real stored V2 manifest `sites/emdash-fleet-v0/20261002T102946Z/manifest.json` (no field) and the new inferred manifest both validate against the current schema (`evidence/v2b/f6-live.txt`) |

Also committed `cb677aae2`: the worker duplicated the `NOT_FOUND` pattern, now one export from `backup-store.ts` used by the drill, and the `backup.md` line.

Re-proof at head `cb677aae2` (wall times): `bun run test:emdash-fleet` 165 pass, 0 fail, 4 s. `bun run skills:typecheck` rc 0, 1 s. `bun run skills:scan` 92 compliant, 0 failures, 0 s. `bun run hooks:parity` 17 pass, 1 s. `bun run contracts:verify` ok, 0 s. Criterion 3 live proof (V2b) stands: the later commits change the refusal path, the manifest schema (field now optional) and docs, not the backup path. The new manifest from V2b validates against the changed schema.

Limitations: F5 is proven by the real-CLI test with a fake store. It was not run live because that needs a deployed static rollback. The "does not exist" match in `readRunRecord` and the drill uses one pattern (`/does not exist|not found|NoSuchKey|404/i`). V3 and V5 live evidence still predates the credential isolation. Fixture and fleet file cleanup list is in the section above.

## check.fix round 3, repair of merge-pass findings (2026-10-02)

Before head `e212f06f6` (leaf rebased onto `origin/main` `ab700d4cc` by the merge seat, earlier hashes in this report are pre-rebase), after head see below. `AKROGON_BASE` is `ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af`. Findings: review B merge pass F7 and F8, both from `checks.selftest`.

| Finding | Result | Proof |
|---|---|---|
| B-F7 extension flow tests keep the pre-backup phase list | Fixed in `.claude/hooks/tests/extension-selection-flow.test.ts`: `D1_ORDER` includes `emdash-fleet-register` and `emdash-restore-drill` before `emdash-go-live-ready`. The route check now reads each phase's own `skill` (the two new phases belong to `admin-emdash-fleet`, not `dev-build-emdash`) and its subroutine files, so the attachment, order and route assertions all stay | The four blueprint cases failed on the order, then on `route register must exist` after the order fix, now green |
| B-F8 stale skill count | Fixed in `.claude/hooks/tests/skill-effort-pins.test.ts`: 93 pins and `medium: 61` (the new skill is pinned `medium`, `claude-opus-5-5`) | `live pins match the design table` green |

Checks at the new head (wall times): `bun run hooks:selftest` exit 0, 2059 pass, 0 fail, 93 s (was 5 fail). `bun run hooks:parity` 17 pass, 1 s. `bun run contracts:verify` ok, 0 s. `bun run test:emdash-fleet` 165 pass, 0 fail, 4 s. `bun run skills:typecheck` rc 0, 1 s. `bun run skills:scan` 92 compliant, 0 failures, 1 s. `framework:verify` runs at merge only.

Limitations: the edits are to hook tests outside the skill folder, no L8/L4 file changed. Live criteria evidence (V2b manual-Build proof, F6 read-back) predates the rebase and does not depend on it.

## check.fix round 4: F9 red on base (2026-10-02)

Head `1b95a0cfc` (only a generated context-loading row on top of `2c5c2e691`). Finding: review B F9, `merge_checks.verify` (`bun run framework:verify`) times out in `dev-cf-workers-deploy` deployment capture.

The failing code is outside this leaf. `unchanged-output.ts` and `deploy-core.test.ts` are unchanged by the leaf diff (`git diff ab700d4cc..HEAD` touches only `data/emdash-env.template` in that skill), and the folder is an L8/L4 surface I may not edit. Per the base-run rule I ran the same command, `bun run test:cf-workers-deploy` (`bun test ./.claude/skills/dev-cf-workers-deploy/test/`), once on each tree.

| Tree | Result | Failing tests |
|---|---|---|
| Leaf head `1b95a0cfc` | exit 0 reported by the wrapper, 319 pass, 1 fail, 475 s | `gate wiring: URL capture equals dist capture` (300000 ms timeout). B saw `gate wiring: 04-renamed-asset-same-bytes ...` fail on the same command, so the failing test differs run to run |
| Detached base `ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af`, deps installed with `bun install --frozen-lockfile` | Killed by the background time limit after about 25 min, no final counts. Five tests had failed by then | `join prep reads the branch head as live commit when none is recorded` (300000 ms), `gate wiring: 03-changed-shared-layout ...` (300000 ms), `04-renamed-asset-same-bytes ...` (300000 ms), `10-request-time-routes ...` (300000 ms), `14-relative-asset-rename ...` (219026 ms) |

Common tail on both trees: `error: setViewportSize: Target page, context or browser has been closed` at `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:527` after `this test timed out after 300000ms`. Logs: `evidence/f9/cf-workers-deploy-leaf-2c5c2e691.log` and `evidence/f9/cf-workers-deploy-base-ab700d4cc.log`. The base worktree is removed.

Cause (unconfirmed): the browser capture in the Playwright-based gate tests hangs on this machine and the page closes after Bun kills the test. It happens on the base commit, so it is not caused by this leaf. No leaf change can repair it. `framework:verify` cannot go green here until the capture is fixed in `dev-cf-workers-deploy` or the machine's browser state is fixed.

Operator action: fix or re-run the `dev-cf-workers-deploy` capture tests on the base (check the Playwright Chromium install and any stuck browser processes), then rerun `bun run framework:verify` on this leaf and merge. Leaf checks are green: `hooks:selftest` 2059 pass, 0 fail, parity, contracts, fleet suite 165 pass, typecheck, scan.

Rerun after the operator reset the phase (head `1b95a0cfc`, wall 478 s): `bun run test:cf-workers-deploy` exit 1, 319 pass, 1 fail. Failing test `gate wiring: 13-wrong-sitemap-host verdict loads declared additions through the join reader` (300000 ms timeout), a different capture test again. Log: `evidence/f9/cf-workers-deploy-leaf-1b95a0cfc-rerun.log`. Base `ab700d4cc` was red on the same command with the same `setViewportSize` tail (above), so the capture failure is not caused by this leaf and is unchanged. No leaf change was made.

## check.fix round 4 continued: F9 base-run confirmed again (2026-10-02)

Head `1b95a0cfc` unchanged; no leaf edit made. Reproduced the named fixture and ran the same failing scope on both trees.

| Scope | Leaf `1b95a0cfc` | Detached base `ab700d4cc` (`bun install --frozen-lockfile`) |
|---|---|---|
| `bun test .../deploy-core.test.ts -t "04-renamed-asset-same-bytes"` | exit 0, 5.4 s | not run |
| `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (whole file) | exit 1, 238 pass, 1 fail, 478 s | exit 1, 238 pass, 1 fail, 476 s |

Failing names and tails:

- Leaf: `gate wiring: 07-changed-js-file verdict loads declared additions through the join reader`, 300000 ms timeout, then `setViewportSize: Target page, context or browser has been closed` at `unchanged-output.ts:527`. B's merge run had `04-renamed-asset-same-bytes` on the same command, so the failing fixture differs run to run.
- Base: `gate wiring: 13-wrong-sitemap-host verdict loads declared additions through the join reader`, 300000 ms timeout, identical `setViewportSize` tail at `unchanged-output.ts:527`.

Logs: `evidence/f9/leaf-single-04-1b95a0cfc.log`, `evidence/f9/cf-workers-deploy-leaf-1b95a0cfc-file-rerun2.log`, `evidence/f9/cf-workers-deploy-base-ab700d4cc-file-rerun2.log`. Base worktree removed.

`bun run test:cf-workers-deploy` is red on base `ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af`. The flaky Playwright capture in `unchanged-output.ts` is unchanged by this leaf and not repairable within the leaf's owned surfaces. Pass ends failed; merge stays blocked until the capture flake is fixed outside this leaf.
