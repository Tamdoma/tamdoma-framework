# Plan: emdash-upgrade-route

Synthesis pass (debate off). Design is locked; this resolves implementation choices only. All blocking leaves (L4 `emdash-deploy-profile`, L5 `emdash-access-gate`, L7 `emdash-conversion`, L8 `emdash-launch`, L11 `emdash-fleet-backup`) are merged: their surfaces exist in this worktree.

## Decisions

- **D1** — One CLI file `scripts/run-upgrade.ts` with subcommands `run`, `decide`, `record-db-restore`, `unfreeze`, each taking `--project-path <p> --workspace <ws>` plus `--deploy-config <path>` and `--registry <path>` resolved from the route inputs. `run` executes the full sequence in one process and holds the service-token `credentials` in memory only.
- **D2** — Pure logic lives in `scripts/libraries/upgrade-plan.ts` (design path; the skill's own `scripts/lib/` convention yields to the locked path and to the typecheck file list): `freezePlan(config): {host, allowPaths, bypassPaths}` returning `{host: canonical_host, allowPaths: ["/_emdash/admin", "/_emdash/api"], bypassPaths: ["/_emdash/api/media/file"]}`; `dueScheduled(items, now, window)` on `status`/`scheduledAt`; `assertExactPair(pkg, target)`; the `awaiting`/decision state `decide` checks.
- **D3** — Gate calls go through L5's `pathFreezePlan(host, allowPaths, bypassPaths, adminEmail, projectConfig)`, `openGate`, `proveGate`, `closeGate`, `accessHeaders` from `dev-cf-workers-deploy/scripts/libraries/access-gate.ts` (verified signatures in worktree). `adminEmail` comes from `readSecret(registry.emdash.admin_email_env)`; record path is `<dirname(deploy_config_path)>/access-gate.json`, the same file L8's launch gate uses, so `ACCESS_GATE_ALREADY_OPEN` blocks overlap. A `keep_enabled` workers.dev config halts inside `pathFreezePlan` with `ACCESS_FREEZE_WORKERS_DEV_ENABLED`.
- **D4** — Checkpoints are file-backed on the upgrade record: `run` writes `awaiting: "bump"|"push"` then polls the record every 30 s for up to 12 h; `decide --step <s> --decision go|no-go` refuses unless `awaiting` equals that step. Timeout exits `UPGRADE_DECISION_TIMEOUT` and leaves the freeze open.
- **D5** — `bump` writes both `emdash` and `@emdash-cms/cloudflare` to the same exact version, runs `bun install`, commits `package.json` + `bun.lock` through `commitExactFiles`. Equal target records `bump: "none"`, skips commit/push/rollback and runs `migrate --check` + smoke only. `commitExactFiles` returning `pre_bump_head` (no declared file changed, per repo-provision.ts:183-203) halts `UPGRADE_BUMP_NO_CHANGE`. Lockfile Bun drift updates `worker.emdash.bun_version` in deploy.yaml and calls `client.setTriggerBuildVariables`.
- **D6** — The push path mirrors `runReviewDeploy`: `pushProductionBranch` → `verifyRemoteProductionCommit` → `client.triggerBuild(production_trigger_uuid, production_branch)` → poll `client.buildStatus` to a terminal state (same shape as `pollBuild`, deploy-core.ts:757, which is module-private; implemented locally against the exported `CfRestClient`). Push-step failures are recorded, not halts, so the run reaches checkpoint `push` with credentials held.
- **D7** — Go path: L11 `backup-site.ts --workspace <ws>` (cwd = client repo) while frozen; halt `UPGRADE_DRILL_COMMIT_MISMATCH` unless the manifest `deployed_commit` equals `bump_commit` (no-op run: `pre_bump_head`); `closeGate`; then `run-restore-drill.ts --workspace <ws> --run-id <run_id>` cwd client repo.
- **D8** — Rollback reverts only `bump_commit` (`git revert --no-edit`), refusing unless it is set and differs from `pre_bump_head`, then redeploys through the same push path without `migrate --check`. Records `db_restore: "not_run"`, the bookmark, and the operator-facing Time Travel command (printed, never run). `record-db-restore --undo-bookmark <b>` stores the operator's undo bookmark.
- **D9** — Upgrade record in the client repo at `.spec/workspaces/<ws>/infrastructure/upgrade-<target>-<ts>.json`, validated against a new `dev-build-emdash/data/upgrade-record.schema.json`, mirrored to the backup bucket at `_runner/upgrades/<target>/<worker>.json`; canary writes `_runner/upgrades/<target>/canary.json` and a non-canary run without a successful canary halts `UPGRADE_CANARY_MISSING`.
- **D10** — The Playwright freeze check is a shipped script `scripts/freeze-check.spec.ts` the runner invokes in the client repo (adding `@playwright/test` to the client dev deps when absent): anonymous `/` must load with every response < 400 and no `*.cloudflareaccess.com` redirect, every `<img>` naturalWidth > 0, and anonymous `/_emdash/admin` must land on Access. Trace on, no video; trace path recorded.
- **D11** — Every credential flows through `readSecret`/`resolveAccount` (registry env names, never derived from labels); the gate token's client ID/secret enter `registerSecret` inside `openGate` already, and the runner never stringifies `credentials` into the record or logs (the redactable-credentials trap in access-gate.ts covers JSON/inspect).
- **D12** — `unfreeze` reads `access-gate.json`, calls `closeGate`, then asserts anonymous `GET /_emdash/admin` → 302 to `/_emdash/admin/login` and `GET /_emdash/admin/login` → 200. Valid for any open record regardless of which step halted.
- **D13** — `SKILL.md` gains `upgrade: [upgrade]` in `routes` and four route inputs (`target_version` required on the subroutine's manifest, `window_minutes` 120, `canary` false, `registry_path` default `.spec/shared/infrastructure/deploy-accounts.yaml`), plus one row in each table. `subroutines/upgrade.md` follows the launch/ subroutine shape (frontmatter, evidence dir, Bash commands for `run` in background, `decide`, `record-db-restore`, `unfreeze`).
- **D14** — Framework `package.json` `skills:typecheck` gains `run-upgrade.ts`, `libraries/upgrade-plan.ts`, `test/upgrade.test.ts` (exactly the design's three names). A new package script `test:emdash-upgrade` mirrors `test:emdash-launch`.
- **D15** — Live verification order: rollback run first on the fresh fixture (criterion 4), then the canary run (criterion 2), then the scheduled-due negative (criterion 3), then cleanup via L4 steps (criterion 5). The fixture stage pins the older exact pair after `convert` and before `launch`; L7 unchanged.

## Read-first paths

- `docs/reference-index.md` (grounding index)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — gate API, record shape, `ACCESS_GATE_ALREADY_OPEN`, redactable credentials
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runReviewDeploy` push/builds shape (2089-2160), `pollBuild` (757), `assertEmdashTriggerVars` (2340), `checkLiveness` (810), `verifyDeployedSitemap` (1015)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — `commitExactFiles` (183), `pushProductionBranch` (225), `verifyRemoteProductionCommit` (204), `resolveTransportRemote` (131)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `CfRestClient`, `triggerBuild` (31), `buildStatus` (32), `setTriggerBuildVariables` (14/180), Access CRUD
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — `text`, `exportToFile` (export output never logged)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` + `contracts.ts` — account/registry resolution, `worker.emdash`, `workers_dev_post_go_live`, `canonical_host`
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — existing gate lifecycle in-process (485-752), CLI shape (827+), deps injection for tests
- `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts` — `--workspace` entry, manifest `deployed_commit`, run-id
- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — `--workspace --run-id` entry, evidence path
- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts` + `backup-store.ts` — `siteContext`, `uploadBackupObject`, `readBackupObject` (write-once `sites/` keys)
- `.claude/skills/_shared/scripts/inject-context.ts` — routes contract: undeclared route fails; `subroutines/` requires `routes:`
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; shim scripts need 0755; leaf artifacts stay out of the worktree issues/ tree

## Interfaces consumed

- `openGate(client, pathFreezePlan(host, allow, bypass, adminEmail, projectConfig), recordPath) → {record, credentials}`; `proveGate(record, credentials)`; `closeGate(client, record, recordPath)`; `accessHeaders(credentials)`
- `createCfRestClient(account, dryRun)`, `resolveAccount(registry, config)`, `createWranglerRunner(account, dryRun, cwd)` (`exportToFile` discards raw export output)
- `commitExactFiles`, `pushProductionBranch`, `verifyRemoteProductionCommit`, `resolveTransportRemote` (token remote when origin can't push, `<LABEL>_GITHUB_REPO_TOKEN`)
- `siteContext({repo_root, workspace})` for bucket + `worker.emdash` IDs; `uploadBackupObject`/`readBackupObject` for records under `_runner/` and `sites/<worker>/upgrade-<ts>/d1.sql`
- `emdash migrate --status|--check --json --from-config --d1 <db_id>` from `node_modules/.bin/emdash` in the client repo with `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` in env
- Recorded scheduled-list shape: `GET /_emdash/api/manifest`, then `GET /_emdash/api/content/{collection}?status=scheduled` and `status=published` with `scheduledAt` set, `accessHeaders` + `Authorization: Bearer $EMDASH_TOKEN`, cursor pages with explicit limit

## File/criterion checklist

### Wave 1 — pure library + skill surface + test scaffolding (independent, disjoint paths)

- **U1 `scripts/libraries/upgrade-plan.ts`** (owns `.claude/skills/dev-build-emdash/scripts/libraries/upgrade-plan.ts`): `freezePlan`, `dueScheduled`, `assertExactPair`, checkpoint-state helpers (`assertAwaiting`/`applyDecision`), record-shape types. Criterion 1 bullets: freeze-plan values, due-window logic, version refusal, `decide` refusal state.
- **U2 `SKILL.md` + `subroutines/upgrade.md` + `scripts/freeze-check.spec.ts` + `data/upgrade-record.schema.json`** (owns `.claude/skills/dev-build-emdash/SKILL.md`, `subroutines/upgrade.md`, `scripts/freeze-check.spec.ts`, `data/upgrade-record.schema.json`): route declaration and inputs per D13; subroutine doc per D13; Playwright spec per D10; record schema per D9.
- **U3 `test/upgrade.test.ts` + `test/fixtures/upgrade/` + package.json typecheck/test-script edits** (owns `.claude/skills/dev-build-emdash/test/upgrade.test.ts`, `test/fixtures/upgrade/`, root `package.json`): every criterion-1 unit case — freeze plan exact values and the `keep_enabled` halt, scheduled due/pass, mismatched/range/no-op/`UPGRADE_BUMP_NO_CHANGE` bump, `UPGRADE_CANARY_MISSING`, `decide` refusal, `unfreeze` closing a recorded open freeze after `UPGRADE_SCHEDULED_DUE`, `UPGRADE_DRILL_COMMIT_MISMATCH`, secret-free record/log assertion, no `time-travel restore` scan. Depends on U1's exported API and U2's schema; run against `run-upgrade.ts` in Wave 2.

### Wave 2 — runner (needs U1's library and U2's schema landed)

- **U4 `scripts/run-upgrade.ts`** (owns `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts`): the four subcommands per D1-D12. Deps-injected `cliMain(argv, deps)` like `launch-core.ts` so U3 tests drive it with fake clients/runners; sequential steps freeze → scheduled-check → recovery-point → bump → checkpoint → push → checkpoint → go|no-go per the design's step list.

Wave note: U1, U2 share wave 1 (disjoint paths, no shared resource). U3 also sits in wave 1 writing tests against the declared interfaces; U4 lands in wave 2 because the CLI needs the library and schema.

## Affected docs

- `.claude/skills/dev-build-emdash/SKILL.md` — one route row, one subroutine row, four inputs (U2).
- `.claude/skills/dev-build-emdash/subroutines/upgrade.md` — new subroutine doc (U2).
- `.claude/skills/dev-build-emdash/kit/quickref.md` — check whether route list is enumerated; add `upgrade` one line only if it is.
- Root `package.json` — `skills:typecheck` file list and `test:emdash-upgrade` script (U3).
- No human/operator docs affected; `.env.example` already templates the needed names.

## Verification (criterion → proof → failure caught → size → rerun trigger)

1. Criterion 1 (all unit bullets): `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` — catches plan/logic/state drift — seconds — rerun on any change to `upgrade-plan.ts`/`run-upgrade.ts`/fixtures.
2. Criterion 6: `bun run skills:typecheck` — catches type drift in the three new files — seconds — rerun after any edit to them.
3. Secret scan bullet: grep inside the test asserts no `credentials` field/`client_secret` value in `upgrade-*.json`, `access-gate.json`, captured logs; plus `grep -rn "time-travel restore" .claude/skills/dev-build-emdash/scripts/` returns only comment/doc mentions, no invocation — catches credential leakage and a banned auto-restore — seconds — rerun with the suite.
4. Criteria 2,3,4,5 (live TAMDOMA runs on the throwaway site): executed through the `upgrade` route by the implementing agent session in the client repo; each requires the operator's `decide` at the two checkpoints — catches real Access/Builds/D1 behavior no unit test can — hours (freeze → checkpoints → drill) — rerun trigger: failure of any recorded step; restart boundaries are the checkpoint waits, `unfreeze` after any halt leaving the gate open, and `record-db-restore` for an operator restore.
5. Order: criterion 4's rollback run first, then criterion 2's canary, then criterion 3's negative, then criterion 5 cleanup; recovery-point objects stay under the bucket lock by design.

## Open limitations and notes

- `pollBuild` is private in deploy-core; the runner implements the same `buildStatus` poll locally rather than widening deploy-core's surface (checked: `triggerBuild`/`buildStatus` are the exported client calls `runReviewDeploy` uses).
- Design names `libraries/upgrade-plan.ts` although the skill uses `scripts/lib/`; the design path wins and is what `skills:typecheck` lists.
- Brief/design conflict check: none found; brief route inputs and design file list agree.
- Human-only prerequisites: none this seat can detect — all design-named credentials verified present by name in the main checkout `.env` (`TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_EMDASH_ADMIN_EMAIL`, `TAMDOMA_EMDASH_BACKUP_BUCKET`, `EMDASH_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`); the per-site `EMDASH_TOKEN` is created by L8's launch during the fixture. The two go/no-go decisions and any Time Travel restore are operator actions inside the route, relayed by the agent.
