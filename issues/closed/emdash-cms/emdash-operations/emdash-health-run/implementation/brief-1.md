# Brief 1: health rules, health-record schema, heartbeat schema widening

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run-u1
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Implement plan decisions D1, D2 and D5 for leaf `emdash-health-run`: one shared `health-rules.ts` module (thresholds + `transitions`), the `data/health-record.schema.json` schema, widening `data/fleet-heartbeat.schema.json` to `kind: {enum: ["backup","health"]}`, and the new types in `scripts/libraries/contracts.ts`. Unit tests prove the transition rules and the threshold boundary.

## 2. Acceptance criteria

1. `data/health-record.schema.json` validates `{worker, run_id, checked_at, checks: [{id, status: "pass"|"fail"|"unknown", observed, raw_status}]}` with `additionalProperties: false`, mirroring the alert/run-record schema style (`_schema_version` const `"1.0.0"` optional but consistent with sibling schemas — include it, required).
2. `data/fleet-heartbeat.schema.json` `kind` becomes `{ "enum": ["backup", "health"] }`; `FleetHeartbeat.kind` in `contracts.ts` becomes `"backup" | "health"`. `backup-store.ts` gains a write path for `_runner/health-heartbeat.json` (add an optional `key`/`filename` parameter to `writeHeartbeat` defaulting to the backup key, or a `writeHealthHeartbeat` sibling — smallest diff). No existing behavior changes: backup heartbeat still writes `_runner/backup-heartbeat.json`.
3. `scripts/libraries/health-rules.ts` exports `HEALTH_MAX_AGE_MINUTES = 120`, `BACKUP_MAX_AGE_MINUTES = 1560`, `D1_WARN_RATIO = 0.8`, `D1_LIMIT_BYTES = 10 * 1024 ** 3`, `OVERDUE_GRACE_MINUTES = 5`, and `transitions(previous: HealthRecord | null, current: HealthRecord, ctx: {alertInbox, runId, now}): Alert[]`.
4. `transitions` emits one `Alert` per check whose status changed to `"fail"` (including first run with no previous record: `previous === null` and current `fail` alerts) and one on `"fail"` → `"pass"` (recovery, subject/body mark it a recovery). Repeat `"fail"` emits none; `"pass"` → `"unknown"`, `"unknown"` → `"pass"` and `"pass"` → `"pass"` emit none. Alert shape: `source: "health"`, `worker`/`alert_inbox` from inputs, `id` deterministic (`<run_id>-<worker>-<check_id>-<fail|recovered>` or similar), subject naming check and worker.
5. `test/health-rules.test.ts` proves: pass→fail one alert; repeat fail none; fail→pass one recovery alert; first-run fail alerts; first-run pass does not; unknown→fail alerts; unknown→pass no alert; pass→unknown no alert. Boundary data (D1 80% of 10 GB, overdue grace, ages) lives in health-checks tests (another unit), but `health-rules.test.ts` pins the exported constants' values.
6. `test/fixtures/health/` directory created with a `README.md` explaining these are synthetic recorded-shape fixtures captured to mirror live payloads (Builds list, dashboard, content list, GraphQL invocations, D1 get, heartbeat shapes), each with its source shape documented so wave-2 units add files here.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/admin-emdash-fleet/scripts/libraries/contracts.ts` (types you extend)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/backup-store.ts` (`writeHeartbeat` signature)
- `.claude/skills/admin-emdash-fleet/data/{alert,fleet-heartbeat,backup-run-record}.schema.json` (schema style)
- `.claude/skills/admin-emdash-fleet/test/fleet.test.ts` + `test/helpers/fake-runner.ts` (test style)
- `plan.md` sections "Decisions" and "Notes for review" in the leaf folder

## 4. Change list and interfaces

Owned paths (yours alone):
- `.claude/skills/admin-emdash-fleet/scripts/libraries/health-rules.ts` (new)
- `.claude/skills/admin-emdash-fleet/data/health-record.schema.json` (new)
- `.claude/skills/admin-emdash-fleet/data/fleet-heartbeat.schema.json` (widen `kind`)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/contracts.ts` (add `CheckId`/`CheckResult`/`HealthRecord`/`WatchState`/`FleetHeartbeat.kind` widening; keep `Alert` unchanged)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/backup-store.ts` (health heartbeat write path — smallest diff)
- `.claude/skills/admin-emdash-fleet/test/health-rules.test.ts` (new)
- `.claude/skills/admin-emdash-fleet/test/fixtures/health/README.md` (new)

Interfaces other units consume (define exactly):

```ts
export type CheckStatus = "pass" | "fail" | "unknown";
export type CheckId =
  | "homepage" | "sitemap" | "admin-login" | "latest-build"
  | "scheduled-task" | "worker-errors" | "overdue-publications"
  | "backup-freshness" | "usage";
export type CheckResult = { id: CheckId; status: CheckStatus; observed: string; raw_status: string | number | null };
export type HealthRecord = {
  _schema_version: "1.0.0";
  worker: string;
  run_id: string;
  checked_at: string;
  checks: CheckResult[];
};
export type WatchState = {
  // per (inbox × stale-kind) last sent marker; simplest shape that supports once-per-stale-period:
  runner_alerts: Array<{ inbox: string; kind: "health" | "backup"; sent_for_heartbeat_finished_at: string }>;
};
export type HealthHeartbeat = FleetHeartbeat; // kind "health"
```

`transitions(previous, current, ctx)` returns `Alert[]` (existing `Alert` type). `FleetHeartbeat` gains `kind: "backup" | "health"` (currently `"backup"` literal — widen it; check `write-heartbeat.ts` `toHeartbeat` still satisfies it).

Shared test resource: none (pure unit tests, fake-runner helpers already exist). Prerequisite units: none. Units depending on this: U2 (health pipeline), U3 (fleet-watch), U4 (installers use `FLEET_UNITS`/types indirectly).

## 5. Do-not, reasons, exceptions

- Do not touch `package.json`, `SKILL.md`, `extension.yaml`, `run-schedule-install.ts`, or any file outside your owned list — sibling units own those. Reason: parallel workers. Exception: none.
- Do not change `Alert` type or `alert.schema.json` — L11's alert shape is reused verbatim (brief promise: "no second alert shape"). Exception: none.
- Do not weaken `backup` heartbeat schema: keep `sites`/`run_id`/`kind` requirements, just widen `kind`. Reason: L11's live code writes it. Exception: none.
- Do not add fallbacks, broad try/catch, or runtime checks for states types already make impossible.
- Mismatch: if the design's schema shape cannot satisfy a criterion, return a mismatch with the concrete failing field instead of changing scope. Exception: revised brief from A.

Restated: only owned paths, no schema weakening, no shape changes to Alert, mismatch over scope change.

## 6. Ordered steps (~6 files, under 30 turns)

1. Read contracts.ts, backup-store.ts, the three schemas, fleet.test.ts. (criterion 1, 2)
2. Write `data/health-record.schema.json`; widen `fleet-heartbeat.schema.json`. (1, 2)
3. Extend `contracts.ts` types; widen `FleetHeartbeat.kind`; add health-heartbeat write in `backup-store.ts`. (2)
4. Write `health-rules.ts` constants + `transitions`. (3, 4)
5. Write `test/health-rules.test.ts` covering every transition rule and constant pins; `test/fixtures/health/README.md`. (5, 6)
6. Run `bun test .claude/skills/admin-emdash-fleet/test/health-rules.test.ts` and the changed-tests command below; fix until green. Commit your chunk.

## 7. Commands

- `bun test .claude/skills/admin-emdash-fleet/test/health-rules.test.ts`
- `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

All criteria pass; commit your chunk on the detached HEAD and return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
