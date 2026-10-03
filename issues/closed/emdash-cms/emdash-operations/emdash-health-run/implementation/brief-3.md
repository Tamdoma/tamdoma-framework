# Brief 3: fleet-watch worker — pure planner + scheduled executor

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run-u3
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Implement plan U3 (decisions D1-shared, D8): `kit/fleet-watch/plan-watch.ts` (pure `planWatch`) and `kit/fleet-watch/worker.ts` (the deployed `emdash-fleet-watch` Worker: `scheduled` handler + `fetch` 404), plus `test/plan-watch.test.ts`. Consumes U1's `contracts.ts` types (`Alert`, `FleetHeartbeat`, `WatchState`) and `health-rules.ts` constants — verify they exist in the worktree first; if absent, STOP and report.

## 2. Acceptance criteria

1. `planWatch(now: Date, heartbeats: FleetHeartbeat[], queued: Alert[], state: WatchState): WatchPlan` is pure (no I/O, no env reads) and returns `WatchPlan = { sends: Alert[]; runnerAlerts: Array<{inbox, kind} & pick(subject, body builder inputs)> }` — concretely: `sends` contains every queued alert (including one with a prior failed attempt); `runnerAlerts` contains one entry per `alert_inbox` in the newest heartbeat of each stale kind: health heartbeat `finished_at` older than `HEALTH_MAX_AGE_MINUTES` (120), backup heartbeat older than `BACKUP_MAX_AGE_MINUTES` (1560). A kind is stale only when its newest heartbeat breaches the limit. A runner alert is returned only when `state.runner_alerts` has no entry for `(inbox, kind)` whose `sent_for_heartbeat_finished_at` >= the stale heartbeat's `finished_at` — i.e. once per stale period, and re-arms only after a fresher heartbeat itself goes stale.
2. `worker.ts` exports a default object with `fetch()` returning `404` and `scheduled(controller, env, ctx)` that:
   a. Lists `env.BACKUP.list({prefix: "_alerts/", delimiter: "/"})` — the delimiter keeps `_alerts/sent/` and `_alerts/failed/` objects out of the queued list (assert this in a test on the real list semantics via the fake).
   b. GETs each queued `_alerts/<id>.json`, parses `Alert` (`worker`/`alert_inbox`/`subject`/`body`).
   c. For every `planWatch` send: `env.ALERT.send({from: {name: env.FROM_NAME, email: env.FROM_EMAIL}, to: alert.alert_inbox, subject, text: alert.body})` — `from` must carry BOTH `name` and `email` (a `from` without `name` throws `Incorrect type for the 'name' field on 'EmailAddress'`).
   d. On success returning a `messageId` (accept `.messageId` or `.message_id` — read whichever the runtime returns; handle both): PUT `_alerts/sent/<id>.json` = `{ok: true, message_id, sent_at}`, then DELETE `_alerts/<id>.json`, then HEAD/prove deletion by a `get` returning null; on throw or missing messageId: PUT `_alerts/failed/<id>.json` = `{ok: false, error, attempts (incremented from any existing failed record), last_attempt_at}` and leave the alert queued.
   e. For runner alerts: build the Alert object (`source: "runner"`, subject naming stale kind + account), send the same way to each inbox, then write `_runner/watch-state.json` updating `runner_alerts` per D8.
   f. Reads `_runner/backup-heartbeat.json` and `_runner/health-heartbeat.json` for `heartbeats`, and `_runner/watch-state.json` for `state` (absent → empty).
3. `test/plan-watch.test.ts` proves: runner alert once per stale period (two consecutive `planWatch` calls with unchanged heartbeat + updated state → second returns none); a fresh heartbeat clears staleness; both kinds stale → runner alert per inbox per kind; one send per queued alert including one with a prior failed record; no send for alerts under `_alerts/sent/`/`failed/` (they never appear in `queued`); `from` contains name+email (test the send-builder the worker uses — extract `buildSend(alert, env)` or assert on the fake ALERT.send call args); failed send writes `_alerts/failed/<id>.json` and keeps `_alerts/<id>.json`; retry success ends with one `_alerts/sent/<id>.json` holding `ok: true` + messageId and queue empty. The worker file itself is exercised through a fake `env` (fake `R2Bucket` object with in-memory map, fake `ALERT.send` resolving `{messageId}` or throwing) — no wrangler, no network.
4. Both files typecheck under `tsc --noEmit --strict` with `--types bun` — no `@cloudflare/workers-types` dependency exists; define minimal local interfaces for `R2Bucket`/`SendEmail`/`ScheduledController` used (or import types from `emdash` internals if it ships them — check `node_modules/emdash` first; smallest correct option wins).

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/admin-emdash-fleet/scripts/libraries/contracts.ts` (`Alert`, `FleetHeartbeat`, `WatchState`)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/health-rules.ts` (stale limits)
- `.claude/skills/admin-emdash-fleet/data/alert.schema.json` (Alert shape)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (wrangler config shape the installer renders — read-only reference)
- Leaf `plan.md` D8 and design's `kit/fleet-watch` bullets
- `node_modules/emdash/` — check whether it ships Worker env/binding types you can reuse

## 4. Change list and interfaces

Owned paths:
- `.claude/skills/admin-emdash-fleet/kit/fleet-watch/plan-watch.ts` (new)
- `.claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts` (new)
- `.claude/skills/admin-emdash-fleet/test/plan-watch.test.ts` (new; may also contain the worker executor tests — if you split, name `test/fleet-watch.test.ts`)

Interfaces (already committed by U1): `Alert`, `FleetHeartbeat {run_id, kind: "backup"|"health", started_at, finished_at, sites: [{worker, status, alert_inbox}]}`, `WatchState {runner_alerts: [{inbox, kind, sent_for_heartbeat_finished_at}]}`. If U1's actual shape differs, adapt — report the diff in your report.

Owned by others, do not touch: everything outside your list (no wrangler render, no installer — U4 owns deployment).

## 5. Do-not, reasons, exceptions

- No `workers_dev` HTTP surface: `fetch` returns 404 always, no routes. Reason: locked design (server-side authorization on every non-public path). Exception: none.
- A runner alert counts as sent for its stale period ONLY after its send actually succeeded (record state after sends). Reason: design step 4. Exception: none.
- No `send` without `from.name`; no alert deletion without read-back proof. Reason: operations Probes S6 + write-then-verify rule. Exception: none.
- No new npm deps. Define minimal env types locally if `@cloudflare/workers-types` isn't already a dep. Exception: none.
- Mismatch with evidence over scope change. Exception: revised brief from A.

Restated: 404 fetch, send-then-mark semantics, name+email always, no new deps, mismatch over scope.

## 6. Ordered steps (~4 files, under 35 turns)

1. Verify U1 landed; read contracts.ts + health-rules.ts actual exports.
2. Write `plan-watch.ts` pure planner + `test/plan-watch.test.ts` (planner cases first-red, then green).
3. Write `worker.ts` executor; write the fake-env worker tests (queued listing honors delimiter, send from name+email, sent/failed lifecycle, watch-state update).
4. `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun` on your new files (U5 will add them to `package.json`; verify locally now).
5. Run tests, fix, commit.

## 7. Commands

- `bun test .claude/skills/admin-emdash-fleet/test/plan-watch.test.ts` (plus any second test file you added)
- `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/admin-emdash-fleet/kit/fleet-watch/plan-watch.ts .claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts .claude/skills/admin-emdash-fleet/test/plan-watch.test.ts`
- `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

All criteria pass; commit on detached HEAD; return commit ID +

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
