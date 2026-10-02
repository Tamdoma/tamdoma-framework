# Brief V2: live watch-install + alert-test + runner watch + cleanup (criteria 4, 5, 6, 8)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run-v0 (reset to leaf HEAD `260b08924` with `git reset --hard 260b08924`; `bun install` if needed).

IMPORTANT CONTEXT FROM V1 (all fixed or known):
- The fixture proj `.env` now holds TAMDOMA_* + EMDASH_FLEET_FILE + a fresh admin `EMDASH_TOKEN` (dashboard returns 200). The PATH shim (`/tmp/emdash-health-v1/shim`) is OBSOLETE — do not use it; it caused the earlier 401s by shadowing the site's token with the framework `.env` token.
- The systemd drop-ins V1 left (`~/.config/systemd/user/emdash-fleet-health.service.d/env.conf`, `emdash-fleet-backup.service.d/env.conf`) point PATH at the obsolete shim. Step 0: delete those drop-in dirs + `/tmp/emdash-health-v1/shim`, `daemon-reload`, then rerun `run-schedule-install.ts` (it rewrites units and re-proves both timers + services, which also re-proves criterion 7 under final code — record the fresh `list-timers`/`show` output). The proj `.env` now carries TAMDOMA_*, so plain units work.
- Code fixes landed after V1: GraphQL brace, `errors: null`, `r2 bucket info --remote`→`--json`, `imagesRequestsAdaptiveGroups`, sitemap host = site_url host. All 9 checks now pass live.
Reminder: Read the brief before acting, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Live-prove criteria 4, 5, 6 and 8 against fixture `emdash-health-v0` and the TAMDOMA (`tamdoma-primary`) account, AFTER V1 has left queued health alerts in the backup bucket. Then clean up the fixture and the watch Worker with read-back proofs. Prerequisite: V1 finished — check `_alerts/` has queued objects first; if V1's results are absent, STOP and report.

## 2. Acceptance criteria

1. `watch-install` (criterion 4): `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts --workspace website` with cwd = fixture proj, exits 0. Evidence: `GET /accounts/<id>/workers/scripts/emdash-fleet-watch/settings` shows `send_email` binding `ALERT` and R2 `BACKUP` binding; `GET .../schedules` shows `*/10 * * * *`; `/subdomain` shows `enabled: false` (workers_dev off); the installer's GraphQL poll records the first `workersInvocationsAdaptive` invocation for `emdash-fleet-watch` (up to 60 min wait is expected and recorded).
2. After the first watch cron(s): every queued `_alerts/<id>.json` (from V1's negative run, plus any L11/V0 leftovers) appears under `_alerts/sent/<id>.json` with `ok: true` and a `message_id`, and is gone from `_alerts/` root (list read-back with delimiter). Save before/after listings.
3. Runner watch (criterion 5): overwrite `_runner/health-heartbeat.json` with `finished_at` 3 hours old (edit the object via `bun -e` + `wrangler r2 object put/get` from proj — write to a temp file then put; the heartbeat `sites[].alert_inbox` must still hold the real inbox). After the next watch cron: `_alerts/sent/` holds one `source: "runner"` alert per inbox in that heartbeat; after a second cron, no additional runner alert appears. Record timestamps.
4. `alert-test` (criterion 6): `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/admin-emdash-fleet/scripts/run-alert-test.ts --workspace website` with cwd = proj exits 0 after its sent record shows `ok: true` + `message_id`. Also prove the `FLEET_WATCH_MISSING` path cheaply BEFORE install by running alert-test once before `watch-install` and capturing the halt message naming `admin-emdash-fleet watch-install` (run it first — it halts immediately when the worker is absent; if the worker is already deployed skip this and note it).
5. Cleanup (criterion 8), last step: delete the watch Worker (`wrangler delete` or REST `DELETE /workers/scripts/emdash-fleet-watch`), the fixture site's Cloudflare resources (Worker `emdash-health-v0`, D1 `emdash-health-v0-emdash`, KV `emdash-health-v0-emdash-session`, R2 `emdash-health-v0-emdash-media`, the Builds trigger/repo connection if removable, and the GitHub repo `Tamdoma/emdash-health-v0` via `gh repo delete` if available — otherwise leave the repo and note it), and the bucket objects `_runner/health/emdash-health-v0.json`, `_runner/backup/emdash-health-v0.json`, and the health-heartbeat entry — CAREFUL: `_runner/health-heartbeat.json` is per-account shared; rewriting it to exclude the site is acceptable only if simple, else leave it and note it (it's overwritten hourly anyway). Prove each deletion by list/GET read-back absent. Do NOT delete `sites/` backup objects (locked: never mirror deletions) and do NOT delete the backup bucket. Delete `~/.config/systemd/user/emdash-fleet-health.{service,timer}` + `emdash-fleet-backup.*` (and the drop-in if V1 made one), `systemctl --user daemon-reload`, and prove `list-timers`/`list-unit-files` show none. Keep the framework repo and worktrees untouched.
6. Evidence under `implementation/evidence/v2/`: settings/schedules/subdomain read-backs, GraphQL first-invocation record, `_alerts` listings before/after, runner-alert listing + second-cron listing, alert-test output, deletion read-backs, `commands.txt` (command, exit code, wall seconds).

## 3. Read-first list

- `.claude/skills/admin-emdash-fleet/subroutines/phases/{watch-install,alert-test}.md` (your leaf's docs)
- `.claude/skills/admin-emdash-fleet/scripts/{run-watch-install,run-alert-test}.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/implementation/evidence/v4/` and `report.md` cleanup section (deletion read-back precedent; note L11's fixture `emdash-fleet-v0` was NEVER cleaned — you may also clean it if trivially safe, but that is optional; do not spend more than a few turns on it)
- `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/proj` (wrangler + config)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

No framework changes; defect → stop and report command+exit+log tail. All leaf scripts run from your worktree with `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env`; REST reads via the leaf's `requestCf` through `bun --env-file=... -e` or curl with `Authorization: Bearer $TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` where the token comes from the env (never printed).

## 5. Do-not, reasons, exceptions

- Never open/print/append/write `.env` or `.env.*`. Never print token values. Presence by name only. Exception: none.
- Do not delete `sites/` backup objects, the backup bucket, or the framework checkout. Do not delete `emdash-fleet-v0` leftovers unless trivially safe and proven. Exception: own failed-attempt resources.
- Email delivery is real: alerts go to `ops@mdconsultingny.com` — expected, do not suppress.
- No `time-travel restore`, no `loginctl` changes, no framework commits, no co-author. Exception: none.
- Mismatch with evidence over scope change. Exception: revised brief from A.

Restated: no .env handling, deletes limited to owned fixture + watch + timers with read-back, real emails expected, mismatch over scope.

## 6. Ordered steps (~90 min incl. cron waits, under 80 turns)

1. Verify V1 output: `_alerts/` has queued alerts; timers installed. Run `run-alert-test.ts` once now to capture `FLEET_WATCH_MISSING` (criterion 6's halt path) — skip if worker already deployed.
2. `run-watch-install.ts`; save settings/schedules/subdomain read-backs + invocation poll record.
3. Wait for watch cron(s) (poll `_alerts/sent/` every ~2 min; up to ~20 min after first invocation); save listings.
4. Age the health heartbeat to 3h; wait one cron; save `sent/` listing (one `source:"runner"` per inbox); wait a second cron; save listing (none added).
5. `run-alert-test.ts` → exit 0 evidence.
6. Cleanup with read-back proofs (watch worker, fixture CF resources, `_runner/` objects, timers/units/drop-in, GitHub repo if `gh` can).
7. Evidence + report.

## 7. Commands

- `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts --workspace website` (cwd: proj)
- `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/admin-emdash-fleet/scripts/run-alert-test.ts --workspace website` (cwd: proj)
- wrangler/curl/`bun -e` for bucket lists, REST read-backs, heartbeat overwrite, deletes

## 8. Done-when, evidence and report

Criteria 4, 5, 6, 8 evidenced; cleanup proven; report:

Commands run: <command, exit code, wall seconds>
Evidence files: <paths>
Deletes performed and read-back results: <list>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
