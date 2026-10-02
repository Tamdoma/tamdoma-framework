# Sub-brief U3: upgrade.test.ts + fixtures + package.json wiring

## 1. Goal
The criterion-1 test suite for the upgrade route plus its fixtures and the root `package.json` wiring (plan D14). Tests are written against `scripts/run-upgrade.ts`'s declared interface and `scripts/libraries/upgrade-plan.ts`; they may be red until U4 lands — your job is that they are correct against the design, not green alone.

## 2. Acceptance criteria
The test file `test/upgrade.test.ts` proves, per brief done-criterion 1:
1. `freezePlan` on a parsed deploy config returns host = canonical host, `allowPaths` exactly `["/_emdash/admin","/_emdash/api"]`, `bypassPaths` exactly `["/_emdash/api/media/file"]`; with `worker.workers_dev_post_go_live: "keep_enabled"` the real `pathFreezePlan` halts `ACCESS_FREEZE_WORKERS_DEV_ENABLED` and changes nothing (assert no record file written).
2. `dueScheduled` (or the scheduled-check it backs): a recorded list with an item due inside the window fails; a `status:"published"` item with `scheduledAt` inside the window fails; one due after the window passes.
3. `assertExactPair` refuses two different versions and refuses a range specifier (`^x.y.z`, `~x.y.z`, `x.y`).
4. Bump with target equal to the current pair records `bump:"none"` and makes no commit (fake `commitExactFiles` is never called or HEAD unchanged); `commitExactFiles` returning the recorded `pre_bump_head` halts `UPGRADE_BUMP_NO_CHANGE`.
5. `rollback` refuses unless the record holds a `bump_commit` different from `pre_bump_head` (assert it never calls revert otherwise).
6. Non-canary run with no successful canary record in the bucket halts `UPGRADE_CANARY_MISSING`.
7. `decide` on a step the record is not waiting on is refused (e.g. `UPGRADE_DECISION_NOT_AWAITED`).
8. After a `UPGRADE_SCHEDULED_DUE` halt leaves a recorded open gate record, `unfreeze` (or the same code path it calls) closes it with a fake `CfRestClient` and writes `closed_at`.
9. The go path halts `UPGRADE_DRILL_COMMIT_MISMATCH` when the post-upgrade manifest's `deployed_commit` differs from `bump_commit` (fake the backup manifest read).
10. The upgrade record, the gate record and every captured log line contain neither the service-token client ID nor its secret.
11. A scan finds no `time-travel restore` invocation in the leaf's scripts (grep assertion over `scripts/`).
Fixtures under `test/fixtures/upgrade/` supply the deploy config, registry, gate record, scheduled lists, package.json pairs. `package.json` (root) `skills:typecheck` gains exactly `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts`, `.claude/skills/dev-build-emdash/scripts/libraries/upgrade-plan.ts`, `.claude/skills/dev-build-emdash/test/upgrade.test.ts`; a new script `test:emdash-upgrade` runs `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` (match `test:emdash-launch` style).

## 3. Read-first list
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` — the exact fake-client/deps-injection style to copy (first 120 lines)
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — gate-record fakes, `commitExactFiles` fakes
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — `GateRecord`, `GatePlan`, `openGate`/`closeGate`/`accessHeaders` signatures
- `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` — fake `CfRestClient` pattern
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `ProjectDeployConfig`, registry shapes
- leaf `plan.md` sections D1-D15 and design Leaf architecture for record fields
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owns: `.claude/skills/dev-build-emdash/test/upgrade.test.ts`, `.claude/skills/dev-build-emdash/test/fixtures/upgrade/**`, root `package.json`. No shared test resource. Depends on U1's exported names below and U2's schema — the library/schema file may land in the same wave in a sibling worktree; code to these declared signatures:

From `../scripts/libraries/upgrade-plan` (relative import inside test):
- `freezePlan(config: ProjectDeployConfig): { host: string; allowPaths: string[]; bypassPaths: string[] }`
- `dueScheduled(items: ScheduledItem[], now: Date, windowMinutes: number): ScheduledItem[]` where `ScheduledItem = { status: string; scheduledAt?: string | null }` (accept the name the module exports if it matches the design; if it deviates, code to the design's names)
- `assertExactPair(pkg: {dependencies?: Record<string,string>; devDependencies?: Record<string,string>}, target: string): void` — throws with `.code`
- `assertAwaiting(record, step)`, `applyDecision(record, step, decision, at)`, `assertCanaryRecord(record|null)`
- `UpgradeRecord` type

From `../scripts/run-upgrade` (lands wave 2; tests will import-fail red until then — acceptable, but write to this contract):
- `cliMain(argv: string[], deps?: UpgradeDeps): Promise<void>`
- `UpgradeDeps` carrying injectable `openGate`, `proveGate`, `closeGate`, `commitExactFiles`, `pushProductionBranch`, `verifyRemoteProductionCommit`, `fetch`, `runner` (wrangler), `client` (CfRestClient), `runBackupSite`/`runRestoreDrill` spawn wrappers, `readCanaryRecord`, `sleep`, `now` — names may differ; match whatever lands, and if nothing lands your tests still declare the intent.
- `decide` reachable as `cliMain(["decide","--step","bump","--decision","go", ...])`.

If U1/U2 land first in your worktree (they won't — separate worktrees), code to their actual exports; otherwise code to the signatures above and expect U4 to match them. Since you cannot see the sibling files, code to these signatures exactly; mismatches are U4's to resolve or return.

## 5. Do-not
- No network, no real Playwright, no real git remotes — fake `CfRestClient`, fake runner, temp dirs via `mkdtemp` (pattern in route-cli.test.ts). Reason: unit suite.
- Do not edit `scripts/` files. Reason: U1/U4 own them. Exception: if a declared signature cannot express a criterion, return a mismatch naming the smallest signature fix.
- Do not weaken a criterion to make it pass. Return a mismatch with evidence instead. Exception: revised brief from A.
- `bun test` needs `./` prefix on the file path (lesson 2026-09-13).

## 6. Ordered steps
1. Read route-cli.test.ts + access-gate.test.ts fakes (~2 turns).
2. Write fixtures (~3 turns): deploy.yaml-like config object, registry object, gate record, scheduled lists (due-inside, published-with-schedule, due-after), package.json pairs.
3. Write `upgrade.test.ts` covering criteria 1-11 (~10 turns).
4. Edit root `package.json` (~2 turns).
5. Run `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` — expected red until U4 lands; capture which tests pass already (pure-library ones after U1 merges — if not merged, all import-red is fine; record it).

## 7. Commands
`: "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab`.

## 8. Done-when
Test file + fixtures + package.json edits committed; `bun test ./...upgrade.test.ts` output captured showing real assertions (import-red acceptable only for the U4-dependent portions); checks pass.

Changed files and reasons: .claude/skills/dev-build-emdash/test/upgrade.test.ts (21 tests covering criteria 1-11, deps-injected cliMain harness mirroring launch-sequence/route-cli fakes); .claude/skills/dev-build-emdash/test/fixtures/upgrade/ (15 files: deploy.yaml + deploy-keep-enabled.yaml, deploy-registry.json, open gate record, canary success/failed records, 4 scheduled lists with minute offsets, pinned/mismatch/range package.json pairs, 3 seeded upgrade records); package.json (skills:typecheck gains run-upgrade.ts, libraries/upgrade-plan.ts, test/upgrade.test.ts; new test:emdash-upgrade mirroring test:emdash-launch style). Commit 5c4862438.
Tests run: bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts -> 0 pass / import-red: "Cannot find module '../scripts/libraries/upgrade-plan'" (U1 lands in a sibling worktree; whole file is import-red as expected pre-merge). AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab bun run hooks:parity -> 17 pass 0 fail. bun run contracts:verify -> contracts: ok (pre-existing warnings in test-audit-backlink-portfolio subroutines only).
Known limitations: run-level tests assume cliMain supports "--record <path>" on decide, "run" resumes a seeded record awaiting a checkpoint, the checkpoint wait is driven by injected sleep+now, and deps carry the injectables named in the brief plus runFreezeCheck/runMigrate/bunInstall/readBackupManifest/uploadBackupObject/readBunVersion/git. Dep names beyond the brief list are best-guess; mismatches are U4's to resolve or return. Freeze test asserts no access-gate.json written on ACCESS_FREEZE_WORKERS_DEV_ENABLED via the run path plus the real pathFreezePlan halt.
Unverified criteria: all 11 remain import-red until U1 (library) and U4 (runner) land; no assertion executed in this worktree. Criterion 5's rollback refusal is tested only through a seeded record resume — if run-upgrade.ts refuses differently, the test flags it rather than passing vacuously.
