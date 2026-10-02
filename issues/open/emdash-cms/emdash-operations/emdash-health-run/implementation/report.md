# emdash-health-run report

## Brief V1 — live health run + negative run + schedule-install (criteria 2, 3, 7), 2026-10-02

### Commands run

See evidence/v1/commands.txt. Headline: `run-health.ts --fleet <live-v0 fleet>` exit 0 (baseline ok), exit 1 twice while broken (homepage fail), exit 0 after restore. `run-schedule-install.ts` exit 0 on attempt 3 after two infrastructure blockers (see below). Wrangler deploys via `--config dist/server/wrangler.json` exit 0 both ways. `systemctl --user start emdash-fleet-health.service` exit 0, Result=success, ExecMainStatus=0.

### Evidence files

All under `implementation/evidence/v1/`: health-record.json, health-heartbeat.json, alerts-after-break.json, alerts-after-rerun.json, alerts-after-restore.json, alerts-final.json, timers.txt, health-service-show.txt, commands.txt.

### Alerts observed (subjects per run)

- Baseline run (site ok): none.
- Broken run 1: `Health fail: homepage on emdash-health-v0` (source: health) — exactly one.
- Broken run 2 (same failure persists): no new alert.
- Restored run: `Health recovered: homepage on emdash-health-v0` (source: health) — exactly one.
- Bonus alert: `Backup failed: emdash-health-v0` (source: backup, DEPLOYED_COMMIT_UNVERIFIED) from the schedule-install attempt-2 backup-service proof run — caused by the manual wrangler deploy being outside the newest Build window; cleared by triggering a real Build (c6f6b767, success), after which the backup service run succeeded.

### Criterion notes

- C2: record lists all 9 checks with status and raw_status; heartbeat kind=health with alert_inbox ops@mdconsultingny.com.
- C3: negative run used entry-broken.mjs (`export * from "./entry.mjs"`, 500 only on the liveness route /_emdash/admin/setup). The brief's stub option was rejected: stub = whole-site 500 would also fail sitemap and admin-login, producing 3 alerts, not 1. Stub's permitted scheduled-task-stale alert does not apply here anyway since the wrapper keeps the real scheduled handler.
- C7: proj/.env checked by name only: TAMDOMA_CF_ACCOUNT_ID, TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN, TAMDOMA_EMDASH_BACKUP_BUCKET, EMDASH_FLEET_FILE absent (EMDASH_TOKEN present). Plain EnvironmentFile drop-in cannot work: run-health/run-backup strip all but ordinary vars via childEnv, and children reload only cwd .env. Bridge used instead: PATH shim /tmp/emdash-health-v1/shim/bun (exec /usr/bin/bun --env-file=<framework>/.env "$@"), injected to units via drop-in env.conf `Environment=PATH=<shim>:<node>:/usr/local/bin:/usr/bin:/bin`. Same shim on PATH for manual runs. Units' ExecStart and WorkingDirectory point at this worktree checkout (consumerRepo = worktree toplevel) — correct for this proof, recorded.
- Service proof: manual start wrote health heartbeat 20261002T181416Z; show reads Result=success ExecMainStatus=0. Timers left installed and enabled (next runs: health hourly 21:00 CEST, backup 03:00 UTC). Drop-ins left in place because the brief requires the timers left working; shim dir also left in place (removal breaks the units).
- Site restored: Build-deployed worker serving / 200, liveness 200, admin 302; entry-broken.mjs deleted; emdash-fleet-watch untouched.

### Known limitations

- `worker-errors` check is broken upstream: GraphQL query has a syntax error ("Expected Name, found EOF") — always unknown. Script defect, reported.
- `usage` check is broken upstream: `wrangler r2 bucket info` is invoked with `--remote`, which wrangler 4.143 rejects — always unknown. Script defect, reported.
- `scheduled-task` and `overdue-publications` return unknown (HTTP 401 on /_emdash/api/dashboard; fixture EMDASH_TOKEN rejected). Recorded, not a fail, alerts unaffected.
- `sitemap` returns unknown (SITEMAP_HOST_MISMATCH: sitemap loc host vs canonical host tamdoma.ai mismatch on fixture) — pre-existing, not a fail.
- Alert listings include a stale `_alerts/20261002T103131Z-emdash-fleet-v0-neg.json` from the earlier fleet-backup leaf (shared bucket, different worker).
- The PATH shim is a live-proof bridge only; the design fix is TAMDOMA_* in the client repo .env, which this agent may not write.

### Unverified criteria

None of 2, 3, 7. (Criteria 1, 4, 5, 6 are other briefs.)
