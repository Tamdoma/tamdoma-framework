---
name: health
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Run the hourly health checks on every site in the fleet file and write one health heartbeat per account.
inputs:
  required:
    - key: fleet_path
      type: string
      description: Absolute path of the fleet file listing `{repo_root, workspace}` sites.
outputs:
  - key: health_exit_code
    type: number
---

# Health

The hourly timer runs this route. Run it by hand the same way.

Run:

```bash
bun .claude/skills/admin-emdash-fleet/scripts/run-health.ts --fleet <abs path>
```

`run-health.ts` reads the fleet file and runs `health-site.ts --workspace <ws>` once per site with `cwd` set to the site's `repo_root`. Each child gets only ordinary execution variables (`childEnv`), so it loads its own credentials from the client repo's `.env` — except `EMDASH_TOKEN`, which is per site and is read from the site app root's `.env` (`repo_root` joined with `worker.repo_subdirectory`), where launch writes it, never from the process environment. A failed site never stops the others. A `repo_root` that no longer exists fails that site with a stderr line naming the workspace and path. After the loop it runs `write-health-heartbeat.ts` once per account, from the first site of that account, writing `_runner/health-heartbeat.json` (`kind: "health"`), and exits non-zero when any site or heartbeat failed.

Checks `health-site.ts` runs for one site, each yielding a `CheckResult {id, status, observed, raw_status}`:

1. `homepage`: `checkLiveness` on `worker.emdash.site_url` with the configured `liveness_routes`, 120 s timeout and 1 attempt. A `DeployHalt` carrying an HTTP status is `fail` with `raw_status` the code; a transport failure is `unknown`.
2. `sitemap`: `verifyDeployedSitemap` against the hostname of `worker.emdash.site_url` (`workers.dev` before go-live, the real domain after). Same fail/unknown rule.
3. `admin-login`: anonymous `GET <site_url>/_emdash/admin` with `redirect: manual`. Passes only on a redirect (301/302/303/307/308) whose `Location` pathname is `/_emdash/admin/login` (emdash appends `?redirect=`). Anything else is `fail` with `raw_status` the HTTP status.
4. `latest-build`: newest `listBuilds` entry by its `stopped_on`/`running_on` window must have `build_outcome === "success"`.
5. `scheduled-task`: `GET /_emdash/api/dashboard` with `Authorization: Bearer $EMDASH_TOKEN`. Passes only on `schedulerHealth.status === "healthy"`; `stale` and `unknown` fail. A non-200 response or a `success: false` envelope is `unknown` — that is a transport/observation failure, not a site failure.
6. `worker-errors`: GraphQL `workersInvocationsAdaptive` for the worker over the last hour, grouped by status. Any group whose status is outside `success` and `clientDisconnected` with `sum.requests > 0` fails, because `clientDisconnected` is a visitor closing the tab, not an error; the pass observation reports success and clientDisconnected request counts separately. The GraphQL call posts to `client/v4/graphql` directly — it has no `success` envelope.
7. `overdue-publications`: for every dashboard collection with `overdueScheduled > 0`, walk `GET /_emdash/api/content/{slug}?status=scheduled` and `status=published` pages (`limit=50`, `nextCursor`) and collect every `scheduledAt` (camelCase; a `scheduled_at` key is tolerated). Any `scheduledAt` more than `OVERDUE_GRACE_MINUTES` (5) past fails.
8. `backup-freshness`: `_runner/backup/<worker>.json` via `readRunRecord`. Missing record, `status !== "ok"`, or `finished_at` older than `BACKUP_MAX_AGE_MINUTES` (1560) fails.
9. `usage`: D1 `GET /d1/database/{id}` `file_size` fails at >= 80% of `D1_LIMIT_BYTES` (10 GiB), boundary included. `wrangler r2 bucket info <media_bucket>` and the GraphQL `imagesRequestsAdaptiveGroups` count are recorded in `observed`.

A check that cannot observe its target (transport error, credential failure, broken envelope) reports `unknown` with `raw_status` naming the error — never `fail` and never `pass`. Only `fail` marks the site's `SiteResult.status` as `failed`.

After the checks, `health-site.ts` reads the previous `_runner/health/<worker>.json` (absent means `null`), writes one `_alerts/<run_id>-<worker>-<check>-<fail|recovered>.json` per `transitions` result (`source: "health"`, inbox from `worker.emdash.alert_inbox`), then writes the new `HealthRecord` to `_runner/health/<worker>.json`. The last stdout line is always the `SiteResult` JSON `{worker, status, alert_inbox, account_label, run_id}`.

Halt codes: a site that is no longer an emdash runtime refuses through `RUNTIME_NOT_EMDASH` before any check runs. Missing `worker.emdash.resources` fields (`worker_tag`, `d1_database_id`) are `INVALID_CONFIG`; `site_url`, `media_bucket_name` and `alert_inbox` are schema-required. Wrangler failures surface as `DeployHalt` codes from the site checks. A child that dies before its result line counts as failed and is missing from the heartbeats.
