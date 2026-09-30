# Brief: emdash-fleet-backup

## What
A new skill, `admin-emdash-fleet`, gives the agency five routes:
- `setup`: once per account. It creates the backup bucket named by `<LABEL>_EMDASH_BACKUP_BUCKET`, adds a 30-day R2 bucket lock and a 31-day expiry on `sites/`, and proves the lock with a refused delete read back.
- `backup`: daily, over every site in the fleet file.
  - Takes the Time Travel bookmark and a raw `d1 export`.
  - Copies each media object into a dated folder in the backup bucket, checking every copy against the D1 `media.content_hash` by reading it back.
  - Writes a manifest (bookmark, deployed commit, `emdash` versions, lockfile hash, active Worker version) and a per-site run record. The deployed commit comes from the newest successful Build, never from local `HEAD`, because a local commit can be ahead of production. (A,B)
  - Writes a fleet heartbeat for the runner watch.
  - Writes an alert object for each failed site to `_alerts/` for delivery to that project's alert inbox.
  - Never deletes anything under `sites/`.
- `restore-drill`: on demand, for one site. It reorders the raw export into one file, loads it into a fresh D1, and passes only when the re-export's sorted statements equal the backup's. It then serves the restored data from a throwaway Worker with no cron and no email binding, checks a page and a media file, and deletes every throwaway resource, proving each deletion by read-back.
- `register`: adds the current client repo and workspace to the fleet file and runs one `backup` for that site. It is idempotent. (A,B) It halts with `FLEET_SETUP_MISSING` when the backup bucket is absent, and the halt names `admin-emdash-fleet setup`. (A,B)
- `schedule-install`: installs a systemd user timer on the agency machine that runs `backup` daily at `OnCalendar=*-*-* 03:00:00 UTC`. It refuses with `FLEET_LINGER_OFF` when `loginctl show-user` does not read `Linger=yes`. (A,B,C)

This leaf accepts these promises to other leaves:
- L12 `emdash-health-run` reads the run record `_runner/backup/<worker>.json` and the heartbeat `_runner/backup-heartbeat.json`. It delivers the `_alerts/` objects written here, and adds its routes and timer to this skill. This leaf exports `readFleet`, `siteContext`, `readBackupObject`, `writeAlert`, `writeHeartbeat`, `data/alert.schema.json` and the `FLEET_UNITS` installer for that use.
- L13 `emdash-upgrade-route` stores its recovery-point export under `sites/<worker>/upgrade-<ts>/` with this leaf's `uploadBackupObject`, and runs `restore-drill` after each upgrade.
- Before client handoff, the new site gets a registration, a backup and a restore drill (operations 1a "a restore drill runs before handoff"). This leaf adds two phases to L8's `.claude/extensions/emdash-cms/extension.yaml`, as file overlap, right after `emdash-acceptance`: `emdash-fleet-register` (route `register`), then `emdash-restore-drill` (route `restore-drill`). L12 adds `emdash-alert-test` after them. `emdash-go-live-ready` stays the last extension phase. L8 does not depend on these phases. (A,B,C)
- `restore-drill --workspace <ws> [--run-id <id>]` stays runnable from a client repo with no other input. L13 passes `--run-id` for its post-upgrade backup. (A,B)

## Why
EmDash content lives in one D1 database and one R2 bucket per site. Time Travel covers rollback of the live database, but not account loss, a bad migration found late, or media deletions. The probes showed three traps: the raw export cannot be loaded as-is (`D1_RESET_DO`), wrangler's delete output lies under a lock, and Time Travel restore auto-answers yes. A backup only counts once a drill has restored it.

## Done-criteria
1. `bun test .claude/skills/admin-emdash-fleet/test` passes.
   - Reorder tests run `scripts/export-tool.py` on a recorded export that contains a `media` row before `media_folders` exists. The output orders PRAGMA, all `CREATE TABLE`, all `INSERT`, then indexes and triggers. It keeps each trigger body whole and passes local `PRAGMA foreign_key_check` and `integrity_check`.
   - The sorted-compare returns non-equal for an export with one changed row and for one with a missing statement.
   - The fleet-file schema rejects an unknown key and a missing `workspace`.
   - `register` against a fake client whose bucket list lacks the backup bucket halts with `FLEET_SETUP_MISSING` and names `admin-emdash-fleet setup`, before any fleet-file write. (A,B)
   - The backup refuses a project whose `worker.runtime` is not `emdash`.
   - A text scan of the skill's scripts finds no `time-travel restore` invocation.
   - No invocation record holds wrangler's raw `d1 export` output.
2. Live `setup` on the `TAMDOMA` account against a throwaway bucket. The setup record shows the lock rule (30 days on `sites/`) and the expiry rule (31 days on `sites/`), both read back from their list commands. It also shows a lock proof: an object put under `sites/_lockproof/`, then deleted, then read back present.
3. Live `register` and `backup` on one throwaway EmDash site launched through L8's extension up to `emdash-acceptance`, so setup is claimed and imported content holds at least one media item. This L8 launch is the initialized-site fixture for criteria 3 to 5. (A,B,C) The run shows each of these:
   - the manifest and run record read back from the bucket
   - the manifest's `deployed_commit` equal to the newest successful Build's commit, with the active deployment's `created_on` inside that Build's `running_on` to `stopped_on` window. A unit test shows a repo with a local commit ahead of that Build still records the Build's commit. (A,B)
   - A unit test with a deployment `created_on` outside the newest successful Build's window halts `DEPLOYED_COMMIT_UNVERIFIED` with no manifest written. (A,B)
   - A unit test where `deployed_commit` is absent from the local repo halts the drill with `DEPLOYED_COMMIT_MISSING_LOCALLY` before any resource is created. The drill never runs `git fetch`. (A,B)
   - the export object's sha256 equal to the local file's
   - every `media.storage_key` in the export present in the dated copy, with a sha1 that equals its `content_hash`
   - no invocation record containing an `X-Amz-` or `r2.cloudflarestorage.com` URL
4. Negative live run: `backup` on a fleet file whose second site names a D1 database that does not exist. The first site succeeds. The second writes a failed run record and one alert object under `_alerts/` naming that project's `alert_inbox`. The heartbeat lists both results.
5. Live `restore-drill` on the backup from criterion 3.
   - The drill evidence shows the reordered load succeeded and the sorted statements are equal.
   - The throwaway Worker is built from `renderEmdashDrillConfig` at `deployed_commit`. Its config has no `triggers.crons` and no `send_email`, read back from `dist/server/wrangler.json` with `assertEmdashDeployedConfig(root, EMDASH_DRILL_BINDINGS)` and from `GET /workers/scripts/{name}/settings`. (A,B,C)
   - Anonymous `GET /` returns 200, and one `GET /_emdash/api/media/file/<storage_key>` returns bytes whose sha1 equals `content_hash`.
   - List read-backs show the throwaway Worker, D1, KV and bucket absent after cleanup.
6. Live `schedule-install` on the agency machine, after the operator's linger prerequisite is recorded. `systemctl --user list-timers emdash-fleet-backup.timer` shows a next run. One `systemctl --user start emdash-fleet-backup.service` run writes a fresh heartbeat, and `systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus` reads `Result=success` and `ExecMainStatus=0`. (A,B,C) A unit test shows `schedule-install` refusing with `FLEET_LINGER_OFF` on a recorded `Linger=no`, and the rendered timer holding `OnCalendar=*-*-* 03:00:00 UTC`.
7. `bun run skills:typecheck` passes with this skill's `scripts/*.ts`, `scripts/libraries/*.ts` and `test/*.test.ts` added to its file list. `hooks:typecheck` does not cover skills. (A,C)

## Human-only prerequisites
- `loginctl enable-linger <user>` on the agency machine, so the user timers keep running after logout. Owner: operator. It is a system setting (operations Probes, S5), recorded complete before this leaf opens. No script runs it.

## Credentials
- `<LABEL>_CF_ACCOUNT_ID`: the Cloudflare account ID, from the dashboard account home.
- `<LABEL>_CF_WORKERS_BUILDS_API_TOKEN`: the deploy token. This leaf uses its D1 Edit, R2 Edit, Workers KV Storage Edit and Workers Scripts permissions.
- `<LABEL>_EMDASH_BACKUP_BUCKET`: the name the operator picks for the account's backup bucket, for example `tamdoma-emdash-backups`. It lives in each client repo `.env` of that account. This leaf creates the bucket. This leaf reads it itself, through the env name in the registry `emdash.backup_bucket_env`, with `readSecret`, and halts on an empty value. L4's `resolveEmdashAccount` does not return it. (A,B,C)
- `EMDASH_FLEET_FILE`: the absolute path of the agency fleet file, read by `register`. It is not a secret. `register` halts with `FLEET_FILE_MISSING` when it is empty. (A)
- All of these are read in each client repo, because each site's backup runs with `cwd` set to that repo and Bun loads its `.env`. No value is printed.
- The alert inbox is `worker.emdash.alert_inbox` in each project's deploy config. It is not a secret.
