# Brief: emdash-health-run

## What
`admin-emdash-fleet` (created by L11 `emdash-fleet-backup`) gains three routes.

`health` runs hourly over the fleet file. For each site it checks:
- homepage and liveness routes
- sitemap
- the admin login redirect
- the latest Builds result
- scheduled-task recency, from EmDash's scheduler heartbeat in `GET /_emdash/api/dashboard` (`schedulerHealth`)
- Worker errors, from GraphQL `workersInvocationsAdaptive`
- overdue scheduled publications, from the dashboard's per-collection `overdueScheduled` count
- backup freshness, from L11's run record
- D1, R2 and Images usage

It writes a per-site health record and an account heartbeat. When a check changes state (pass to fail, or fail to pass), it writes one alert to `_alerts/` addressed to the project's `alert_inbox`.

`watch-install` deploys one watch Worker per account, `emdash-fleet-watch`, with a 10-minute cron. The Worker delivers queued `_alerts/` objects (from health and from L11's backup) through a `send_email` binding on the agency sender domain, with `from` carrying both `name` and `email`, and records the returned messageId. It sends a runner alert to every inbox in the last heartbeat when the health heartbeat is older than 2 hours or the backup heartbeat is older than 26 hours. So a dead agency machine still produces an email.

`alert-test` queues a test alert and waits for the watch Worker's sent record.

The installer adds an hourly `emdash-fleet-health` systemd user timer next to L11's backup timer. The health run does not read Cloudflare account notification policies. That read returns 403 with the deploy token (operations Probes, S5), and account notifications stay an operator dashboard setting.

This leaf accepts these promises:
- It delivers every alert object that L11 writes, using L11's `data/alert.schema.json` with no second alert shape.
- L8 `emdash-launch` runs `alert-test` for the project before client handoff, and the operator confirms receipt in the inbox at that checkpoint.

## Why
EmDash 1.0.1 sends no alert emails, and a failed scheduled task is only logged. A broken Build, a stuck publication, a stale backup or a full D1 would stay silent. A local runner cannot report its own death, so the watch runs on Cloudflare and reads the runner's heartbeat.

## Done-criteria
1. `bun run test:emdash-fleet` passes with new cases:
   - Each health check maps a recorded pass response and a recorded fail response to the right result.
   - A state change pass to fail writes one alert, a repeat fail writes none, and fail to pass writes one recovery alert.
   - D1 at 80% of 10 GB fails, and 79% passes.
   - A backup run record 27 hours old fails.
   - An overdue scheduled item (`scheduledAt` 10 minutes past, still `scheduled`) fails. One due in 10 minutes passes, and one 2 minutes past passes inside the 5-minute grace.
   - A recorded dashboard with `schedulerHealth.status` `stale` or `unknown` fails the scheduled-task check, and `healthy` passes.
   - The watch Worker's send builder puts both `name` and `email` in `from`, and a send with no messageId is recorded as `ok: false`.
   - The watch Worker's pure `planWatch(now, heartbeats, queued, state)` returns a runner alert for a stale heartbeat only once per stale period, and returns a send for each queued alert.
2. Live `health` on a fleet file with one throwaway EmDash site deployed by L4 and backed up by L11. The health record lists every check with its result and raw status code. The heartbeat is read back from the bucket.
3. Negative live run: the throwaway site's Worker is replaced by a version that returns 500 on `/`, deployed with the project runner. The next `health` writes one homepage alert to the project's `alert_inbox`. The run after that writes none. Restoring the Worker writes one recovery alert.
4. Live `watch-install` on the `TAMDOMA` account. The watch Worker's config is read back with `GET /workers/scripts/emdash-fleet-watch/settings` and `/schedules`: the `BACKUP` R2 binding, `send_email`, the `*/10 * * * *` cron, and no `workers_dev`. After the next cron, the alerts from criterion 3 appear under `_alerts/sent/` with `ok: true` and a messageId, and are gone from `_alerts/`. The first run after a deploy can lag (operations Probes, S6), so the installer waits up to 60 minutes for the first scheduled invocation in GraphQL `workersInvocationsAdaptive` and records the wait.
5. Live runner watch: the health heartbeat object is overwritten with a `finished_at` 3 hours old. After the next watch cron, `_alerts/sent/` holds one `source: "runner"` alert per inbox in that heartbeat. A second cron adds none.
6. Live `alert-test --workspace <ws>` exits 0 after the sent record for its alert shows `ok: true` and a messageId.
7. Live `schedule-install` adds the health timer, after the operator's linger prerequisite is recorded. `systemctl --user list-timers` shows both `emdash-fleet-backup.timer` and `emdash-fleet-health.timer`, and one manual start of the health service writes a fresh heartbeat.
8. Cleanup deletes the throwaway site's resources and the watch Worker, proven by list read-back. The heartbeat and `_runner/` objects of the throwaway site are deleted and read back absent.
9. `bun run hooks:typecheck` passes.

## Human-only prerequisites
- `loginctl enable-linger <user>` on the agency machine, so the health timer keeps running after logout. Owner: operator. It is recorded complete before this leaf opens (operations Probes, S5). No script runs it.

## Credentials
- `<LABEL>_CF_ACCOUNT_ID`: the Cloudflare account ID, from the dashboard account home.
- `<LABEL>_CF_WORKERS_BUILDS_API_TOKEN`: the deploy token. This leaf uses Workers Scripts, R2, D1, the Builds reads and GraphQL analytics, all of which returned 200 with the probe token (deploy-runtime Probes, S5). No extra permission is needed. Notifications Read is optional and unused.
- `<LABEL>_EMAIL_SENDER_DOMAIN`: the agency sender domain. The watch Worker sends from `alerts@<domain>`. The operator onboards it in Cloudflare Email Sending, a human-only prerequisite already listed for L4.
- `<LABEL>_EMDASH_BACKUP_BUCKET`: the backup bucket created by L11.
- `<LABEL>_EMDASH_ADMIN_EMAIL`: the agency admin inbox, used only to check that account notifications reach the agency.
- `EMDASH_TOKEN`: per site, in the client repo `.env`. It is the `admin`-scoped EmDash API token that L8 creates at launch (editor-access Probes, S6: the dashboard and manifest routes need `admin`). The health run uses it for the dashboard and the scheduled-content lists.
- The alert inbox is `worker.emdash.alert_inbox` in the deploy config. It is not a secret.
