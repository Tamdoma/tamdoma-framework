# Brief V1: live health run + negative run + schedule-install (criteria 2, 3, 7)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run-v0 (detached; reset it to leaf HEAD `358f5bdc1` with `git reset --hard 358f5bdc1` first, then `bun install` if needed).
Reminder: Read the brief before acting, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Live-prove leaf `emdash-health-run` criteria 2, 3 and 7 against fixture site `emdash-health-v0` (project `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/proj`, workspace `website`, fleet file `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/fleet.yaml`, account `tamdoma-primary`). Keep the site alive and RESTORED at the end (V2 still needs it). No framework commits; evidence only.

## 2. Acceptance criteria

1. `bun <worktree>/.claude/skills/admin-emdash-fleet/scripts/run-health.ts --fleet /tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/fleet.yaml` run with `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env` exits and reports per-site results. Evidence: `_runner/health/emdash-health-v0.json` read back via `wrangler r2 object get` (from proj with `--remote`) lists every check (`homepage`, `sitemap`, `admin-login`, `latest-build`, `scheduled-task`, `worker-errors`, `overdue-publications`, `backup-freshness`, `usage`) with `status` and `raw_status`; `_runner/health-heartbeat.json` read back holds `kind: "health"` and the site's `alert_inbox`.
2. Negative run (criterion 3): deploy a version of the site Worker returning 500 on `/` (smallest: `wrangler deploy` of a tiny `export default {fetch: () => new Response("x", {status:500}), scheduled(){}}` — but the site's `scheduled` cron drives `schedulerHealth`; a stub worker without `scheduled` will flip `scheduled-task` to stale within ~6 min, which is FINE: more alerts are permitted as long as exactly one homepage alert fires per transition. Alternative that keeps `scheduled`: deploy the same kit worker with a fetch wrapper returning 500 on `/` — pick the cheapest reliable option, prefer the stub, and record which alerts each run produced). After breaking: next `run-health` writes exactly ONE `_alerts/<id>.json` with `source: "health"` and `worker: emdash-health-v0` covering the homepage failure (a `scheduled-task` alert arriving later after staleness is acceptable and recorded, not a failure). The run after that writes no new homepage alert. Restore the real worker (redeploy the site's `dist-emdash`/built worker with its wrangler config — check `proj` for the deploy recipe in `.claude` absent so use `wrangler deploy` with the config the launch used, e.g. `wrangler.jsonc` at proj root or `dist-emdash` artifacts; L11's restore-drill docs and `proj/package.json` scripts will show it; if unclear, `git -C proj log` and `cat proj/package.json`). After restore, next `run-health` writes one recovery alert.
3. `bun <worktree>/.claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts --fleet /tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/fleet.yaml` exits 0 (linger is already on — verified). Then `systemctl --user list-timers emdash-fleet-backup.timer emdash-fleet-health.timer` shows both with next runs; `systemctl --user start emdash-fleet-health.service` writes a fresh heartbeat; `systemctl --user show emdash-fleet-health.service -p Result -p ExecMainStatus` reads `Result=success` and `ExecMainStatus=0`. IMPORTANT: the unit's `ExecStart` points at the worktree checkout (consumerRepo = `git rev-parse` of the worktree) — that is correct for this proof; record it. The service must find credentials: L11 proved units get env from a drop-in only; check whether the child `run-health` → `health-site` in the proj cwd can resolve `TAMDOMA_*` from `proj/.env` — if the proj `.env` lacks `TAMDOMA_CF_ACCOUNT_ID`/`TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`/`TAMDOMA_EMDASH_BACKUP_BUCKET`/`EMDASH_FLEET_FILE` (check presence by name only: `bun --env-file=<proj>/.env -e 'console.log(["TAMDOMA_CF_ACCOUNT_ID","TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN","TAMDOMA_EMDASH_BACKUP_BUCKET","EMDASH_FLEET_FILE"].map(k=>k+": "+(process.env[k]===undefined?"absent":"present")).join("\n"))'`), the service needs a drop-in `emdash-fleet-health.service.d/env.conf` with `EnvironmentFile=/home/ivan/Work/infra/tamdoma/framework/.env` — create that drop-in file with a tool (it is NOT a `.env` file itself; it only references one), record it, and remove it during cleanup with units. If the proj `.env` has the names, no drop-in needed — but the service still needs `EMDASH_FLEET_FILE` only inside `run-health`'s `--fleet` arg which is already baked into ExecStart, so only the TAMDOMA_* names matter.
4. Evidence under `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-health-run/implementation/evidence/v1/`: `health-record.json`, `health-heartbeat.json`, `alerts-after-break.json` (list output), `alerts-after-rerun.json`, `alerts-after-restore.json`, `timers.txt`, `health-service-show.txt`, `commands.txt` (each command, exit code, wall seconds).

## 3. Read-first list

- `.claude/skills/admin-emdash-fleet/subroutines/phases/{health,schedule-install}.md` (in your worktree — read your own leaf's docs)
- `.claude/skills/admin-emdash-fleet/scripts/{run-health,health-site,run-schedule-install,write-health-heartbeat}.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/implementation/evidence/v5/` + report section "Criterion 6 detail" (schedule-install live proof precedent, incl. the drop-in note)
- `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/proj/package.json` and `dist-emdash/` (restore path for the worker)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

No framework changes; if a script has a defect stop and report command+exit+log tail. Env: run all leaf scripts from YOUR worktree with `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env`. The fixture's own `.env` supplies `EMDASH_TOKEN` per-child through `cwd`.

## 5. Do-not, reasons, exceptions

- Never open, print, append to or write `.env`/`.env.*` with any tool — `--env-file` runs only; presence checks by name only. The systemd drop-in you may create is a `.conf` file, permitted. Exception: none.
- Keep `emdash-health-v0` alive and restored; keep `emdash-fleet-watch` undeployed (V2 installs it). Do not delete fleet file or bucket objects. Exception: none.
- Never run `time-travel restore`, `loginctl enable-linger`, or `git fetch` outside the fixture (fixture fetch was already done by V0).
- No framework commits, no `.claude/` edits, no co-author. Exception: none.
- Mismatch with evidence over scope change. Exception: revised brief from A.

Restated: no .env handling, fixture restored at end, no watch-install, mismatch over scope.

## 6. Ordered steps (~30 min, under 60 turns)

1. `git reset --hard 358f5bdc1`, `bun install` if needed.
2. Criterion 2: run `run-health.ts`; read back `_runner/health/emdash-health-v0.json` + `_runner/health-heartbeat.json`; save both.
3. Criterion 3: deploy 500 worker → `run-health` → list `_alerts/` → run again → list again → restore worker → `run-health` → list. Save listings; record exact alert subjects.
4. Criterion 7: proj `.env` name-presence check; drop-in if needed; `run-schedule-install.ts`; `list-timers`; manual `systemctl --user start emdash-fleet-health.service`; `show` Result/ExecMainStatus; fresh `_runner/health-heartbeat.json` timestamp proves the service run.
5. Write evidence files + report. Leave timers installed and enabled (criterion 7 wants them present); leave the site restored.

## 7. Commands

- `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/admin-emdash-fleet/scripts/run-health.ts --fleet /tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/fleet.yaml`
- `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts --fleet /tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/fleet.yaml`
- `cd <proj> && bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env node_modules/.bin/wrangler r2 object get ...` for bucket read-backs (or the leaf scripts' `readBackupObject` via `bun -e`)

## 8. Done-when, evidence and report

Criteria 2, 3, 7 evidenced; site restored; timers installed; report:

Commands run: <command, exit code, wall seconds>
Evidence files: <paths>
Alerts observed: <subjects per run>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
