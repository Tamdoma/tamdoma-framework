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
| `wrangler kv namespace create <title>` (drill SESSION) | deploy S2 EmDash deploy, second try, ops S4 |
| `git worktree add <tmp> <commit>` and `bun install --frozen-lockfile` | Local |
| `astro build` and `wrangler deploy --config <drill config>` with no cron and no `send_email` | ops S4 |
| `GET /workers/scripts/{name}/settings` and `/schedules` on the drill Worker | ops S4 |
| Anonymous `GET /` on the drill Worker pointed at a restored D1 | ops S4 |
| Anonymous `GET /_emdash/api/media/file/<storage_key>` on the drill Worker | ops S4 |
| Cleanup: `wrangler delete --name <drill>`, `wrangler d1 delete <db>`, `wrangler kv namespace delete`, `wrangler r2 bucket delete` | PENDING A: proven by the probe cleanup (task #6) |
| Cleanup: `wrangler r2 object delete` per key | ops S2 bucket lock |
| Cleanup read-back: `GET /workers/scripts`, `GET /d1/database`, `GET /r2/buckets` | deploy P0 (200) |
| Cleanup read-back: `GET /storage/kv/namespaces` | deploy S5 |
| `loginctl show-user $USER -p Linger` (refuse unless `yes`) | ops S5, re-read 2026-09-29 23:48 UTC (`Linger=no`) |
| `systemctl --user daemon-reload`, `enable --now <timer>`, `list-timers <timer>`, `start <service>`, `show <service> -p Result -p ExecMainStatus` | ops S7 (throwaway unit installed, started and removed) |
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
| Watch Worker R2 binding `list`, `get`, `put`, `delete` and `head` on `_alerts/` and `_runner/` | ops S6 |
| Watch Worker cron firing | ops S6 (first run after a deploy can lag) |
| `GET /workers/scripts/emdash-fleet-watch/settings` and `/schedules` (read-back) | deploy S5, ops S4 |
| Negative test: deploy of a Worker version returning 500, then redeploy | deploy S2 (placeholder `wrangler deploy` then EmDash deploy) |
| `systemctl --user` timer install for `emdash-fleet-health` | ops S7 |
| Cleanup: delete the watch Worker (`wrangler delete --name emdash-fleet-watch`) with `GET /workers/scripts` read-back | PENDING A: proven by the probe cleanup of `emdash-probe-watch` (task #6) |
| Cleanup: `wrangler r2 object delete` on `_runner/` and `_alerts/` keys with `r2 object get` read-back | ops S2 bucket lock, ops S6 |

## emdash-upgrade-route

| Operation | Proof |
|---|---|
| L5 `open-paths`: `POST /access/service_tokens`, `POST /access/apps` with public path destinations `<host>/_emdash/admin` and `<host>/_emdash/api` (allow plus `non_identity`), and `<host>/_emdash/api/media/file` (`bypass` everyone) | access S5 |
| L5 `close`: `DELETE /access/apps/{id}`, `DELETE /access/service_tokens/{id}`, list read-back | access S5, access S3 gate removal |
| Anonymous `/_emdash/admin` and `/_emdash/api/*` get 302 to `*.cloudflareaccess.com` on the path-scoped apps, media file 200 | access S5 |
| Service-token `GET /_emdash/admin` gets 302 to `/_emdash/admin/login` | access S5 |
| Playwright headless load of `/` with image `naturalWidth` checks during the freeze | Playwright headless runs: access S6, landing-hub S7. Anonymous `/` and media 200 under the freeze: access S5 |
| `GET /_emdash/api/manifest` and `GET /_emdash/api/content/{collection}?status=...` with service-token headers and a bearer token | verification S5 and S6 (gated with the service token, then bearer only) |
| `POST /_emdash/api/content/{collection}` draft, then `POST .../{id}/schedule` `{scheduledAt}` (negative test entry) | verification S6 |
| `DELETE /_emdash/api/content/{collection}/{id}` and `.../permanent` (negative entry cleanup) | verification S6 |
| `wrangler d1 time-travel info <db>` | ops S3 D1 backup with data |
| `wrangler d1 export <db> --remote --output <file>` with output discarded | ops S3 D1 backup with data, ops S4 |
| `wrangler r2 object put` and `get` into `sites/<worker>/upgrade-<ts>/` | ops S2 bucket lock |
| `GET /workers/scripts/{name}/deployments` | deploy S2 EmDash deploy, first try, deploy S5 |
| `bun install` after editing exact versions, then git commit, push and remote head check | Local plus existing `commitExactFiles`, `pushProductionBranch`, `verifyRemoteProductionCommit` |
| Builds deploy of the pushed commit and wait (`GET /builds/workers/{tag}/builds`, `GET /builds/builds/{uuid}`) | deploy S4 Build 2 (push-triggered), deploy S5 (polling to `success`) |
| `PATCH /builds/triggers/{uuid}/environment_variables` `{BUN_VERSION}` when the lockfile's Bun changes | deploy S5 |
| `emdash migrate --status --json --from-config --d1 <db_id>` with `CLOUDFLARE_ACCOUNT_ID` in env | ops S5 |
| `emdash migrate --check --json --from-config --d1 <db_id>` with `CLOUDFLARE_ACCOUNT_ID` in env | ops S5 |
| `GET /` first request with a 120 s budget | deploy "First request after deploy" |
| `git revert --no-edit <commit>`, then push and Builds | Local git plus deploy S4 Build 2 |
| Anonymous `GET /_emdash/admin` returns 302 to `/_emdash/admin/login` after unfreeze | access S5 |
| `GET /_emdash/admin/login` returns 200 | access S5 |
| `wrangler d1 time-travel restore <db> --bookmark=<b>` | Never run by a script. Operator-run only (ops S3 Time Travel restore rule) |
| L11 `restore-drill` | See emdash-fleet-backup above |
