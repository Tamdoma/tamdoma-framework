# Brief 2: health pipeline — checks, per-site runner, fleet runner

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run-u2
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Implement the `health` route internals of leaf `emdash-health-run` (plan U2, decisions D3, D4, D6): `scripts/libraries/health-checks.ts`, `scripts/libraries/health-graphql.ts`, `scripts/health-site.ts`, `scripts/run-health.ts`, `subroutines/phases/health.md`, and tests. Consumes U1's `health-rules.ts`, `CheckResult`/`HealthRecord` types and `transitions` — read U1's committed code in the worktree first (it is landed; if a file is missing your wave started early — STOP and report).

## 2. Acceptance criteria

Unit-tested behaviors (each check maps a recorded pass response and a recorded fail response to the right `CheckResult`):

1. `homepage`: `checkLiveness(site_url, liveness_routes, phase, {timeoutMs: 120000, attempts: 1})` passes; a `DeployHalt` carrying an HTTP status maps to `fail` with `raw_status` = status code; a transport failure maps to `unknown`.
2. `sitemap`: `verifyDeployedSitemap(site_url, canonicalHost, phase)` pass; halt → `fail`/`unknown` by the same rule.
3. `admin-login`: anonymous `GET /_emdash/admin` with `redirect: "manual"` must return 302 (or 301/303/307/308) with `Location` ending `/_emdash/admin/login`; anything else fails with `raw_status` = status.
4. `latest-build`: `listBuilds(account, worker_tag)` newest entry (first by `stopped_on`/`running_on`, matching L11's `newestDeployment`-style ordering) must have `build_outcome === "success"`, else `fail`.
5. `scheduled-task`: `GET /_emdash/api/dashboard` with `Authorization: Bearer $EMDASH_TOKEN`; pass only when `schedulerHealth.status === "healthy"` (`"stale"`/`"unknown"` fail; `success: false` envelope or non-200 → `unknown`). Shape is `{success, data: {schedulerHealth: {status, lastCompletedAt}, collections: [...]}}` — verified against `node_modules/emdash/src/api/handlers/dashboard.ts`.
6. `worker-errors`: GraphQL `workersInvocationsAdaptive` over the last hour for `scriptName`, grouped by `status`; fails when any group other than `success` has `sum.requests > 0`.
7. `overdue-publications`: from the same dashboard response's `collections[].overdueScheduled`; for each collection with count > 0 fetch `GET /_emdash/api/content/{slug}?status=scheduled` (paginate via `nextCursor` with explicit limit) plus `status=published` items that still carry `scheduledAt` — the design intends "any item whose `scheduledAt` is more than 5 min past fails"; smallest correct read: walk `?status=scheduled` (they are the overdue ones) AND `?status=published` filtering `scheduledAt != null` (published rows can retain `scheduledAt`). Fail when any `scheduledAt <= now - OVERDUE_GRACE_MINUTES`. Due in 10 min passes, 2 min past passes (inside grace), 10 min past fails. `scheduledAt` on content items is camelCase (`mapRow` in emdash `content.ts` ~L2875); tolerate snake_case `scheduled_at` as a defensive parse only if it costs one line.
8. `backup-freshness`: `readRunRecord(runner, bucket, worker)` — fail when the record is missing, `status !== "ok"`, or `finished_at` older than `BACKUP_MAX_AGE_MINUTES` (1560 = 26h). 27h fails.
9. `usage`: D1 `file_size` from `GET /d1/database/{id}` (fail at ≥ 80% of `D1_LIMIT_BYTES` = 10 GiB; 80% fails, 79% passes — boundary included in fail); R2 via `runner` `r2 bucket info <media_bucket>` recorded in `observed`; Images via GraphQL `imagesInvocationsAdaptive`-style account dataset recorded in `observed`. One `CheckResult` aggregates all three; `raw_status` records the worst source.
10. `run-health.ts --fleet <path>` spawns `bun health-site.ts --workspace <ws>` per site with `cwd: repo_root` and `childEnv` filtering (reuse `childEnv`/`bunSpawn`/`lastLineResult` pattern from `run-backup.ts` — factor the shared spawn helpers only if smallest; copying the small helpers is acceptable but prefer an export from a shared library if clean). Each child emits a last-line `SiteResult` JSON; a dead child or missing `repo_root` counts failed and is left out of heartbeats. Per account, write `_runner/health-heartbeat.json` via the widened `writeHeartbeat` (kind `"health"`, sites = `{worker, status, alert_inbox}`).
11. `health-site.ts`: runs all 9 checks (may be sequential or `Promise.allSettled` — pick simplest), catches errors into `fail`/`unknown` per D3, reads previous `_runner/health/<worker>.json` (missing → `previous = null`), writes alerts through `writeAlert` for each `transitions` result, writes the new health record to `_runner/health/<worker>.json` via `uploadBackupObject`, prints last-line `SiteResult` JSON `{worker, status, alert_inbox, account_label, run_id}` where `status` is `"failed"` iff any check is `"fail"`.
12. `test/health-checks.test.ts` + `test/run-health.test.ts` prove every mapping above using recorded-shape fixtures under `test/fixtures/health/` (add the fixture files you need; README from U1 documents the convention).
13. `subroutines/phases/health.md` written in the sibling phase-doc style: run command, per-site behavior, alert and heartbeat semantics, halt codes.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/admin-emdash-fleet/scripts/run-backup.ts` + `scripts/backup-site.ts` + `scripts/write-heartbeat.ts` (runner shapes to mirror)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{backup-store,fleet,health-rules,contracts,halt,cf-builds}.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`checkLiveness` ~L810, `verifyDeployedSitemap` ~L1015 — both throw `DeployHalt`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/{env-resolver,wrangler-runner}.ts`, `data/project-deploy.schema.json`
- `.claude/skills/_shared/libraries/{cf-transport/index.ts,secret-env/index.ts}` (`resolveSecret("EMDASH_TOKEN")`)
- `node_modules/emdash/src/api/handlers/dashboard.ts`, `node_modules/emdash/src/scheduler-health.ts`, `node_modules/emdash/src/database/repositories/content.ts` (~L2856 mapRow: `scheduledAt` camelCase)
- `.claude/skills/admin-emdash-fleet/test/run-backup.test.ts`, `test/helpers/fake-runner.ts`
- Leaf `plan.md` + `design.md` sections on the check list

## 4. Change list and interfaces

Owned paths:
- `scripts/libraries/health-checks.ts`, `scripts/libraries/health-graphql.ts` (new)
- `scripts/health-site.ts`, `scripts/run-health.ts` (new)
- `subroutines/phases/health.md` (new)
- `test/health-checks.test.ts`, `test/run-health.test.ts` (new), additive files under `test/fixtures/health/`

Interfaces: `CheckDeps` carries `{siteUrl, livenessRoutes, canonicalHost, account, runner, bucket, workerName, workerTag, d1DatabaseId, mediaBucket, alertInbox, emdashToken, now}`. `postGraphql(account, query, variables)` POSTs `https://api.cloudflare.com/client/v4/graphql` with the account token, parses `{data, errors}`, throws on transport/`errors` — build on `cloudflareTransport().fetch` (do NOT use `requestCf`: GraphQL has no `success` envelope).

Prerequisite: U1 (health-rules, contracts types, widened heartbeat schema). Owned by others, do not touch: `SKILL.md`, `extension.yaml`, `run-schedule-install.ts`, `kit/fleet-watch/*`, `package.json`.

## 5. Do-not, reasons, exceptions

- Do not touch `SKILL.md`, `extension.yaml`, `package.json`, `run-schedule-install.ts`, `kit/` — sibling units own them. Exception: none.
- Never print env values or tokens; `EMDASH_TOKEN` and API tokens go in headers only. Use `redact`/`registerSecret` on error paths like sibling code. Exception: none.
- No reading of Cloudflare notification policies (locked: 403 with deploy token). Exception: none.
- No `try/catch` that swallows; errors become `CheckResult` values or propagate with codes. Exception: none.
- Fixture files must be recorded-shape JSON mirroring real payloads (dashboard envelope, builds array, GraphQL `data.viewer.accounts[0].workersInvocationsAdaptive` shape). If a shape is guesswork, record the assumption in `test/fixtures/health/README.md`. Exception: none.
- Mismatch with evidence over scope change. Exception: revised brief from A.

Restated: own files only, no secret printing, no notification reads, honest errors, mismatch over scope.

## 6. Ordered steps (~8 files, under 40 turns)

1. Verify U1 landed: `git log --oneline -3` + read `health-rules.ts`, `contracts.ts`. If absent, STOP and report.
2. Write `health-graphql.ts` (`postGraphql`).
3. Write `health-checks.ts` one function per check returning `CheckResult`.
4. Write `test/health-checks.test.ts` first-red cases for every mapping in criteria 1–9 (one fixture pair per check).
5. Write `health-site.ts` and `run-health.ts`.
6. Write `test/run-health.test.ts` (spawn fakes: child ok/failed/dead, heartbeat write per account, no heartbeat for a dead-only account).
7. `subroutines/phases/health.md`.
8. Run tests below until green. Commit.

## 7. Commands

- `bun test .claude/skills/admin-emdash-fleet/test/health-checks.test.ts .claude/skills/admin-emdash-fleet/test/run-health.test.ts`
- `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

All criteria pass; commit on detached HEAD; return commit ID +

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
