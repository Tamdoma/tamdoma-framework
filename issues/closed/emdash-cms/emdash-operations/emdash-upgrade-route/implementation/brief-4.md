# Sub-brief U4: scripts/run-upgrade.ts — the upgrade runner

## 1. Goal
The `upgrade` route runner: one CLI file with `run`, `decide`, `record-db-restore`, `unfreeze` subcommands (plan D1-D12). `run` holds the freeze service-token credentials in one process from freeze through rollback/go, never written to disk or logs.

## 2. Acceptance criteria
1. `cliMain(argv, deps?)` parses `--project-path <p> --workspace <ws> --deploy-config <path> --registry <path>` plus subcommand flags: `run [--target-version <v>] [--window-minutes <n>] [--canary]`, `decide --step bump|push --decision go|no-go`, `record-db-restore --undo-bookmark <b>`, `unfreeze`. Every subcommand validates its flag set like `launch-core.ts` `parseArgs` (mode count, unknown flags → `USAGE`).
2. `run` sequence in one process: freeze → scheduled-check → recovery-point → bump → checkpoint(bump) → push → checkpoint(push) → go|no-go per design:
   - freeze: `openGate(client, pathFreezePlan(host, allowPaths, bypassPaths, adminEmail, projectConfig), recordPath)` where `recordPath = <dirname(deploy_config_path)>/access-gate.json`, `adminEmail` from `readSecret(registry.emdash.admin_email_env)` halting on empty; then `proveGate(record, credentials)`; then run `scripts/freeze-check.spec.ts` against `FREEZE_CHECK_BASE_URL=<canonical host>` — if the client repo lacks `@playwright/test` add it to devDependencies and `bun install` first; record the trace path.
   - scheduled-check: `GET /_emdash/api/manifest`, then per collection `GET /_emdash/api/content/{c}?status=scheduled` and `status=published` with `scheduledAt` set; requests carry `accessHeaders(credentials)` + `Authorization: Bearer $EMDASH_TOKEN`; cursor-paginate with explicit limit; `dueScheduled` decides → `UPGRADE_SCHEDULED_DUE` halt (leaves freeze open).
   - recovery-point: `runner.text(["d1","time-travel","info",db,"--json"])` bookmark; `runner.exportToFile(["d1","export",db,"--remote","--output",tmp/d1.sql])`; `uploadBackupObject` to `sites/<worker>/upgrade-<ts>/d1.sql` + read back; `GET /workers/scripts/{name}/deployments` active version via client; save manifest collection list.
   - bump: `assertExactPair`, record `pre_bump_head`; equal target → `bump:"none"`, no commit, skip push/rollback, still run migrate --check + smoke; else write package.json, `bun install`, `commitExactFiles` on `package.json`+`bun.lock`; `=== pre_bump_head` → `UPGRADE_BUMP_NO_CHANGE`; else record `bump_commit`; lockfile Bun change → update `worker.emdash.bun_version` in deploy.yaml + `client.setTriggerBuildVariables`.
   - checkpoint: write `awaiting:"bump"|"push"`, poll record every 30s up to 12h → `UPGRADE_DECISION_TIMEOUT` on timeout. On no-go at bump: `git reset --keep <pre_bump_head>` only when `HEAD === bump_commit`, then close freeze.
   - push: `pushProductionBranch` → `verifyRemoteProductionCommit` → `client.triggerBuild(production_trigger_uuid, production_branch)` → poll `client.buildStatus` until terminal (same shape as deploy-core `pollBuild`, ~1200s budget from `build_poll_budget_seconds`); `emdash migrate --status --json --from-config --d1 <db_id>` recorded; `GET /` with 120s first-response budget; `emdash migrate --check --json --from-config --d1 <db_id>` passing only on exit 0 + `pending===0` + `unknownApplied===0`, run from `node_modules/.bin/emdash` with `CLOUDFLARE_API_TOKEN`+`CLOUDFLARE_ACCOUNT_ID` env; smoke: `checkLiveness`, `verifyDeployedSitemap`, service-token `GET /_emdash/admin` → 302 to `/_emdash/admin/login`, manifest collections equal to recovery-point list, freeze-check spec again. Push-step failures recorded, not halts.
   - go: `backup-site.ts --workspace <ws>` via `Bun.spawn` cwd=project_path while frozen → run ID; manifest `deployed_commit === bump_commit` (no-op: `pre_bump_head`) else `UPGRADE_DRILL_COMMIT_MISMATCH`; `closeGate`; then login checks of unfreeze; then `Bun.spawn` `run-restore-drill.ts --workspace <ws> --run-id <id>` cwd=project_path, record evidence path.
   - no-go: `rollback` refuses unless `bump_commit` set and `!== pre_bump_head`; `git revert --no-edit <bump_commit>`; push path minus migrate --check; record `db_restore:"not_run"`, bookmark, printed Time Travel instructions (never run); close freeze same as go.
   - non-canary run reads `_runner/upgrades/<target>/canary.json` and halts `UPGRADE_CANARY_MISSING` unless it shows success; canary run writes it.
3. `decide` writes `{step:{decision,decided_at}}` + clears `awaiting` only when `record.awaiting === step`, else `UPGRADE_DECISION_NOT_AWAITED`. Needs no credentials.
4. `record-db-restore` writes `db_restore:{ran:true, undo_bookmark}` onto the record.
5. `unfreeze` reads `access-gate.json`, `closeGate(client, record, recordPath)`, then asserts anonymous `GET /_emdash/admin` → 302 to `/_emdash/admin/login` and `GET /_emdash/admin/login` → 200; valid for any open record.
6. Record at `.spec/workspaces/<ws>/infrastructure/upgrade-<target>-<ts>.json` in the client repo, schema-validated against `data/upgrade-record.schema.json` via `writeJsonAtomic` + `assertValidSchema`; mirrored to bucket `_runner/upgrades/<target>/<worker>.json`.
7. Neither the upgrade record, gate record, nor any console output contains the client ID or secret — `credentials` is never serialized (access-gate's redactableCredentials already protects JSON/inspect; never destructure it into the record).
8. Deps-injected like `launch-core.ts` (`cliMain(argv, deps?)`, real deps at bottom behind `import.meta.main`). `UpgradeDeps` fields: `fetch`, `sleep`, `now`, `openGate`, `proveGate`, `closeGate`, `createCfRestClient`, `createWranglerRunner`, `commitExactFiles`, `pushProductionBranch`, `verifyRemoteProductionCommit`, `resolveTransportRemote`, `readSecret`, `readFile`, `writeJsonAtomic`, `uploadBackupObject`, `readBackupObject`, `spawn` (child-process wrapper for bun install, bunx playwright, emdash CLI, backup-site, restore-drill, git), `checkLiveness`, `verifyDeployedSitemap`, `readCanary`/`writeCanary` or generic bucket JSON read/write.

## 3. Read-first list
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — the entire file; copy its CLI/dep-injection/halt structure (lines 280-380 gate types, 450-780 run sequence, 798-970 CLI)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — full API + record schema
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` 2089-2160 (runReviewDeploy), 757-770 (pollBuild), 2340-2360 (assertEmdashTriggerVars), 810+ (checkLiveness), 1015+ (verifyDeployedSitemap)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — all exports
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `triggerBuild`, `buildStatus`, `setTriggerBuildVariables`, Access calls, `createCfRestClient(account,dryRun)`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — `text`, `exportToFile`
- `.claude/skills/admin-emdash-fleet/scripts/libraries/backup-store.ts` + `fleet.ts` — `uploadBackupObject`, `readBackupObject`, `siteContext`
Prerequisite: landed wave-1 files listed above.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Landed contract (authoritative — wave 1 has merged)
Owns: `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` only. Worktree starts at lane head holding `scripts/libraries/upgrade-plan.ts`, `data/upgrade-record.schema.json`, `scripts/freeze-check.spec.ts`, `test/upgrade.test.ts`, `test/fixtures/upgrade/`.

Read `test/upgrade.test.ts` first — it is the executable contract. Mandatory shapes it fixes:
- `cliMain(argv: string[], deps?: UpgradeDeps): Promise<void>`; `UpgradeDeps` exported type. Deps used: `client?`, `createCfRestClient`, `openGate`, `proveGate`, `closeGate`, `commitExactFiles`, `pushProductionBranch`, `verifyRemoteProductionCommit`, `fetch`, `runner` (`text(args)` resolves `{stdout,stderr,exit_code}`, `exportToFile(args,outPath)`), `runBackupSite(): {run_id}`, `runRestoreDrill(): {evidence_path}`, `runFreezeCheck(): {trace_path}`, `runMigrate(): {exit_code,pending,unknownApplied}`, `bunInstall()`, `readCanaryRecord(): unknown|null`, `readBackupManifest(): {deployed_commit}`, `uploadBackupObject`, `readBunVersion()`, `git(args,cwd): {exit_code,stdout,stderr}`, `sleep(ms)`, `now(): Date`.
- `decide` takes `--record <path>` (required when given; default: newest `upgrade-*.json` in `<project>/.spec/workspaces/<ws>/infrastructure/` with `awaiting` non-null, else `UPGRADE_RECORD_MISSING`).
- `run` resumes: scanning the record dir for `upgrade-<target>-*.json` with `awaiting` non-null resumes at that checkpoint (rollback tests seed `upgrade-1.0.2-seed.json` with `awaiting:"push"` and expect refusal when `bump_commit === pre_bump_head` or unset). Fresh run otherwise.
- Checkpoint poll: write `awaiting`, then loop `deps.sleep(30000)` → re-read record → proceed on `decisions[step].decision`. The injected `sleep` fires scripted decisions through `cliMain decide` itself.
- The scheduled-check fake answers `data.items` for `?status=scheduled|published` on `/_emdash/api/content/{c}` and `data.collections` on `/_emdash/api/manifest`; `fetch` records `CF-Access-Client-Id` and `Authorization` headers.
- Push-step failures are recorded, not halting — this is also what makes real `checkLiveness`/`verifyDeployedSitemap` safe in tests (their network failure is recorded). Call the real deploy-core functions directly; if they halt, record and continue to the checkpoint.
- `unfreeze` needs only `deps.client`, `deps.closeGate`, `deps.fetch` — it must not require account/registry secret resolution when `deps.client` is present.
- The gate record path the test asserts is `<dirname(deploy-config)>/access-gate.json`; freeze writes it via the injected `openGate`.
- `record["bump"]` must literally be the string `"none"` for the equal-version no-op.

## 4b. Needed interfaces
Use `import type`/`import` from `../../dev-cf-workers-deploy/scripts/libraries/...` matching launch-core.ts paths. `emdash` binary path: `<project_path>/node_modules/.bin/emdash`. Playwright spec run: `bunx playwright test <spec> --project=chromium` or `bun <spec>` — pick whichever the skill's existing playwright scripts use (check `acceptance-labels.playwright.ts` invocation in subroutines).

## 5. Do-not
- Never run `d1 time-travel restore`, never add it. Reason: binding Probe rule; restore is operator-run.
- Never print/write the token client ID/secret. Reason: credential freeze; test asserts absence.
- Do not modify library files in `dev-cf-workers-deploy` or `admin-emdash-fleet`. Reason: they belong to merged siblings; this leaf consumes them. Exception: none — if a needed export is missing, return a mismatch naming it.
- Do not widen SKILL.md or subroutine files. Reason: U2 owns them.
- Keep `push` failures recorded-not-halting only from the push step onward; earlier failures halt normally leaving the freeze recorded open. Reason: credentials die with the process; the run must reach the checkpoint.
- Return a mismatch with evidence instead of changing a consumed interface. Exception: revised brief from A.

## 6. Ordered steps
1. Read launch-core.ts fully and access-gate.ts; sketch the record type vs `upgrade-plan.ts`'s `UpgradeRecord` — use the library's type. (~4 turns)
2. CLI parse + record IO + `decide`/`record-db-restore`/`unfreeze` (the cheap subcommands) first. (~6 turns)
3. `run`: freeze + scheduled-check + recovery-point. (~8 turns)
4. `run`: bump + checkpoints + push + go/no-go. (~10 turns)
5. Import smoke: `bun -e 'await import(".../run-upgrade.ts")'`; run U3's `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` and make it pass (it was written to the design contract — mismatches with it are resolved in its favor on signatures the design names, yours on internal details).
Advisory: 1 file (~500-700 lines), under 40 turns.

## 7. Commands
`: "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab`, plus `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts`.

## 8. Done-when
All four subcommands parse and behave per design; `upgrade.test.ts` is green or remaining reds are documented mismatches you fixed by agreement with the declared contract; checks pass; commit landed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
