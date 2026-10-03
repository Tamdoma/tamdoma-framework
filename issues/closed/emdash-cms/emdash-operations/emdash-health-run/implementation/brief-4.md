# Brief 4: watch-install, alert-test, health timer units, skill routes, extension splice

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run-u4
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Implement plan U4 (decisions D7, D9, D10, D11) for leaf `emdash-health-run`: `scripts/run-watch-install.ts`, `scripts/run-alert-test.ts`, the generalized `run-schedule-install.ts` (health timer pair added), `SKILL.md` route additions for `health`/`watch-install`/`alert-test`, phase docs `watch-install.md` + `alert-test.md` (+ `schedule-install.md` update), `.claude/extensions/emdash-cms/extension.yaml` splice, and `.claude/hooks/tests/extension-selection-flow.test.ts` `D1_ORDER` update.

## 2. Acceptance criteria

1. `run-watch-install.ts --workspace <ws>` (cwd = a client repo of the account): resolves `siteContext({repo_root: cwd, workspace})` → account + `resolveEmdashAccount` sender domain; renders `wrangler.jsonc` in a mkdtemp dir: `{name: "emdash-fleet-watch", main: <absolute path to kit/fleet-watch/worker.ts>, r2_buckets: [{binding: "BACKUP", bucket_name}], send_email: [{name: "ALERT"}], vars: {FROM_EMAIL: "alerts@<sender domain>", FROM_NAME: "<account.label> alerts"}, triggers: {crons: ["*/10 * * * *"]}, workers_dev: false, compatibility_date: a current date, compatibility_flags: ["nodejs_compat"]}`; deploys with the project-local wrangler (`runner.text(["deploy", "--config", cfgPath], ...)` via `createWranglerRunner(account, false, repoRoot)`); then reads back `GET /accounts/{id}/workers/scripts/emdash-fleet-watch/settings` (assert `send_email` binding ALERT + BACKUP r2 binding present, `workers_dev` not enabled) and `GET /accounts/{id}/workers/scripts/emdash-fleet-watch/schedules` (assert `*/10 * * * *` cron) through `requestCf`; then polls GraphQL `workersInvocationsAdaptive` for `emdash-fleet-watch` every 60 s up to 60 min until a first invocation appears, recording the observed wait (poll helper may import the shared `postGraphql` from `scripts/libraries/health-graphql.ts` written by U2 — verify it exists first; if absent your wave started early, STOP and report).
2. `run-alert-test.ts --workspace <ws>`: `GET /accounts/{id}/workers/scripts` must list `emdash-fleet-watch`, else halt `FLEET_WATCH_MISSING` whose message names the one-time command `admin-emdash-fleet watch-install`. Then writeAlert `source: "health"`, subject `"Alert test"`, body naming the worker/workspace, `alert_inbox` from `worker.emdash.alert_inbox`; then poll `readBackupObject(runner, bucket, "_alerts/sent/<id>.json")` up to 60 min until `ok: true` + `message_id`; exit 0 only then.
3. `run-schedule-install.ts`: generalize the `SERVICE`/`TIMER` constants into per-unit pairs. `FLEET_UNITS` becomes `ReadonlyArray<{timer: string; service: string; renderService, renderTimer}>` covering `emdash-fleet-backup` (existing daily 03:00 UTC) AND `emdash-fleet-health` (new pair, `OnCalendar=hourly UTC`, `Persistent=true`, `ExecStart=<bun> <consumerRepo>/.claude/skills/admin-emdash-fleet/scripts/run-health.ts --fleet <fleetPath>`). `installSchedule` writes all unit files, daemon-reloads, enables each timer, reads `list-timers <timer>` per timer requiring a next run, starts each service once and requires `Result=success`/`ExecMainStatus=0` per service. `checkLinger`/`FLEET_LINGER_OFF` unchanged. Update `test/schedule-install.test.ts`: rendered health timer holds `OnCalendar=hourly UTC` and `Persistent=true`; installer calls cover both pairs. Update `subroutines/phases/schedule-install.md` to name both timers.
4. `SKILL.md`: add `health`, `watch-install`, `alert-test` routes to frontmatter `routes` map and the Commands/Routes table (commands: `bun .claude/skills/admin-emdash-fleet/scripts/run-health.ts --fleet <abs path>`; `bun .../run-watch-install.ts --workspace <workspace>` (run with client repo cwd); `bun .../run-alert-test.ts --workspace <workspace>`), plus the subroutine table rows; update the `description` frontmatter + Purpose line to mention hourly health checks, the watch Worker and the alert test. Match existing style.
5. `.claude/extensions/emdash-cms/extension.yaml`: insert `- {name: emdash-alert-test, skill: admin-emdash-fleet, checkpoint: true, route: alert-test}` between `emdash-restore-drill` and `emdash-go-live-ready` (checkpoint: true per brief).
6. `.claude/hooks/tests/extension-selection-flow.test.ts`: update `D1_ORDER` to include `emdash-alert-test` after `emdash-restore-drill`.
7. `test/watch-install.test.ts` + `test/alert-test.test.ts` (new): fake deps prove wrangler.jsonc renders the locked keys, read-back asserts fire, `FLEET_WATCH_MISSING` halt names `watch-install`, alert-test exits non-0 path when poll times out (fake clock) and 0 on `ok:true`+message_id. Use injected deps/`now`/`sleep` fakes like `run-schedule-install.ts`'s `ScheduleDeps` — structure the runners for testability (exported `install`/`run` functions taking deps, thin `import.meta.main` CLI).

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts` + `test/schedule-install.test.ts` + `subroutines/phases/schedule-install.md` (the file you generalize)
- `.claude/skills/admin-emdash-fleet/scripts/run-setup.ts`, `run-register.ts`, `run-restore-drill.ts` (CLI + dep-injection pattern; `run-restore-drill.ts` renders wrangler.jsonc — see `renderEmdashDrillConfig` usage ~L258)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{fleet,backup-store,halt,health-graphql}.ts`, `data/{alert,fleet-heartbeat}.schema.json`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/{cf-rest.ts,emdash-profile.ts,wrangler-runner.ts}` (`createCfRestClient`, `resolveEmdashAccount`, `workerSettings` precedent at ~L399 of cf-rest.ts)
- `.claude/skills/admin-emdash-fleet/SKILL.md` and `subroutines/phases/{setup,register}.md` (doc style)
- `.claude/extensions/emdash-cms/extension.yaml`, `.claude/hooks/tests/extension-selection-flow.test.ts` (D1_ORDER ~L83)
- Leaf `plan.md` + `design.md` watch-install/alert-test bullets

## 4. Change list and interfaces

Owned paths:
- `scripts/run-watch-install.ts`, `scripts/run-alert-test.ts` (new)
- `scripts/run-schedule-install.ts` (edit), `test/schedule-install.test.ts` (edit)
- `test/watch-install.test.ts`, `test/alert-test.test.ts` (new)
- `subroutines/phases/{watch-install,alert-test}.md` (new), `schedule-install.md` (edit)
- `SKILL.md` (all three routes + table + description)
- `.claude/extensions/emdash-cms/extension.yaml`, `.claude/hooks/tests/extension-selection-flow.test.ts`

Interfaces consumed: `postGraphql(account, query, variables): Promise<unknown>` from `scripts/libraries/health-graphql.ts` (U2); `writeAlert`, `readBackupObject`, `objectExists` from `backup-store.ts`; `siteContext`/`resolveSite` from `fleet.ts`; `createWranglerRunner`, `createCfRestClient`, `resolveEmdashAccount`, `requestCf`. The watch worker file lives at `kit/fleet-watch/worker.ts` (U3 writes it; `main` is its absolute path — you only reference the path, not its content).

Prerequisite: U1 (types) and U2's `health-graphql.ts` — if absent when you start, STOP and report; do not write your own GraphQL helper.

## 5. Do-not, reasons, exceptions

- Do not touch `scripts/run-health.ts`, `health-site.ts`, `health-checks.ts`, `health-rules.ts`, `contracts.ts`, schemas, `kit/fleet-watch/*`, `test/health-*.test.ts`, `test/plan-watch.test.ts`, `package.json` — siblings own them. Exception: none.
- The watch installer's 60-min GraphQL poll is required by the design (first cron can lag); do not remove it — but make the poll a dep-injected function so unit tests don't wait. Exception: none.
- Never print env values/tokens. Exception: none.
- `D1_ORDER` is the ONLY hook test you may edit; do not weaken any assertion. Exception: none.
- Mismatch with evidence over scope change. Exception: revised brief from A.

Restated: own files only, real but injectable waits, no secrets, no weakened tests, mismatch over scope.

## 6. Ordered steps (~9 files, under 45 turns)

1. Verify U1 landed; check whether U2's `health-graphql.ts` exists. If `health-graphql.ts` is absent (wave overlap), write the minimal `postGraphql` inside your own file and note the duplication as a mismatch in your report — prefer import when present.
2. Generalize `run-schedule-install.ts` + update its test + doc (criterion 3).
3. `run-watch-install.ts` + test (1).
4. `run-alert-test.ts` + test (2).
5. `watch-install.md`, `alert-test.md`, `schedule-install.md` updates (3).
6. `SKILL.md` routes/table/description (4); `extension.yaml` splice (5); `D1_ORDER` (6).
7. Run tests + selftest below until green. Commit.

## 7. Commands

- `bun test .claude/skills/admin-emdash-fleet/test/schedule-install.test.ts .claude/skills/admin-emdash-fleet/test/watch-install.test.ts .claude/skills/admin-emdash-fleet/test/alert-test.test.ts`
- `bun test --isolate ./.claude/hooks/tests/extension-selection-flow.test.ts`
- `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

All criteria pass; commit on detached HEAD; return commit ID +

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
