# Plan: emdash-fleet-backup

Slot A synthesis. `debate: no`, so this plan comes straight from `brief.md`, `design.md` and the live checkout at base `ac98d5c13`.

## Status: ready to implement

Blockers cleared. Waves 1 to 4 are unit-testable without credentials. Wave 5 (live criteria 2 to 6) runs with `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>` (the main checkout credentials file, as the emdash-launch live run did). Values are never printed.

## Read-first paths

- `docs/reference-index.md` (grounding index), `.claude/skills/AREA.md`
- `.claude/workflow/skill-shape-contract.md` (routes, `## Subroutines` catalog)
- `.claude/skills/dev-build-emdash/SKILL.md` and `subroutines/launch/*.md` (the route and subroutine pattern to copy)
- L4 surfaces this leaf calls, all landed and verified present:
  - `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`: `createWranglerRunner(account, dryRun, projectRoot)`, `exportToFile(args, outputPath)` (discards stdout and stderr, so presigned URLs never reach records)
  - `.../emdash-profile.ts`: `renderEmdashDrillConfig`, `EMDASH_DRILL_BINDINGS`, `assertEmdashDeployedConfig`
  - `.../env-resolver.ts`: `resolveAccount`
  - `.../contracts.ts`: `DeployAccount.emdash.backup_bucket_env`, `EmdashConfig` (`d1_database_name`, `media_bucket_name`, `alert_inbox`, `resources.d1_database_id`, `resources.worker_tag`)
  - `.../cf-rest.ts`, `.../json-schema.ts` (`assertValidSchema`), `.../paths.ts`
  - `.claude/skills/_shared/libraries/secret-env` (`readSecret`, `redact`)
- `.claude/extensions/emdash-cms/extension.yaml` and `extension.md` (L8, overlap edit)
- `issues/chart/emdash-cms/operations/emdash-operations.md` (probe table: S2, S3, S5, S7, S9, S10)
- `.claude/skills/test-audit-backlink-portfolio/scripts/*.py` (stdlib Python pattern)
- `learnings/LESSONS.md`: opened, nothing on backup, R2 locks or systemd timers. No lesson applies.

Grounding gaps: none missing. `docs/reference-index.md` exists and links resolve.

## Live-surface findings

- F1. `exportToFile` hard-codes the phase `bring_up/d1-export` and halt code `EMDASH_RESOURCE_CREATE_FAILED`. Backup failures from it carry that label. Acceptable. Not changed (L4 file, out of scope).
- F2. L4's `HALT_CODES` is a closed list in L4's `halt-codes.ts`. This leaf adds no codes there. It owns `scripts/libraries/halt.ts` (D2).
- F3. `resolveAccount` reads `cf_account_id_env` and `cf_api_token_env` through `readSecret` from the process env. Bun loads `.env` from `cwd`, so each per-site step must spawn with `cwd = repo_root` (design already requires this).
- F4. No test in the repo asserts the `emdash-cms` extension phase list, so the overlap edit has no existing test to break. The new test in U9 asserts order.
- F5. R2 lock side effect: the `sites/_lockproof/<ts>` object cannot be deleted for 30 days, so a bucket where `setup` ran cannot be deleted for 30 days either. Criterion 2's "throwaway bucket" is therefore not removable on demand (D8).

## Decisions

- D1. Skill layout exactly as the design: `.claude/skills/admin-emdash-fleet/` with `SKILL.md`, `subroutines/phases/{setup,backup,restore-drill,register,schedule-install}.md`, `data/`, `scripts/`, `scripts/libraries/`, `test/`. `routes:` has the five design entries plus `default: [phases/backup]`, because the shape contract requires `default` when `subroutines/` exists and the daily route is the safe, idempotent choice.
- D2. Fleet halts live in `scripts/libraries/halt.ts` as a local `FleetHalt` class with a closed code union: `FLEET_SETUP_MISSING`, `FLEET_FILE_MISSING`, `FLEET_LINGER_OFF`, `DEPLOYED_COMMIT_UNVERIFIED`, `DEPLOYED_COMMIT_MISSING_LOCALLY`, `RUNTIME_NOT_EMDASH`, `BACKUP_BUCKET_ENV_EMPTY`, `MEDIA_HASH_MISMATCH`, `MEDIA_HASH_UNVERIFIABLE`, `UPLOAD_READBACK_MISMATCH`, `RESTORE_COMPARE_FAILED`, `DRILL_CLEANUP_UNPROVEN`. Each carries structured context fields, never interpolated values.
- D3. Types come from the JSON schemas. Each schema in `data/` has a matching TS type in `scripts/libraries/contracts.ts`. Validation uses L4's `assertValidSchema`. Every external read (fleet file, deploy.yaml, bucket objects, Cloudflare responses) is parsed once at the boundary.
- D4. Fleet file is YAML at `.spec/shared/infrastructure/emdash-fleet.yaml`, parsed then validated against `data/emdash-fleet.schema.json` (`additionalProperties: false`, `workspace` required). `readFleet(path)` is the only reader. `run-register.ts` writes through a pure `addSite(fleet, site): Fleet` that returns the same fleet when `{repo_root, workspace}` is already present (idempotent).
- D5. `run_id` is a UTC compact timestamp (`20261002T030000Z`). The drill reuses `--run-id` when given, else reads the newest `sites/<worker>/` folder by listing. Backups never overwrite an existing `sites/<worker>/<run_id>/` object: `uploadBackupObject` refuses a key that already exists.
- D6. `uploadBackupObject` is put then `r2 object get` then sha256 compare. `readBackupObject` uses `r2 object get --pipe`. Alerts, run records and heartbeats go through the same two functions. `_runner/` and `_alerts/` keys are overwritable. `sites/` keys are write-once.
- D7. `deployed_commit` resolution is one pure function `resolveDeployedCommit(builds, deployments): {commit, build_id}` fed by two REST reads, so the window rule and the "local HEAD ahead" case are unit-tested without network. It selects the newest successful Build, then requires the newest deployment `created_on` in `[running_on, stopped_on]`, else `DEPLOYED_COMMIT_UNVERIFIED`. It never calls `git rev-parse HEAD`. Versions and lockfile hash come from `git show <commit>:<file>` through `Bun.spawn`.
- D8. Criteria 2 to 6 use one backup bucket, named by the operator in `<LABEL>_EMDASH_BACKUP_BUCKET` (suggest `tamdoma-emdash-backups`). Making a second bucket for criterion 2 would add a second bucket that cannot be deleted for 30 days (F5). The bucket stays after the leaf. The 31-day lifecycle rule empties it, after which the operator may delete it.
- D9. Drill resource names are `drill-<worker>-<ts>`. The evidence file is written after each resource creation, listing the names created so far. A drill that dies mid-run is cleaned by rerunning the same cleanup step against that file. This is the restart boundary for the slow run.
- D10. `export-tool.py` is the only statement splitter (`split_statements` using `sqlite3.complete_statement`). `reorder` and `sorted-equal` both call it. Buckets: PRAGMA, `CREATE TABLE`, `INSERT`, then `CREATE INDEX` and `CREATE TRIGGER`. A statement that fits no bucket exits non-zero naming its first 40 characters. `media-keys` prints `content_hash: null` rows as `{storage_key, content_hash: null}` and the backup fails them with `MEDIA_HASH_UNVERIFIABLE`.
- D11. Test seams: scripts export pure functions plus a thin `main`. Unit tests use a fake `WranglerRunner` and fake REST function. Nothing mocks auth. Live criteria use the real token.
- D12. `schedule-install` renders units from `FLEET_UNITS` (an exported array of `{filename, render(ctx)}`) so L12 appends. A pure `renderTimer()` and `renderService(ctx)` are tested. The Linger check is one function taking the `loginctl` stdout, so the `Linger=no` test needs no systemd.
- D13. Text scan test (criterion 1): reads every `scripts/**/*.{ts,py}` and fails on the string `time-travel restore` anywhere, including comments. The skill's own docs avoid writing that string in scripts.
- D14. Invocation-record scan (criterion 1 and 3): a test feeds `backup-store` and `backup-site` runs through a fake runner whose `d1 export` stdout contains a fake presigned URL, then asserts no record contains `X-Amz-` or `r2.cloudflarestorage.com`.

No brief/design conflict found. One clarification, not a conflict: the brief's "throwaway bucket" for criterion 2 is handled by D8.

## Interfaces

Exported for L12 and L13, as promised:

- `readFleet(path: string): Fleet`
- `siteContext(site: FleetSite): SiteContext` (`deploy.yaml`, account via `resolveAccount`, bucket via registry `emdash.backup_bucket_env` and `readSecret`, halting `BACKUP_BUCKET_ENV_EMPTY`; never `resolveEmdashAccount`)
- `uploadBackupObject(runner, bucket, key, file)`, `readBackupObject(runner, bucket, key)`
- `writeAlert(runner, bucket, alert)`, `writeRunRecord`, `writeHeartbeat`
- `data/alert.schema.json`, `FLEET_UNITS`
- CLI: `bun scripts/run-restore-drill.ts --workspace <ws> [--run-id <id>]` runnable from a client repo with no other input

## Checklist by wave

Owned paths are relative to `.claude/skills/admin-emdash-fleet/` unless stated. "Shared test resource" lists live or recorded fixtures.

### Wave 1 (no prerequisites, disjoint)

- [ ] U1 Schemas, contracts, halts, fleet library
  - Owns: `data/*.schema.json` (fleet, manifest, run-record, alert, heartbeat), `scripts/libraries/{contracts,halt,fleet}.ts`, `test/fleet.test.ts`
  - Shared test resource: none
  - Lands first: nothing
  - Criteria: fleet schema rejects unknown key and missing `workspace`; backup refuses `worker.runtime !== "emdash"` (`RUNTIME_NOT_EMDASH`, tested via `siteContext`); empty bucket env halts `BACKUP_BUCKET_ENV_EMPTY`
- [ ] U2 Export tool and recorded fixture
  - Owns: `scripts/export-tool.py`, `test/export-tool.test.ts`, `test/fixtures/export-raw.sql`, `test/fixtures/README.md`
  - Shared test resource: a local EmDash project under the scratchpad, seeded with one media item in a folder. Capture: `wrangler d1 export --local`. README records command and date. Re-record, never hand-patch (design chain-trigger rule).
  - Lands first: nothing
  - Criteria: recorded export has a `media` row before `media_folders` exists; `reorder` output orders PRAGMA, all `CREATE TABLE`, all `INSERT`, then indexes and triggers; a trigger body containing `;` stays whole; output passes `check` (`foreign_key_check`, `integrity_check`); `sorted-equal` non-equal on one changed row and on one missing statement; null `content_hash` printed by `media-keys`

### Wave 2 (needs U1; disjoint from each other)

- [ ] U3 Backup store library
  - Owns: `scripts/libraries/backup-store.ts`, `test/backup-store.test.ts`
  - Shared test resource: none (fake runner)
  - Lands first: U1
  - Criteria: put then read-back sha256 compare; mismatch halts `UPLOAD_READBACK_MISMATCH`; write-once `sites/` keys; alert objects validate against `alert.schema.json` and name `alert_inbox`; no invocation record holds `X-Amz-` or `r2.cloudflarestorage.com` (D14)
- [ ] U4 Setup route
  - Owns: `scripts/run-setup.ts`, `subroutines/phases/setup.md`, `test/setup.test.ts`
  - Shared test resource: none for unit tests (live run is V1)
  - Lands first: U1
  - Criteria: create only when `GET /r2/buckets` lacks the bucket; sequence `lock add backups-30d sites/ --retention-days 30`, `lock list`, `lifecycle add expire-31d sites/ --expire-days 31 --force`, `lifecycle list`, then put, delete, get on `sites/_lockproof/<ts>`; the record passes only when the final get still finds the object; setup record never uses a delete command's output as proof (S2)
- [ ] U5 Schedule-install route
  - Owns: `scripts/run-schedule-install.ts`, `subroutines/phases/schedule-install.md`, `test/schedule-install.test.ts`
  - Shared test resource: none for unit tests (live run is V5)
  - Lands first: U1
  - Criteria: `Linger=no` halts `FLEET_LINGER_OFF` naming `loginctl enable-linger` as the operator step before any file write; rendered timer holds `OnCalendar=*-*-* 03:00:00 UTC` and `Persistent=true`; service has `WorkingDirectory` = consumer repo and absolute `--fleet` path; `FLEET_UNITS` exported; no `enable-linger` string in scripts

### Wave 3 (needs U1, U2, U3; disjoint from each other)

- [ ] U6 Backup route
  - Owns: `scripts/backup-site.ts`, `scripts/run-backup.ts`, `subroutines/phases/backup.md`, `test/backup-site.test.ts`, `test/run-backup.test.ts`, `test/fixtures/{builds.json,deployments.json,run-record.json,manifest.json}`
  - Shared test resource: recorded builds and deployments responses (shape from one real run in V2, re-recorded if shape differs)
  - Lands first: U1, U2, U3
  - Criteria: local commit ahead of newest successful Build still records the Build's commit; `created_on` outside the window halts `DEPLOYED_COMMIT_UNVERIFIED` with no manifest write; null `content_hash` and sha1 mismatch fail the site; non-emdash runtime refused; one site failing does not stop the next, writes a failed run record and one alert, heartbeat lists both; nothing under `sites/` deleted (scan finds no delete against `sites/` in scripts); temp files removed on exit
- [ ] U7 Restore drill route
  - Owns: `scripts/run-restore-drill.ts`, `subroutines/phases/restore-drill.md`, `test/restore-drill.test.ts`
  - Shared test resource: none for unit tests (live run is V4)
  - Lands first: U1, U2, U3
  - Criteria: `deployed_commit` absent locally halts `DEPLOYED_COMMIT_MISSING_LOCALLY` before any create call (fake runner records zero create calls) and no `git fetch` is spawned; pass requires `sorted-equal`, page 200 and media sha1 equal, all three; drill config comes from `renderEmdashDrillConfig` and `assertEmdashDeployedConfig(root, EMDASH_DRILL_BINDINGS)` is called before `wrangler deploy`; each cleanup step proven by a list read-back; evidence file updated after each resource creation (D9); no `time-travel restore` string (D13)
- [ ] U8 Register route and extension overlap
  - Owns: `scripts/run-register.ts`, `subroutines/phases/register.md`, `test/register.test.ts`, `.claude/extensions/emdash-cms/extension.yaml` (path from repo root), `.claude/extensions/emdash-cms/extension.md`
  - Shared test resource: none
  - Lands first: U1, U3
  - Criteria: bucket list lacking the backup bucket halts `FLEET_SETUP_MISSING` naming `admin-emdash-fleet setup` before any fleet-file write; empty `EMDASH_FLEET_FILE` halts `FLEET_FILE_MISSING`; second register of the same site leaves the file byte-identical; the backup spawner is injected so the unit test needs no U6; extension phase order test: `emdash-acceptance`, `emdash-fleet-register` (route `register`), `emdash-restore-drill` (route `restore-drill`), `emdash-go-live-ready` last, both `checkpoint: false`

### Wave 4 (needs all of Waves 1 to 3)

- [ ] U9 Skill entry, scripts registration, docs
  - Owns: `SKILL.md`, `package.json` (root), `docs/reference-index.md`, `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template`
  - Shared test resource: none
  - Lands first: U1 to U8
  - Criteria: `SKILL.md` has the `inject-context.ts` header line, `routes:` for the five routes plus `default`, and a `## Subroutines` catalog naming each Bash command; `package.json` gains `test:emdash-fleet` and `skills:typecheck` gains this skill's `scripts/*.ts`, `scripts/libraries/*.ts`, `test/*.test.ts`; skill-dependencies regenerated only if `bun run generate:deps` changes tracked output, and then that file is included

### Wave 5 (live, sequential, one shared account and fixture each, so one unit per wave)

Blocked until the credentials in Blockers exist. Order is forced: V2 needs V1's bucket, V3 and V4 need V2's backup, V5 needs V2's fleet file.

- [ ] V0 Fixture: L8 launch of one throwaway EmDash site on `TAMDOMA` up to `emdash-acceptance`, with at least one imported media item. Owns: nothing in the framework (client repo). Shared resource: TAMDOMA account, fixture repo.
- [ ] V1 Live `setup` (criterion 2). Shared resource: TAMDOMA account, backup bucket.
- [ ] V2 Live `register` and `backup` (criterion 3). Shared resource: fixture site, backup bucket, fleet file.
- [ ] V3 Negative `backup` (criterion 4). Temporary fleet file with a second site naming a missing D1. Shared resource: backup bucket, `_alerts/`.
- [ ] V4 Live `restore-drill` (criterion 5). Shared resource: fixture site, drill resources.
- [ ] V5 Live `schedule-install` (criterion 6). Shared resource: agency machine systemd user session, backup bucket (the service run writes a heartbeat).

## Doc checklist

- `docs/reference-index.md`: skill count 87 to 88 (U9)
- `.claude/extensions/emdash-cms/extension.md`: list the two new phases (U8)
- `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template`: add `EMDASH_FLEET_FILE` line (U9)
- `subroutines/phases/*.md` and `SKILL.md`: agent docs for the five routes (U4 to U9)
- No human-facing doc beyond these. `.claude/skills/AREA.md` is unaffected (no new pattern).

## Verification: criterion to proof

| # | Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Unit suite | `bun test .claude/skills/admin-emdash-fleet/test` | reorder or compare regressions, halt codes, schema, `time-travel restore` string, leaked presigned URL | seconds | any edit under the skill |
| 1 | Reorder FK order, `check` | `export-tool.py check` on reordered fixture, inside the suite | `D1_RESET_DO` class load failures | seconds | fixture re-record, splitter change |
| 2 | Live setup | `bun .claude/skills/admin-emdash-fleet/scripts/run-setup.ts --repo <fixture repo> --workspace <ws>`, record shows `lock list`, `lifecycle list`, lockproof get present | unlocked bucket, wrong prefix or days, delete output trusted | minutes | `run-setup.ts` change, new account |
| 3 | Live register and backup | `bun .../run-register.ts --workspace <ws>` from the fixture repo, then `r2 object get` of manifest and run record, sha256 of `d1.sql` vs local, sha1 of each media copy vs `content_hash`, scan of invocation records | wrong deployed commit, lost media, leaked URL | minutes | `backup-site.ts` or `backup-store.ts` change |
| 3 | Commit and window unit tests | included in criterion 1 suite | local-ahead and out-of-window cases | seconds | `resolveDeployedCommit` change |
| 4 | Negative backup | `bun .../run-backup.ts --fleet <temp fleet file>`, then read `_alerts/` and `_runner/backup-heartbeat.json` | one failure stopping the fleet, missing alert, wrong inbox | minutes | `run-backup.ts` change |
| 5 | Live drill | `bun .../run-restore-drill.ts --workspace <ws>`, then drill evidence, `GET /workers/scripts/{name}/settings`, list read-backs | unloadable export, cron or email in drill, leaked drill resources | hours (install, build, deploy, cleanup) | `run-restore-drill.ts` or L4 drill renderer change |
| 6 | Timer | `bun .../run-schedule-install.ts --fleet <path>`, `systemctl --user list-timers emdash-fleet-backup.timer`, `systemctl --user start emdash-fleet-backup.service`, `systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus` | timer not armed, service failing, wrong zone | minutes | `FLEET_UNITS` or timer change |
| 6 | Linger refusal | in criterion 1 suite | silent install without linger | seconds | same |
| 7 | Typecheck | `bun run skills:typecheck` | type errors in new files, files missing from list | minutes | any new `.ts` under the skill |

Leaf checks from config: `bun run hooks:parity` and `bun run contracts:verify` run once after Wave 4, and `bun run skills:scan` once for the new `SKILL.md`. No whole-suite requirement is added. `merge_checks.verify` is a repo-level merge gate, not a done-criterion.

Restart boundaries for slow live runs: Waves 1 to 4 restart per unit. V1 to V5 restart independently from their recorded outputs. The drill restarts at cleanup by replaying the evidence file's resource list (D9). A failed V2 reruns safely because `sites/` writes are per-`run_id` and write-once.

## Blockers (human-only): cleared

First check (worktree `.env`): all four absent, because the worktree has no such file. The operator then added the values to the main checkout credentials file and ran `loginctl enable-linger`.

Re-check by name with `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env`:

```
TAMDOMA_CF_ACCOUNT_ID: present
TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN: present
TAMDOMA_EMDASH_BACKUP_BUCKET: present
EMDASH_FLEET_FILE: present
```

`loginctl show-user $USER -p Linger` reads `Linger=yes` (B5 met).

Live waves must run every script as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>` and, per the design, from the fixture client repo as `cwd`. Because each site step runs with `cwd = repo_root`, the fixture client repo needs the same four names reachable. Pass the main checkout file with `--env-file` on the spawned step, or the operator copies the names into the fixture repo `.env`. Implementers decide per run, never print values.

## Implementation notes

Dated 2026-10-02. These refine decisions; none changes a locked one.

- IN1 (refines D7). `CfRestClient` has no Builds list read. U6 adds `scripts/libraries/cf-builds.ts` (owned by U6) that calls `requestCf` from `.claude/skills/_shared/libraries/cf-transport` for `GET /builds/workers/{worker_tag}/builds`. L4's client is not edited. Deployments come from the existing `client.listDeployments(scriptName)` (`{id, created_on}`).
- IN7 (changes D7 and design backup-site step 7, operator decision 2026-10-02, review A F1). A manual Build (`build_trigger_source: "manual"`, empty `commit_hash`) has no commit in the Builds API. `resolveDeployedCommit` infers it as the tip of `origin/<build branch>` at `running_on` from local history (`git rev-list -1 --first-parent --before=<running_on> origin/<branch>`), halting `DEPLOYED_COMMIT_UNVERIFIED` when the ref or result is missing. The manifest gains required `deployed_commit_source` (`"build"` or `"inferred"`). The window check is unchanged and applies to both. No L8 or L4 file is edited. Criterion 3 is re-proved live on a manual-newest Build (the L8 launch shape).
- IN2. Read-backs reuse `createCfRestClient`: `listR2Buckets`, `listD1Databases`, `listKvNamespaces`, `listWorkerScripts`, `workerSettings`. No new REST code for them.
- IN3. YAML is parsed with `js-yaml` `load` (repo pattern in `deploy-core.ts`). Registry and `deploy.yaml` are read the way `deploy-core.ts` reads them; reuse its loaders if exported, else copy the same `load` plus schema call into `fleet.ts`.
- IN4. Test runner is `bun test`. Each worker worktree runs `bun install --frozen-lockfile` before tests. Baseline `bun run hooks:parity && bun run contracts:verify` is green at base (1 second).
- IN5. `.claude/settings.json` carries an uncommitted operator change. No unit stages it. Every commit stages explicit paths only, never `git add -A` or `git commit -a`.
- IN6. Python tests call `export-tool.py` through `Bun.spawn(["python3", ...])` from `test/export-tool.test.ts`. No new Python test runner.
