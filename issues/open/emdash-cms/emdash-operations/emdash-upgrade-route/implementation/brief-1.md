# Sub-brief U1: upgrade-plan library

## 1. Goal
Create the pure plan library for the `upgrade` route (plan D2, D4, D9 types). No IO, no env, no fetch, no git.

## 2. Acceptance criteria
1. `freezePlan(config)` returns `{host: config.worker.canonical_host, allowPaths: ["/_emdash/admin", "/_emdash/api"], bypassPaths: ["/_emdash/api/media/file"]}` for a valid parsed deploy config; `/_emdash/media/asset/*` is deliberately outside both lists.
2. `dueScheduled(items, now, windowMinutes)` returns the items whose `scheduledAt` is a valid date in `[now, now + windowMinutes]` or already past; an item due after the window or with unset/invalid `scheduledAt` does not count. Judged by `status`/`scheduledAt`, never `published_at`.
3. `assertExactPair(pkg, target)` throws `UPGRADE_BUMP_VERSION_MISMATCH` when `emdash` and `@emdash-cms/cloudflare` would get different versions (i.e., when called with a target that is not a single exact semver) and throws `UPGRADE_BUMP_VERSION_RANGE` (or one shared refusal code) when the target is a range specifier (`^`, `~`, `*`, `x`, comparators). Exact `x.y.z` (with optional prerelease/build) passes.
4. `assertAwaiting(record, step)` throws `UPGRADE_DECISION_NOT_AWAITED` unless `record.awaiting === step`; `applyDecision(record, step, decision, at)` returns a new record with `awaiting: null` and `decisions[step] = {decision, decided_at}`; `isWaiting(record, step)` boolean helper.
5. `UPGRADE_CANARY_MISSING` helper `assertCanaryRecord(canaryRecordOrNull)` throws when the canary record is null/invalid or its `status` is not `"ok"`.
6. Upgrade record TypeScript types exported: `UpgradeRecord` with fields covering the design record (target_version, window_minutes, canary, started_at, freeze/prove/scheduled/recovery/bump/push/results/awaiting/decisions/db_restore/time-travel fields, closed flag).

## 3. Read-first list
- `.claude/skills/dev-build-emdash/scripts/lib/` for house style (pure functions, named exports, no classes)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` lines 100-130 for `ProjectDeployConfig["worker"]` (`canonical_host`, `workers_dev_post_go_live`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` for `halt`/`DeployHalt` shape
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owns: `.claude/skills/dev-build-emdash/scripts/libraries/upgrade-plan.ts` (new dir + file). No shared test resource. Nothing must land first.
Import `ProjectDeployConfig` type and `halt`/`DeployHalt` from `../../dev-cf-workers-deploy/scripts/libraries/…` (match launch-core.ts's relative imports from `dev-build-emdash/scripts/`).
Throw with `halt(code, message, "upgrade")` style matching that codebase. All errors carry a `code` string callers/tests can assert.

## 5. Do-not
- No env/fs/fetch/git access — pure module. Reason: unit tests import it and the runner injects IO.
- Do not invent record fields beyond the design's record list. Reason: schema and tests are written by other units against the design.
- Return a mismatch with evidence instead of changing signatures a consuming brief declares. Exception: revised brief from A.

## 6. Ordered steps
1. Create `scripts/libraries/upgrade-plan.ts` with the types and functions above (~1 file, under 8 turns).
2. Self-check: `bun -e 'import …'` smoke of `freezePlan` and `dueScheduled` — actually rely on U3's test file for proof; run `bun --env-file=/dev/null -e` or a quick `bun test` is not required for this file alone. At minimum run `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun <file>` — no, that's not installed standalone; just ensure the file parses with `bun build --no-bundle` or `bun -e 'await import("./path")'`.

## 7. Commands
`: "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab`.

## 8. Done-when
File exists, imports cleanly (`bun -e 'await import(".claude/skills/dev-build-emdash/scripts/libraries/upgrade-plan.ts").then(m=>console.log(Object.keys(m)))'` prints the exports), parity/contract checks pass, commit landed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
