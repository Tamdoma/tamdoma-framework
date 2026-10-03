# Plan: emdash-health-run

Synthesis for `admin-emdash-fleet` health, watch and alert-test routes. Debate is off (`debate: "no"`); planned directly from brief and locked design.

## Decisions

- D1. One shared threshold module `scripts/libraries/health-rules.ts` holds `HEALTH_MAX_AGE_MINUTES = 120`, `BACKUP_MAX_AGE_MINUTES = 1560`, `D1_WARN_RATIO = 0.8` of 10 GB and `OVERDUE_GRACE_MINUTES = 5`, plus `transitions(previous, current): Alert[]`. Imported by `health-site.ts` and bundled into the watch Worker (standing design: writer and checker share one rule).
- D2. `transitions` alerts on any change into `fail` (including first recorded run and `unknown` to `fail`) and on `fail` to `pass` as a recovery alert. Repeat `fail` writes none. `unknown` carries no previous check record. Subject `Health fail: <check> on <worker>` / `Health recovered: <check> on <worker>`; `source: "health"`.
- D3. Check functions return `CheckResult {id, status: "pass"|"fail"|"unknown", observed, raw_status}`. Transport and credential failures map to `status: "unknown"` with `raw_status` recording the error code, never to pass. `checkLiveness`/`verifyDeployedSitemap` throw `DeployHalt` on failure; a `DeployHalt` with a fetched status maps to `fail`, a transport failure to `unknown`.
- D4. `health` mirrors L11's runner: `run-health.ts` spawns `health-site.ts --workspace <ws>` per fleet site with `cwd: repo_root` and `childEnv` (each child loads its own client `.env`, so `EMDASH_TOKEN` resolves per site), collects last-line `SiteResult`-shaped JSON, and writes `_runner/health-heartbeat.json` per account. A missing `repo_root` or a child with no result line counts as failed and is left out of heartbeats.
- D5. One heartbeat schema serves both kinds: widen `data/fleet-heartbeat.schema.json` `kind` to `{enum: ["backup", "health"]}` and `FleetHeartbeat.kind` to `"backup" | "health"`. Add `writeHealthHeartbeat` (or a `key` parameter on `writeHeartbeat`) writing `_runner/health-heartbeat.json`.
- D6. GraphQL calls (`workersInvocationsAdaptive` for `workerErrors`, the images dataset for `usage`, the installer's invocation poll) use a small `postGraphql` helper built on `cloudflareTransport().fetch` with the deploy token, not `requestCf` (GraphQL has no `success` envelope). Parses `{data, errors}` and fails closed.
- D7. The watch Worker is a standalone deployed Worker rendered in a temp `wrangler.jsonc` (`name: emdash-fleet-watch`, `main` absolute path to `kit/fleet-watch/worker.ts`, `r2_buckets: BACKUP`, `send_email: ALERT`, `vars: FROM_EMAIL alerts@<sender domain>, FROM_NAME <account label> alerts`, `triggers.crons: ["*/10 * * * *"]`, `workers_dev: false`) and deployed with the client repo's project-local wrangler via `--config`. `fetch` returns 404.
- D8. Pure `planWatch(now, heartbeats, queued, state)` returns: one send per queued alert (including ones with earlier failed attempts) and one runner alert per `alert_inbox` in the newest heartbeat per stale kind when health `finished_at` is older than 120 min or backup `finished_at` older than 1560 min, only when `state` has no runner alert sent at or after that heartbeat's `finished_at`. `scheduled()` executes sends, writes `_alerts/sent|failed/<id>.json`, deletes delivered `_alerts/<id>.json` with head read-back, and writes `_runner/watch-state.json`.
- D9. `run-alert-test.ts` checks `GET /workers/scripts` for `emdash-fleet-watch` and halts `FLEET_WATCH_MISSING` naming `admin-emdash-fleet watch-install`; writes an alert `source: "health"`, subject "Alert test"; polls `_alerts/sent/<id>.json` up to 60 min for `ok: true` plus messageId.
- D10. `run-schedule-install.ts` generalizes `SERVICE`/`TIMER` into per-unit pairs in `FLEET_UNITS` ({service, timer, renderService, renderTimer}) and installs/enables/verifies all timers (`emdash-fleet-backup` daily 03:00 UTC plus `emdash-fleet-health` `OnCalendar=hourly UTC`, `Persistent=true`), running the linger check once and `list-timers`/`show` per unit. Linger itself stays a human-only prerequisite enforced by the existing `FLEET_LINGER_OFF` refusal.
- D11. `extension.yaml` inserts `{name: emdash-alert-test, skill: admin-emdash-fleet, checkpoint: true, route: alert-test}` after `emdash-restore-drill` and before `emdash-go-live-ready`; the `D1_ORDER` literal in `.claude/hooks/tests/extension-selection-flow.test.ts` is updated to match.
- D12. Fixture convention: synthetic recorded-shape JSON under `test/fixtures/health/` mirrors L11's `fixtures/builds.json`; live captures land under `test/fixtures/health/live/` only when a real health run records them, with date and capture command in a README. If no live capture happens before merge, tests stay on the synthetic recorded-shape fixtures.

## Notes for review (brief/design conflicts)

- N1. Brief says `HEALTH_MAX_AGE_MINUTES` governs a heartbeat "older than 2 hours" while the design fixes `BACKUP_MAX_AGE_MINUTES = 1560` (26 h). Both constants in `health-rules.ts` cover this; no conflict.
- N2. Brief names the account `TAMDOMA`; the registry label is `tamdoma-primary`. `FROM_NAME` uses the registry `account.label`, not a literal `TAMDOMA`.
- N3. Design names `health-checks.ts` one function per check; this leaf treats `usage` as one `CheckResult` aggregating D1, R2 and Images so the health record lists each check once. R2 and Images are recorded in `observed`; D1 is the failure gate (80% of 10 GB).
- N4. `.spec/shared/infrastructure/emdash-fleet.yaml` in the framework repo points at a deleted L11 scratch consumer. Live criteria use a fresh fleet file for the throwaway site registered through `emdash-fleet-register`; the checked-in stale file needs no fix here.
- N5. `checkLiveness` retries a route up to 5 times before halting; the health check passes `attempts: 1` with `timeoutMs: 120000` so a sick site reports `fail` quickly instead of spending ~10 min per site.
- N6. `run-watch-install` needs the sender domain via `resolveEmdashAccount(registry, config)` from the client's `.env` (`email_sender_domain_env`), run with `cwd` = a client repo of the account per design.

## Credentials (presence verified by name)

All present in the framework `.env`: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_EMAIL_SENDER_DOMAIN`, `TAMDOMA_EMDASH_BACKUP_BUCKET`, `EMDASH_TOKEN`, `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`. No human-only blocker. `EMDASH_FLEET_FILE` is supplied per invocation like L11's `register`; the live run sets it to the throwaway fleet file.

## Read-first

- `docs/reference-index.md` (index)
- `.claude/skills/admin-emdash-fleet/SKILL.md`, `subroutines/phases/*.md` (route and phase-doc style)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{contracts,fleet,backup-store,cf-builds,halt}.ts`
- `.claude/skills/admin-emdash-fleet/scripts/{run-backup,backup-site,write-heartbeat,run-schedule-install}.ts`
- `.claude/skills/admin-emdash-fleet/test/{backup-site,schedule-install,run-backup}.test.ts`, `test/helpers/fake-runner.ts`, `test/fixtures/`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`checkLiveness` ~L810, `verifyDeployedSitemap` ~L1015)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/{emdash-profile,env-resolver,wrangler-runner,json-schema,halt-codes}.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`worker.emdash.*`, `resources.worker_tag`)
- `.claude/skills/_shared/libraries/{cf-transport,secret-env}/`
- `.claude/extensions/emdash-cms/extension.yaml`
- `.claude/hooks/tests/extension-selection-flow.test.ts` (`D1_ORDER`)
- `learnings/LESSONS.md` (deployment-vs-version IDs, missing-deps tsc baseline, locked-schema evolution lessons apply here)

## Needed interfaces

- `scripts/libraries/health-rules.ts`: `HEALTH_MAX_AGE_MINUTES`, `BACKUP_MAX_AGE_MINUTES`, `D1_WARN_RATIO`, `D1_LIMIT_BYTES = 10 GiB`, `OVERDUE_GRACE_MINUTES`, `transitions(previous: HealthRecord|null, current: HealthRecord, ctx): Alert[]`.
- `scripts/libraries/health-checks.ts`: `checkHomepage`, `checkSitemap`, `checkAdminLogin`, `checkLatestBuild`, `checkScheduledTask`, `checkWorkerErrors`, `checkOverduePublications`, `checkBackupFreshness`, `checkUsage`; each `(deps) => Promise<CheckResult>`.
- `scripts/libraries/health-graphql.ts`: `postGraphql(account, query, variables)` on `cloudflareTransport().fetch`.
- `kit/fleet-watch/plan-watch.ts`: `planWatch(now, heartbeats, queued, state): WatchPlan`.
- `kit/fleet-watch/worker.ts`: `scheduled()` executor, `fetch()` 404.
- `scripts/health-site.ts`: emits last-line `SiteResult` JSON like `backup-site.ts`.
- `scripts/run-health.ts`, `scripts/run-watch-install.ts`, `scripts/run-alert-test.ts`.
- `data/health-record.schema.json`; `data/fleet-heartbeat.schema.json` widened `kind`.
- `Alert.source` already covers `"health"`/`"runner"`; add `HealthRecord`, `WatchState`, `HealthHeartbeat` types to `contracts.ts`.

## Waves

### Wave 1 (shared seams, all land first)

- U1 `health-rules` + schemas + contract types: owns `scripts/libraries/health-rules.ts`, `data/health-record.schema.json`, `data/fleet-heartbeat.schema.json` (widen), `scripts/libraries/contracts.ts` additions, `test/health-rules.test.ts`, `test/fixtures/health/`. No shared test resource; no deps.

### Wave 2 (up to 3, after U1)

- U2 `health` pipeline: owns `scripts/libraries/health-checks.ts`, `scripts/libraries/health-graphql.ts`, `scripts/health-site.ts`, `scripts/run-health.ts`, `subroutines/phases/health.md`, `test/health-checks.test.ts`, `test/run-health.test.ts`, fixtures under `test/fixtures/health/` (shared fixture dir with U1, additive files). Depends on U1 types/schemas. Owns `SKILL.md` route `health`.
- U3 `fleet-watch` worker + planner: owns `kit/fleet-watch/plan-watch.ts`, `kit/fleet-watch/worker.ts`, `test/plan-watch.test.ts`. Depends on U1 (`health-rules` constants, `WatchState` type). Owns `SKILL.md` route `watch-install` rows only if U4 not in wave; see U4.
- U4 `watch-install` + `alert-test` + `schedule-install` + SKILL.md + extension splice: owns `scripts/run-watch-install.ts`, `scripts/run-alert-test.ts`, `scripts/run-schedule-install.ts` edits, `subroutines/phases/{watch-install,alert-test}.md`, `subroutines/phases/schedule-install.md` edit, `SKILL.md` (all three routes + subroutine table), `.claude/extensions/emdash-cms/extension.yaml`, `.claude/hooks/tests/extension-selection-flow.test.ts`, `test/{watch-install,alert-test,schedule-install}.test.ts` edits. Depends on U1 (types) and U3's `planWatch` signature for the installer's GraphQL poll shape only loosely; keep in wave 2 with file ownership disjoint from U2/U3? `SKILL.md` conflicts with U2's route edit.

### Resolved wave layout

- Wave 1: U1 (health-rules + schemas + contracts).
- Wave 2: U2 (health pipeline, SKILL.md health route only), U3 (fleet-watch kit + plan-watch test), U4 (install/alert-test/schedule-install, SKILL.md watch-install + alert-test rows, extension.yaml, selftest D1_ORDER). U2 and U4 share `SKILL.md`; assign all SKILL.md edits to U4 and keep U2's route doc inside `health.md` — `SKILL.md` routes table is U4-owned. Then U2, U3, U4 have disjoint owned paths, no shared test resource (all unit fakes), and only U1 as prerequisite. Three units, within cap.
- Wave 3: U5 verification + live evidence: owns `package.json` `skills:typecheck` file list additions, live run captures under `test/fixtures/health/live/` if taken, leaf evidence notes. Depends on U2–U4. Solo.

## Checklist per unit

- U1: `scripts/libraries/health-rules.ts`; `data/health-record.schema.json`; `data/fleet-heartbeat.schema.json`; `scripts/libraries/contracts.ts`; `test/health-rules.test.ts`; `test/fixtures/health/`.
- U2: `scripts/libraries/health-checks.ts`; `scripts/libraries/health-graphql.ts`; `scripts/health-site.ts`; `scripts/run-health.ts`; `subroutines/phases/health.md`; `test/health-checks.test.ts`; `test/run-health.test.ts`; additive files in `test/fixtures/health/`.
- U3: `kit/fleet-watch/plan-watch.ts`; `kit/fleet-watch/worker.ts`; `test/plan-watch.test.ts`.
- U4: `scripts/run-watch-install.ts`; `scripts/run-alert-test.ts`; `scripts/run-schedule-install.ts`; `subroutines/phases/{watch-install,alert-test,schedule-install}.md`; `SKILL.md`; `.claude/extensions/emdash-cms/extension.yaml`; `.claude/hooks/tests/extension-selection-flow.test.ts`; `test/{watch-install,alert-test,schedule-install}.test.ts`.
- U5: `package.json`; `test/fixtures/health/live/` if captured.

## Docs affected

- `.claude/skills/admin-emdash-fleet/SKILL.md` (new routes, subroutine table, purpose line) — U4.
- `.claude/skills/admin-emdash-fleet/subroutines/phases/{health,watch-install,alert-test,schedule-install}.md` — U2/U4.
- `.claude/extensions/emdash-cms/extension.yaml` — U4.
- `.claude/hooks/tests/extension-selection-flow.test.ts` — U4.
- `package.json` `skills:typecheck` file list — U5.
- No human docs needed.

## Verification

- Criterion 1 (unit tests): `bun run test:emdash-fleet` — covers transitions (pass→fail one alert, repeat fail none, fail→pass recovery), D1 80% boundary at 10 GB, 27 h backup record fail, overdue ±10/+2 min against 5-min grace, `schedulerHealth` stale/unknown/healthy, `from` with `name` and `email`, no-messageId send → `_alerts/failed/<id>.json` + queued alert retained, retry → `_alerts/sent/<id>.json` `ok: true` + queue empty, `planWatch` once-per-stale-period and one send per queued alert. Seconds; rerun on any change to `health-rules`, `health-checks`, `plan-watch`, `worker`, or their tests.
- Criterion 7 timer render: same suite — rendered `emdash-fleet-health.timer` holds `OnCalendar=hourly UTC` and `Persistent=true`. Seconds; rerun with `run-schedule-install.ts` changes.
- Criterion 9: `bun run skills:typecheck` passes with new scripts, libraries, `kit/fleet-watch/*.ts` and tests in the file list. Seconds; rerun after any new `.ts` under the skill.
- Criteria 2–6, 8 (live): run in order on the TAMDOMA (`tamdoma-primary`) account with a throwaway L8-launched site: `health` writes per-check record + `raw_status`, heartbeat read back; 500 homepage produces one alert, next run none, restore produces recovery; `watch-install` deploys worker, `/settings` + `/schedules` read back `BACKUP`/`send_email`/`*/10` cron/no `workers_dev`, installer polls `workersInvocationsAdaptive` up to 60 min; `_alerts/sent/` gains `ok: true` + messageId and queue empties; heartbeat aged 3 h yields one `source: "runner"` alert per inbox once; `alert-test --workspace <ws>` exits 0; cleanup deletes worker + `_runner/` objects with read-back. Hours; rerun when any live surface changes.
- Criterion for hooks selftest: `bun run hooks:selftest` covers the D1_ORDER splice update. Seconds; rerun with extension.yaml changes.
- Merge gate (brief does not name it; note only): `merge_checks.verify` = `bun run framework:verify` runs at merge per akrogon config.
