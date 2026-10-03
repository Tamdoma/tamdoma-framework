# Design: emdash-fleet-backup

## Binding decisions, verbatim

### operations
Operator 2026-09-29, verbatim: "1a | 2a - how will that happen. This needs to be done by an agent on demand or automatically? | 3a"
- 1a: the agency owns restore. D1 Time Travel is the everyday database restore. One daily agency fleet script over every registry EmDash site takes a `d1 export` and dated media copies to a backup bucket in a separate agency account, kept 30 days, never mirroring deletions. Each run records the Time Travel bookmark, code and lockfile version, and checks that every media reference resolves in the copy. Secrets, including the full encryption-key rotation list, live in the agency secret manager under registry env names. A restore drill runs before handoff and after each upgrade on a throwaway Worker, D1 and bucket, with scheduled tasks and email off. Foreclosed: 1b monthly, 1c JSON backups.
- 2a, with the operator's question answered: detection is automatic, the upgrade is on demand. The daily fleet script compares each site's pinned `emdash` with the latest release and flags security advisories to the agency inbox. The operator asks an agent to run the `dev-build-emdash` route `upgrade` in one client repo at a time, agency canary site first. Framework releases carry the kit pin through `admin-factory-update`, and the route bumps the client project's pin. Steps:
  1. Edit freeze: a temporary Access app on `/_emdash/admin*` and the write API paths (content, schema, media writes), with public media paths (`/_emdash/api/media/file/*`, `/_emdash/media/asset/*`) left open, allowing only the agency admin and the service token. Verify that an anonymous page and image load and that client admin is blocked.
  2. With the freeze holding, list scheduled publications due in the window. If any are due, pick another window. Clients can't add new ones while frozen.
  3. Recovery point: Time Travel bookmark plus `d1 export`.
  4. Bump `emdash` and `@emdash-cms/cloudflare` to the same exact version, operator checkpoint, push, wait for Builds, `emdash migrate --check` against the D1 database, smoke checks, operator checkpoint.
  5. Rollback while frozen: the Worker's previous version if compatible, else Time Travel to the bookmark. Remove the freeze app and confirm client login works. After that, fix forward only.
  Not automatic end to end, because forward-only migrations on client databases need a go/no-go. Foreclosed: 2b client upgrades, 2c automatic bumps.
- 3a: one agency inbox on each account's Cloudflare notifications. An hourly health run, separate from the daily backup, checks homepage, sitemap and admin login, latest Builds status, scheduled-task recency and errors, overdue publications, backup freshness, and D1, R2 and Images usage. The runner's own failure alert is watched separately, and alert delivery is tested before handoff. Foreclosed: 3b per-site uptime service, 3c client calls.

Operator 2026-09-29, verbatim: "I want to update on demand, no automatic scripts. We'll monitor for updates on the Internet."
- 2a revised: no automatic version detection. The agency watches EmDash releases and security notices itself and asks an agent to run the `upgrade` route when it decides to. The route steps stand.
- Operator 2026-09-29, verbatim: "Q1a". The daily backup run (1a) and the hourly health run (3a) stay automatic. Only update detection is removed.

Operator 2026-09-29, verbatim: "n4 - the backup account will be the same as the main account." and "n5 - we're not using anything"
- N5: `EMDASH_ENCRYPTION_KEY` is optional (core/src/config/secrets.ts:131) and only encrypts plugin settings of `type: "secret"` (docs secrets.mdx, "The encryption key"). This plan uses no such plugin: email is a binding, OAuth credentials are env. The key is not set, so no secret manager is needed. OAuth secrets live as Worker secrets plus the client repo `.env`, and a lost one is regenerated in GitHub. Revises 1a's secret manager line.
- N4: the backup bucket moves to the main paid account. Operator answer 2026-09-29, "n4 - lock" (A): an R2 bucket lock rule keeps each backup undeletable for 30 days, so a bad token or script can't wipe backups. Account suspension still reaches both.

Operator 2026-09-29, verbatim: "n4 - lock" and "n9 - this is per project, a variable"
- N4 lock: the backup bucket on the main account gets an R2 bucket lock rule with 30-day retention. Bucket lock create and a refused delete are probes.
- N9: the alert inbox is a per-project value in the project's deploy config, not one agency inbox. The hourly health run and the daily backup send their alerts to it. Cloudflare's own account notifications stay account-wide.

This leaf owns these parts:
- 1a: the daily fleet script, the export, dated media copies, 30 days, no mirrored deletions, bookmark, code and lockfile version, the media reference check, and the restore drill
- 1a's automatic schedule, from Q1a
- N4 and N4 lock: the bucket on the main account, the 30-day lock, and the refused-delete proof
- N9 for backup alerts: each alert names the project's inbox
- N5: no secret manager and no encryption key backed up
- the drill run "after each upgrade", which L13 invokes

2a's version detection is removed by 2a revised, so the backup does not compare versions. The upgrade steps belong to L13 `emdash-upgrade-route`. 3a belongs to L12 `emdash-health-run`, except that backup freshness is read from this leaf's run record.

### deploy-runtime
Operator 2026-09-29, verbatim: "2a | 3a" and "1a (02)". Q1 was answered after the operator asked for the deploy skill's name (`dev-cf-workers-deploy`).
- 1a: `dev-cf-workers-deploy` gains `runtime: static|emdash` in the project deploy config. `static` is the default and is unchanged. `emdash` renders the Worker entry, bindings, cron, placement and `EMDASH_SITE_URL`, sets secrets from environment variables named in the accounts registry, replaces `main_absent` with an entry-file proof, and inspects `.wrangler/deploy/config.json` on every step. Pitfalls recorded in the merge also carry: exact wrangler 4.125.x run from the project, compressed size limit, five cron triggers per free account, Builds trigger audit, slow first response, 10 D1 per free account. The extension's deploy is a bringup rerun on the existing workers.dev Worker with `runtime: emdash`. It adds no new public deploy action (attach-point rebuttal B). Foreclosed: 1b separate EmDash deploy skill.
- 2a: moot under the revised attach point. Client review runs on the static site, so Lens never wraps EmDash pages. The extension turns the static review wrapper off before converting (attach-point B), and the kit's `src/worker.ts` has one variant.
- 3a: one permanent Worker, D1 and R2. Content is imported once, after client review. At go-live `EMDASH_SITE_URL` and Astro `site` change to the real domain, the domain is attached, and the admin, OAuth sign-in, media and cache purge are checked. Evidence records the deployed `EMDASH_SITE_URL`. The OAuth callback list includes both addresses. Custom-domain attach keeps Worker variables. Rollback keeps D1 and R2 under an explicit recovery policy because a static rollback serves stale content (attach-point B). Branch previews are off or isolated. Foreclosed: 3b separate preview and production stacks.

Two parts apply here. From 1a: the exact wrangler run from the project (through L4's project runner) and "inspects `.wrangler/deploy/config.json` on every step" (the drill Worker's build is inspected the same way). From 3a: "one permanent Worker, D1 and R2" and "Rollback keeps D1 and R2 under an explicit recovery policy". This leaf is that recovery policy's backup half. The rest belongs to L4 `emdash-deploy-profile`.

### Probe rules (verbatim from DRAFTING cross-leaf rules)
- Backup and restore (operations Probes, Rules for L11 and L12): prove deletes by reading back, raw export stored, recovery reorders into one file (split with `sqlite3.complete_statement`, PRAGMA, CREATE TABLE, INSERT, then indexes and triggers) into a fresh isolated D1, passes only when the re-export's sorted statements equal the backup's. No script runs `d1 time-travel restore`, which auto-answers yes non-interactively. Restore is an operator-run step.
- Deploy (deploy-runtime Probes, Rules for L4): token needs Workers KV Storage Edit, deployer creates the SESSION namespace and pins its ID, `EMDASH_SITE_URL` set to workers.dev before setup, Builds build variable `BUN_VERSION` matches the lockfile's Bun, wrangler's `d1 export` output holds a presigned URL and is never logged raw.

From the Deploy rule: the drill Worker gets its own SESSION namespace with a pinned ID and `EMDASH_SITE_URL` set to its workers.dev address, and no `d1 export` output is ever logged raw.

### operations Probes rules, verbatim
- S2: "Rule: backup and cleanup scripts prove state by reading it back, never by the delete command's output."
- S3: "Rule for L11: backups store the raw export. Recovery reorders it into one file, loads it into a fresh isolated D1, and passes only when the re-export's sorted statements equal the backup's. Time Travel is for rollback of the live DB (O1). The export is for independent recovery (O2), and the drill is required before claiming a backup is recoverable (B D1)."
- S3 Time Travel: "Pitfall: wrangler's "OK to proceed (y/N)" prompt falls back to **yes** non-interactively. Rule for L11 and L12: no script runs `time-travel restore` automatically. Restore is an operator-run step with the bookmark and undo bookmark recorded."
- S4: "Rule for L11: the drill proves recovery end to end: reordered one-file load into a fresh D1, media copy, a Worker with no cron and no `send_email` pointed at them, and anonymous page and media reads."
- S5: "Rule for L11 and L12: the notification-policy read needs a notifications-read permission on the token, or it is dropped. Worker health comes from GraphQL. `loginctl enable-linger <user>` is a human-only prerequisite, recorded before L11 and L12 open."
- S7: "Rule for L11 and L12: `OnCalendar` is in the machine's local time zone, so the design states the zone or writes an explicit `UTC` suffix. Read-back uses `list-timers <timer>` and the service's `Result` and `ExecMainStatus`." (A,B,C)

How they apply: S2 and S3 are the leaf's rules below. S4 is `restore-drill`'s pass condition, so the drill Worker comes from L4's `renderEmdashDrillConfig` with no `send_email` and no cron. (A,B,C) From S7, the timer writes `UTC` and the install reads back `list-timers`, `Result` and `ExecMainStatus`. (A,B,C) From S5, `schedule-install` never runs `loginctl enable-linger`. It reads `loginctl show-user` and fails with `FLEET_LINGER_OFF` when `Linger` is not `yes`, naming the operator step. The notification-policy part of S5 belongs to L12, which drops that read.

## Excluded binding decisions
- editor-access: Access, OAuth, email and roles set no backup behavior. The drill Worker has no email binding and no OAuth secrets by design (operations 1a "email off").
- media: Images Paid and image rendering do not change the backup. Media bytes are copied unchanged.
- landing-fleet: one site per client is already the unit of the fleet file. Workers Paid is L4's preflight.
- runtime-shape: the extension position and cache set no backup behavior.
- admin-branding, content-authority, content-model, landing-hub, landing-multi-offer, scope, seo-surfaces, verification: none of them sets backup or restore behavior.
- Probe rules not applying: Go-live (L8), Email (L8), Cache, Seed options, Setup seed, Import, `$media`, PUT round-trip (L6, L7), Evidence of publish (L8, L9).

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

How each rule applies here:
- Never mock auth: live runs use the real account token. Unit tests exercise only local file logic (reorder, compare, schema).
- Server-side authorization on every non-public path: the backup bucket is private R2 with no public access. The drill Worker holds restored public content only. Its admin still requires EmDash sign-in, and no OAuth secret is set, so no one can sign in.
- State changes as real backend mutations: every put is read back. The lock is proven by a delete followed by a read-back that still finds the object. Every cleanup delete is proven by a list read-back.
- No hardcoded secrets: env names come from L4's registry `emdash` block. Values are read per client repo and never printed.
- No vanity tests: the reorder test uses a real FK-order failure case. The compare tests use one changed row and one missing statement.
- Negative and edge cases: a changed row, a missing statement, a wrong runtime, an unknown fleet key, a missing D1, a trigger body containing `;`, and a `media` row with a null `content_hash` (recorded as unverifiable, which fails the media check).
- End-to-end flow: backup and drill are non-browser flows. Criteria 3 and 5 are real invocations, and the manifest and drill evidence are the artifacts.
- Cheapest sufficient test: reorder and compare are local tests on a recorded export. The D1 load, the lock and the drill Worker are live, because D1's FK enforcement and R2 locks only show up remotely.
- Chain triggers: the recorded export comes from one real run. It is a local EmDash project with a seed that holds one media item in a folder, exported with `wrangler d1 export --local`, with the capture command and date in `test/fixtures/README` next to it. It is re-recorded, never hand-patched. L12 and L13 replay this leaf's run record and manifest from one recorded live run.
- Slow or live-run fixes: they follow the standing rule. A bug found in L4's renderer during the drill gets a fail-first test in L4's tests.
- Writer and checker share one rule: `export-tool.py` holds the single statement splitter. `reorder` and `sorted-equal` both call it, so the loader and the comparer split the same way.
- Agent-owned work: every step is agent work. The only human steps are an operator-run Time Travel restore (never scripted), the human-only prerequisites in L4, and `loginctl enable-linger`, which the operator completes before this leaf opens.
- Secrets in the consumer repo `.env`: the fleet runner spawns each site's work with `cwd` set to that client repo, so Bun loads that repo's `.env`. Nothing is copied off the machine. This is also why the scheduler is a local systemd user timer. CI or a Worker would need a second credential store off the machine.

## Leaf architecture

### Owned surfaces (all new, under `.claude/skills/admin-emdash-fleet/`)
- `SKILL.md`: frontmatter `name: admin-emdash-fleet` and `routes:` with these entries:
  - `setup: [phases/setup]`
  - `backup: [phases/backup]`
  - `restore-drill: [phases/restore-drill]`
  - `register: [phases/register]` (A,B)
  - `schedule-install: [phases/schedule-install]`

  Each subroutine names its Bash command. The header uses the `inject-context.ts` line like `dev-cf-workers-deploy/SKILL.md`.
- `subroutines/phases/setup.md`, `backup.md`, `restore-drill.md`, `register.md` and `schedule-install.md`.
- `.claude/extensions/emdash-cms/extension.yaml` (L8's file, overlap only): insert two phases right after `emdash-acceptance`. L12 inserts `emdash-alert-test` after them. (A,B,C)
  - `{name: emdash-fleet-register, skill: admin-emdash-fleet, route: register, checkpoint: false}`
  - `{name: emdash-restore-drill, skill: admin-emdash-fleet, route: restore-drill, checkpoint: false}`
- `data/emdash-fleet.schema.json`: `{_schema_version: "1.0.0", sites: [{repo_root: string (absolute), workspace: string}]}`, with `additionalProperties: false`. The fleet file lives in the agency's consumer repo at `.spec/shared/infrastructure/emdash-fleet.yaml`.
- `data/backup-manifest.schema.json` and `data/backup-run-record.schema.json`.
- `data/alert.schema.json`: `{_schema_version, id, created_at, source: "backup" | "health" | "runner", worker, alert_inbox, subject, body}`. L12 adds no second alert shape.
- `data/fleet-heartbeat.schema.json`: `{run_id, kind: "backup", started_at, finished_at, sites: [{worker, status, alert_inbox}]}`.
- `scripts/libraries/fleet.ts`: `readFleet(path): Fleet`, and `siteContext(site): SiteContext`, which resolves `deploy.yaml`, the account through the existing `resolveAccount`, and the backup bucket through the registry `emdash.backup_bucket_env` with `readSecret`, halting on an empty value. It does not call `resolveEmdashAccount`. (A,B,C)
- `scripts/libraries/backup-store.ts`:
  - `uploadBackupObject(runner, bucket, key, file)`, which puts and then reads back with a sha256 compare
  - `readBackupObject`
  - `writeAlert(runner, bucket, alert)`
  - `writeRunRecord` and `writeHeartbeat`

  All calls go through L4's `createWranglerRunner(account, dryRun, projectRoot)`. (A,B)
- `scripts/export-tool.py`: Python 3 standard library only, the same pattern as `.claude/skills/test-audit-backlink-portfolio/scripts/*.py`. Subcommands:
  - `media-keys <sql>`: loads the file into `sqlite3` `:memory:` and prints `[{storage_key, content_hash}]` as JSON
  - `reorder <raw> <out>`: splits with `sqlite3.complete_statement` and orders PRAGMA, `CREATE TABLE`, `INSERT`, then `CREATE INDEX` and `CREATE TRIGGER`
  - `check <sql>`: runs `foreign_key_check` and `integrity_check`
  - `sorted-equal <a> <b>`: exits 0 only when the sorted statement lists match, and prints counts only
- `scripts/run-setup.ts --repo <repo_root> --workspace <ws>` does these steps:
  1. `wrangler r2 bucket create` when `GET /r2/buckets` lacks the bucket.
  2. `wrangler r2 bucket lock add <bucket> backups-30d sites/ --retention-days 30`, then `lock list`.
  3. `wrangler r2 bucket lifecycle add <bucket> expire-31d sites/ --expire-days 31 --force`, then `lifecycle list`. `--force` is the proven non-interactive form (operations Probes, S5). (A,B)
  4. The lock proof: `r2 object put`, `r2 object delete` and `r2 object get` on `sites/_lockproof/<ts>`.
- `scripts/run-backup.ts --fleet <path>`: for each site, spawns `bun <skill>/scripts/backup-site.ts --workspace <ws>` with `cwd: repo_root`. A failed site never stops the others. After the loop it writes `_runner/backup-heartbeat.json` to each account bucket touched and exits non-zero when any site failed.
- `scripts/backup-site.ts` runs these steps:
  1. `wrangler d1 time-travel info <db>`, parsing the bookmark.
  2. `exportToFile(["d1", "export", <db>, "--remote", "--output", <tmp>/d1.sql], <tmp>/d1.sql)`. Step 3 uploads that file. (A,B)
  3. Upload to `sites/<worker>/<run_id>/d1.sql`.
  4. `export-tool.py media-keys`.
  5. For each key: `wrangler r2 object get <media_bucket>/<key> --file <tmp> --remote`, a sha1 check against `content_hash`, then upload to `sites/<worker>/<run_id>/media/<key>` and read back.
  6. `GET /workers/scripts/{name}/deployments` for the active version.
  7. Read `deployed_commit`, the commit SHA of the newest successful Build from `GET /builds/workers/{worker_tag}/builds` (`build_trigger_metadata.commit_hash`), with `worker_tag` from L4's `worker.emdash.resources`. Local `HEAD` is never used, because a local commit can be ahead of production. (A,B)
     - Verify that the active deployment came from that Build. The newest deployment's `created_on` from step 6 must fall between the Build's `running_on` and `stopped_on`. A direct `wrangler deploy` replaces the active Worker without a Build (operations S9), so without this check the manifest could name code that is not live. (A,B)
     - Manual Builds (changed 2026-10-02 by operator decision, review A F1): L8's launch and go-live start production Builds through the Builds API. Those Builds record `build_trigger_source: "manual"` and an empty `commit_hash`, and the single-Build endpoint has no other commit field. When the newest successful Build is manual, `deployed_commit` is inferred as the tip of `origin/<build_trigger_metadata.branch>` at the Build's `running_on`, from local history: `git rev-list -1 --first-parent --before=<running_on> origin/<branch>`. No `git fetch`, and a missing remote-tracking ref or an empty result halts `DEPLOYED_COMMIT_UNVERIFIED`. The manifest records `deployed_commit_source` as `"build"` (the Build's own `commit_hash`) or `"inferred"`. The window check below applies to both. Local `HEAD` is still never used. Known ceiling: the rule reads committer dates, so a commit made before `running_on` but pushed after it is misread, which is why the source is recorded. (A,B)
     - When the window check fails, halt `DEPLOYED_COMMIT_UNVERIFIED`. The backup writes no manifest and the drill runs nothing. (A,B)
     - The window is a rule built on proven fields (deploy-runtime S5 and S8 for the Build fields, deploy-runtime S5 and operations S9 for the `/deployments` read, whose `created_on` field is documented but was not printed). No probe links a Build to a deployment directly. (A,B)
  Read the `emdash` and `@emdash-cms/cloudflare` versions and the `bun.lock` sha256 from `git show <deployed_commit>:<file>`. (A,B)
  8. Write the manifest, then the run record `_runner/backup/<worker>.json`.

  On any failure it writes an alert with `source: "backup"` and the failed run record, then exits non-zero. Temp files are deleted on exit.
- `scripts/run-restore-drill.ts --workspace <ws> [--run-id <id>]` runs with `cwd` set to the client repo:
  1. Download the export and manifest.
  2. `export-tool.py reorder` and `check`.
  3. `wrangler d1 create drill-<worker>-<ts>`.
  4. `wrangler d1 execute <drill_db> --remote --file <reordered> --yes`.
  5. `exportToFile(["d1", "export", <drill_db>, "--remote", "--output", <tmp>/reexport.sql], <tmp>/reexport.sql)`, then `export-tool.py sorted-equal` on the backup file and that file. (A,B)
  6. `wrangler r2 bucket create drill-<worker>-<ts>` and put each media copy at its `storage_key`.
  7. `wrangler kv namespace create drill-<worker>-<ts>-session`.
  8. `git worktree add <tmp> <manifest.deployed_commit>` from the local client repo, then `bun install --frozen-lockfile`. There is no `git fetch`. When `git cat-file -e <deployed_commit>^{commit}` fails, halt `DEPLOYED_COMMIT_MISSING_LOCALLY` and create nothing. The agency pushes every deploy from this repo, so the commit is normally local. (A,B)
  9. Render the drill config with L4's `renderEmdashDrillConfig` (name `drill-<worker>-<ts>`, `site_url` set to the drill workers.dev URL). It has no `send_email`, crons `[]` and `workers_dev: true`. Build, then `assertEmdashDeployedConfig(<tmp>, EMDASH_DRILL_BINDINGS)`, then `wrangler deploy`. (A,B,C)
  10. Anonymous `GET /` and one media file with a sha1 check.
  11. Cleanup: `wrangler delete`, `d1 delete`, `kv namespace delete`, object deletes, then `r2 bucket delete`. The drill bucket has no lock, so its deletes are real. Each is proven by a list read-back, never by command output. Remove the worktree. The non-interactive form of each delete comes from ops S10. (A,B,C)
  12. Write evidence to `<repo>/.spec/workspaces/<ws>/infrastructure/restore-drill-<ts>.json`.
- `scripts/run-register.ts --workspace <ws>`, run with `cwd` set to the client repo: first lists the account's R2 buckets and halts with `FLEET_SETUP_MISSING` when the bucket named by `<LABEL>_EMDASH_BACKUP_BUCKET` is absent. The halt names the one-time command `admin-emdash-fleet setup`. (A,B) Then it reads `EMDASH_FLEET_FILE`, adds `{repo_root: cwd, workspace}` when absent, validates the file against the schema, then runs `backup-site.ts --workspace <ws>` once and requires an ok run record read back. (A,B)
- `scripts/run-schedule-install.ts --fleet <path>`:
  - Writes `~/.config/systemd/user/emdash-fleet-backup.service`, with `ExecStart` running `bun <consumer_repo>/.claude/skills/admin-emdash-fleet/scripts/run-backup.ts --fleet <abs path>` and `WorkingDirectory` set to the consumer repo.
  - Writes `emdash-fleet-backup.timer` with `OnCalendar=*-*-* 03:00:00 UTC` and `Persistent=true`. (A,B,C)
  - First reads `loginctl show-user $USER -p Linger` and fails with `FLEET_LINGER_OFF` unless it prints `Linger=yes`. Linger is the operator's human-only prerequisite, and no script runs `loginctl enable-linger`.
  - Runs `systemctl --user daemon-reload` and `systemctl --user enable --now emdash-fleet-backup.timer`, then reads back with `systemctl --user list-timers emdash-fleet-backup.timer`. After one `systemctl --user start` of the service it reads `systemctl --user show <service> -p Result -p ExecMainStatus` and requires `Result=success` and `ExecMainStatus=0`. (A,B,C)
  - The unit list is one exported constant, `FLEET_UNITS`, that L12 extends.
- `test/*.test.ts` and `test/fixtures/` (the recorded export and a recorded run record and manifest).
- Root `package.json`: script `test:emdash-fleet` set to `bun test .claude/skills/admin-emdash-fleet/test`. `skills:typecheck` gains this skill's scripts, libraries and tests. (A,C)

### Rules inside the leaf
- Nothing under `sites/` is ever deleted by a script. Expiry is the 31-day lifecycle rule. The lock covers 30 days.
- Wrangler's `d1 export` output is discarded through `exportToFile`. Presigned URLs never reach logs, evidence or model context.
- No script passes `time-travel restore`. A test enforces this.
- The drill passes only when all three hold: `sorted-equal` succeeds, the page returns 200, and the media sha1 matches.

### Exclusions
- There is no alert delivery (L12's watch Worker delivers `_alerts/`).
- There are no health checks (L12).
- There is no upgrade flow (L13).
- There is no Time Travel restore command. An operator runs it by hand with the recorded bookmark.

### Dependencies
- Blocked by `emdash-deploy-profile` (L4). This leaf calls L4's `createWranglerRunner(account, dryRun, projectRoot)` (`exportToFile(args, outputPath)`, project `cwd`) (A,B), `renderEmdashDrillConfig`, `EMDASH_DRILL_BINDINGS` and `assertEmdashDeployedConfig`. It reads `worker.emdash` (D1 name and ID, media bucket, `alert_inbox`, `resources.worker_tag`) and the registry `emdash.backup_bucket_env` name that L4 adds. (A,B,C)
- Account setup owner: this leaf's criterion 2 runs `setup` on the `TAMDOMA` account. A new account's first handoff runs `admin-emdash-fleet setup` when `register` halts with `FLEET_SETUP_MISSING`. L8's phase list stays unchanged. (A,B)
- Blocked by `emdash-launch` (L8). The live criteria use L8's launch as the initialized-site fixture: setup claimed, content and media imported. This leaf also inserts its two phases into L8's `extension.yaml`. L8 does not depend on this leaf, so there is no cycle. (A,B,C)
