# Operations: emdash-operations

REST paths are relative to `https://api.cloudflare.com/client/v4/accounts/{account_id}` unless stated otherwise. All wrangler commands run from the client repo's `node_modules/.bin/wrangler` (L4's project runner). "ops" means `forks/operations.md` Probes, "deploy" means `forks/deploy-runtime.md` Probes, "access" means `forks/editor-access.md` Probes, "verification" means `forks/verification.md` Probes.

## emdash-fleet-backup

| Operation | Proof |
|---|---|
| `GET /r2/buckets` (does the bucket exist, cleanup read-back) | deploy P0 (200) |
| `wrangler r2 bucket create <bucket>` | deploy S2 Cloudflare resources |
| `wrangler r2 bucket lock add <bucket> <name> sites/ --retention-days 30` | ops S2 bucket lock (proven with `--retention-days 1`) |
| `wrangler r2 bucket lock list <bucket>` | ops S2 bucket lock |
| `wrangler r2 bucket lifecycle add <bucket> <name> sites/ --expire-days 31 --force` | ops S5 |
| `wrangler r2 bucket lifecycle list <bucket>` | ops S5 |
| `wrangler r2 object put <bucket>/<key> --file <f> --remote` | ops S2 bucket lock, ops S4 |
| `wrangler r2 object delete <bucket>/<key> --remote` (lock proof only) | ops S2 bucket lock |
| `wrangler r2 object get <bucket>/<key> --file <f> --remote` (read-back, media fetch) | ops S2 bucket lock, ops S4 |
| `wrangler d1 time-travel info <db>` | deploy S2 EmDash deploy, second try, and ops S3 D1 backup with data |
| `wrangler d1 export <db> --remote --output <file>` with output discarded | ops S3 D1 backup with data, ops S4, deploy S2 (presigned URL rule) |
| Local `sqlite3` load of the export into `:memory:` (media keys, `foreign_key_check`, `integrity_check`) | ops S3 D1 restore |
| Reorder with `sqlite3.complete_statement` into one file | ops S3 D1 restore (one-file fix), ops S4 |
| `wrangler d1 create drill-<worker>-<ts>` | ops S3 D1 restore, ops S4 |
| `wrangler d1 execute <drill_db> --remote --file <reordered>.sql --yes` | ops S4 (542 queries) |
| Re-export and sorted-statement compare | ops S3 D1 restore, ops S4 |
| `GET /workers/scripts/{name}/deployments` (active version) | deploy S2 EmDash deploy, first try, deploy S5 |
| `GET /builds/workers/{worker_tag}/builds`, commit SHA of the newest successful Build (`deployed_commit`), verified by the active deployment's `created_on` inside the Build's `running_on` to `stopped_on` window | List call: deploy S5 (200). Commit and window fields: deploy-runtime S8 (`build_trigger_metadata.commit_hash`, `running_on`, `stopped_on`). `created_on`: the documented deployments field, on the same read as deploy-runtime S5 and operations S9 (those probes printed IDs and versions, not the timestamp). The window check is a rule on these fields, not a probed link. A mismatch halts `DEPLOYED_COMMIT_UNVERIFIED` (A,B) |
| `git show <deployed_commit>:package.json` and `:bun.lock`, and `git cat-file -e <deployed_commit>^{commit}` (halt `DEPLOYED_COMMIT_MISSING_LOCALLY`, no fetch) | Local git, no network (A,B) |
| `register`: fleet file read, add and schema check, then one `backup-site.ts` run | Local plus the backup rows above (A,B) |
| `wrangler kv namespace create <title>` (drill SESSION) | deploy S2 EmDash deploy, second try, ops S4 |
| `git worktree add <tmp> <commit>` and `bun install --frozen-lockfile` | Local |
| `astro build` and `wrangler deploy --config <drill config>` with no cron and no `send_email`, rendered by `renderEmdashDrillConfig` | ops S4 (`send_email: []`) (A,B,C) |
| `GET /workers/scripts/{name}/settings` and `/schedules` on the drill Worker | ops S4 |
| Anonymous `GET /` on the drill Worker pointed at a restored D1 | ops S4 |
| Anonymous `GET /_emdash/api/media/file/<storage_key>` on the drill Worker | ops S4 |
| Cleanup: `wrangler delete --name <drill>`, `wrangler d1 delete <db>`, `wrangler kv namespace delete`, `wrangler r2 bucket delete` | ops S10 (A,B,C) |
| Cleanup: `wrangler r2 object delete` per key on the unlocked drill bucket, then `r2 object get` read-back absent | ops S10 (unlocked keys absent on `r2 object get` read-back, locked key stays). (A,B) |
| Cleanup read-back: `GET /workers/scripts`, `GET /d1/database`, `GET /r2/buckets` | deploy P0 (200) |
| Cleanup read-back: `GET /storage/kv/namespaces` | deploy S5 |
| `loginctl show-user $USER -p Linger` (refuse unless `yes`) | ops S5, re-read 2026-09-29 23:48 UTC (`Linger=no`) |
| `systemctl --user daemon-reload`, `enable --now <timer>` with `OnCalendar=*-*-* 03:00:00 UTC`, `list-timers <timer>`, `start <service>`, `show <service> -p Result -p ExecMainStatus` | ops S7 (throwaway unit installed, started and removed) (A,B,C) |
| `loginctl enable-linger` | Not run by any script. Operator prerequisite (ops S5 rule) |

## emdash-health-run

| Operation | Proof |
|---|---|
| `GET https://<site>/` and liveness routes (existing `checkLiveness`) | deploy S4, deploy S5 (anonymous `/` and `/about` 200) |
| Sitemap fetch (existing `verifyDeployedSitemap`: `/sitemap.xml` and `/sitemap-index.xml`) | deploy S5 (`/sitemap.xml`), ops S7 |
| Anonymous `GET /_emdash/admin` returns 302 to `/_emdash/admin/login` | access S3 gate removal, verification S5 |
| `GET /builds/workers/{worker_tag}/builds` (latest Build) | deploy S5 |
| `POST https://api.cloudflare.com/client/v4/graphql` `workersInvocationsAdaptive` (Worker errors by status, watch Worker first run) | deploy S5, ops S5, ops S6 |
| `GET /_emdash/api/dashboard` with `Authorization: Bearer $EMDASH_TOKEN` (`schedulerHealth`, `overdueScheduled`) | ops S7 |
| `GET /_emdash/api/content/{collection}?status=scheduled` and `?status=published` with a bearer token | verification S6 |
| `wrangler r2 object get <bucket>/_runner/backup/<worker>.json` | ops S2 bucket lock, ops S6 (`--pipe`) |
| `wrangler r2 object put` for alerts, health records and heartbeats | ops S2 bucket lock |
| `GET /d1/database/{id}` (`file_size`) | ops S5, deploy S5 |
| `wrangler r2 bucket info <media_bucket>` | ops S5, deploy S5 |
| GraphQL `imagesUniqueTransformationsAccumulatedSinceStartOfMonth` | ops S5, deploy S5 |
| Watch Worker `wrangler deploy --config <tmp>/wrangler.jsonc` with R2 binding, `send_email`, cron and `workers_dev: false` | ops S6 (same bindings and cron), ops S4 (`--config`) |
| Watch Worker `env.ALERT.send({from: {name, email}, to, subject, text})` from `scheduled()`, returning a messageId | ops S6 |
| Watch Worker R2 binding `list`, `get`, `put`, `delete` and `head` on `_alerts/`, `_alerts/sent/`, `_alerts/failed/` and `_runner/` | ops S6 (A,B) |
| Watch Worker cron firing | ops S6 (first run after a deploy can lag) |
| `GET /workers/scripts/emdash-fleet-watch/settings` and `/schedules` (read-back) | deploy S5, ops S4 |
| Negative test: project-runner `wrangler deploy` of a Worker version returning 500 on `/`, one `health` run that alerts, then redeploy of the EmDash build and one `health` run that recovers | ops S9 (500 version over the drill Worker, then the EmDash build back to 200). The `health` runs are the leaf's own tests. (A,B) |
| `systemctl --user` timer install for `emdash-fleet-health` with `OnCalendar=hourly UTC`, `list-timers`, `show -p Result -p ExecMainStatus` | ops S7 (A,B,C) |
| `alert-test`: `GET /workers/scripts` lists `emdash-fleet-watch` | deploy P0 (200) |
| Cleanup: delete the watch Worker (`wrangler delete --name emdash-fleet-watch`) with `GET /workers/scripts` read-back | ops S10 (A,B,C) |
| Cleanup: `wrangler r2 object delete` on `_runner/` and `_alerts/` keys (outside the `sites/` lock) with `r2 object get` read-back absent | ops S10 (unlocked keys absent on `r2 object get` read-back, locked key stays). (A,B) |

## emdash-upgrade-route

| Operation | Proof |
|---|---|
| L5 `openGate` with `pathFreezePlan` (A,B,C): `POST /access/service_tokens`, `POST /access/apps` with public path destinations `<host>/_emdash/admin` and `<host>/_emdash/api` (allow plus `non_identity`), and `<host>/_emdash/api/media/file` (`bypass` everyone) | access S5 |
| L5 `closeGate` (A,B,C): `DELETE /access/apps/{id}`, `DELETE /access/service_tokens/{id}`, list read-back | access S5, access S3 gate removal |
| Anonymous `/_emdash/admin` and `/_emdash/api/*` get 302 to `*.cloudflareaccess.com` on the path-scoped apps, media file 200 | access S5 |
| Service-token `GET /_emdash/admin` gets 302 to `/_emdash/admin/login` | access S5 |
| Playwright headless load of `/` with image `naturalWidth` checks during the freeze | Playwright headless runs: access S6, landing-hub S7. Anonymous `/` and media 200 under the freeze: access S5 |
| `GET /_emdash/api/manifest` and `GET /_emdash/api/content/{collection}?status=scheduled` and `?status=published`, paginated, with service-token headers and a bearer token during a path freeze | operations S8 (path freeze, bearer plus service-token headers: manifest, `?status=scheduled`, `nextCursor` pages), verification S6 (`?status=published`). Access matches the path, not the query string, so the frozen `?status=scheduled` call proves the headers on `/_emdash/api/content/{collection}` for every status filter, and verification S6 proves the `published` filter itself. (A,B) |
| `POST /_emdash/api/content/{collection}` draft, then `POST .../{id}/schedule` `{scheduledAt}` (negative test entry) | verification S6 |
| `DELETE /_emdash/api/content/{collection}/{id}` and `.../permanent` (negative entry cleanup) | verification S6 |
| `wrangler d1 time-travel info <db>` | ops S3 D1 backup with data |
| `wrangler d1 export <db> --remote --output <file>` with output discarded | ops S3 D1 backup with data, ops S4 |
| `wrangler r2 object put` and `get` into `sites/<worker>/upgrade-<ts>/` | ops S2 bucket lock |
| `GET /workers/scripts/{name}/deployments` | deploy S2 EmDash deploy, first try, deploy S5 |
| `bun install` after editing exact versions, then git commit | Local plus existing `commitExactFiles` |
| Push and remote head check (`pushProductionBranch`, `verifyRemoteProductionCommit`) | deploy S8 (A,B) |
| `git reset --keep <pre_bump_head>` on a bump no-go | Local (A,B) |
| Builds deploy of the pushed commit and wait (`GET /builds/workers/{tag}/builds`, `GET /builds/builds/{uuid}`) | deploy S4 Build 2 (push-triggered), deploy S5 (polling to `success`) |
| `PATCH /builds/triggers/{uuid}/environment_variables` `{BUN_VERSION}` when the lockfile's Bun changes | deploy S5 |
| `emdash migrate --status --json --from-config --d1 <db_id>` with `CLOUDFLARE_ACCOUNT_ID` in env | ops S5 |
| `emdash migrate --check --json --from-config --d1 <db_id>` with `CLOUDFLARE_ACCOUNT_ID` in env | ops S5 |
| `GET /` first request with a 120 s budget | deploy-runtime S2 (the first request after deploy waited until the tables existed). The 120 s budget is a rule, not a proven call. (A,C) |
| `git revert --no-edit <bump_commit>`, then push and Builds | Local git, deploy S8, deploy S4 Build 2 (A,B) |
| Anonymous `GET /_emdash/admin` returns 302 to `/_emdash/admin/login` after unfreeze | access S5 |
| `GET /_emdash/admin/login` returns 200 | access S5 |
| `wrangler d1 time-travel restore <db> --bookmark=<b>` | Never run by a script. Operator-run only (ops S3 Time Travel restore rule) |
| Post-upgrade L11 `backup-site.ts`, then `restore-drill --run-id <id>` | See emdash-fleet-backup above (A,B) |
