# Plan: fresh-bringup

Debate off (`debate: no`); synthesized directly from brief and design. `d1-location` merged 2026-10-18T13:37Z (`worker.emdash.location` intake and `--location` allocation are live in this worktree). Design line references are stale post-merge; the real surfaces are `runEmdashBringUp` at `deploy-core.ts:~2960` and `runLaunch` at `launch-core.ts:~520`.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runEmdashBringUp` (repo-connection halt `~3040`, `auditEmdashTriggers` `~2890`, liveness `~3055`, `assertEmdashSetupReachable` `~2933`), `persistBuildResource` `~988`, `firstBuildToken` `~982`, `persistConfigSyncSmoke` `~1013`, `checkLiveness` `~1102`, static wiring reference `~3175-3215`.
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `runLaunch` order `~535-825`, `LaunchDeps` `~340-357`, `LaunchJson` `~392-401`, CLI real deps `~957-971`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `connectRepository` `:209`, `createBuildTrigger` `:282`, `listBuildTokens` `:229`, `BuildTriggerInput` `:48`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — `accessHeaders` `:77`, `workerGatePlan` `:58`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — closed `HALT_CODES` enum.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `emdashBringUpClient` `:5925`, `prepareEmdashBringUpFixture` `:5911` (currently persists all three Builds ids — variant needed), `installEmdashFetchStub` `:6027`.
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — `stubDepsFor`/`stubFetchFor` harness, `calls.order` assertions.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — `liveness` def allows `{skipped:true,reason}`.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` — real EmDash project fixture (package.json pins `emdash`/`@emdash-cms/cloudflare` 1.0.1, `wrangler` 4.143.1, `src/worker.ts`, `seed/seed.json`).
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — `startLocalEmDash`, the package source for a real `.emdash` export.
- `.claude/skills/dev-build-emdash/scripts/export.ts` — local-site export producing `.emdash/site-package.emdash` + receipt.
- `readiness.yaml` grants — live run shape, inventory, cleanup order and absence codes.
- `learnings/LESSONS.md` — no reusable lesson for this leaf.

## Decisions

- **D1. EmDash bring-up provisions missing Builds ids inline, reusing the static flow's calls.** In `runEmdashBringUp`, after `workerTag` and `configCommitSha` (the current `repo_connection_uuid` halt site): `repo_connection_uuid ?? client.connectRepository(config)` then `persistBuildResource`; `build_token` via `firstBuildToken(client, account.resolved_build_token_uuid ?? config.builds.build_token_uuid ?? null)` persisted when new; `production_trigger_uuid ?? client.createBuildTrigger(...)` with the static input (`trigger_name "Deploy production"`, `build_command`, `deploy_command "npx wrangler deploy"`, `root_directory`, `branch_includes [production_branch]`, `path_includes ["*"]`) then `persistBuildResource`. No preview trigger is created; `auditEmdashTriggers` stops halting on absent production uuid and receives the resolved uuid. Recorded ids on a rerun create nothing. This satisfies the order rule without a product change in `launch-core`: `runLaunch` already calls `deps.runBringUp` after `deps.proveGate`, so a `proveGate` failure throws before any Builds write.
- **D2. `checkLiveness` never follows redirects.** Add `redirect: "manual"` to its fetch and an optional `fetch?: typeof globalThis.fetch` to `LivenessOptions`. Any 3xx then fails `LIVENESS_HTTP_ERROR` on the status check, so a login redirect cannot pass — on this call and the existing static bring-up/go-live calls, which expect 200 anyway.
- **D3. EmDash content liveness moves out of `runEmdashBringUp` into `runLaunch`, between verified import and `closeGate`.** Bring-up emits `liveness_check: { skipped: true, reason: "emdash_launch_post_import" }` and drops `checkLiveness` and the `persistConfigSyncSmoke` write. `runLaunch` gains one dep, `checkLiveness?: typeof checkLiveness` (default: deploy-core's), called after `launch.json import` is written and before `deps.closeGate`, with `routes: config.worker.liveness_routes ?? ["/"]`, `headers: accessHeaders(credentials)`, `fetch: fetchImpl`, `timeoutMs EMDASH_LIVENESS_TIMEOUT_MS`, `attempts EMDASH_LIVENESS_ATTEMPTS` (export both constants from deploy-core). `LaunchJson` gains `liveness?: { url: string; status_code: number; at: string }`.
- **D4. `assertEmdashSetupReachable` stays inside `runEmdashBringUp` and gains `redirect: "manual"` plus an injected fetch.** `BringUpDependencies.fetch` is added; launch-core passes `fetch: fetchImpl` into the `runBringUp` deps spread. In the real launch order the readiness read lands after `proveGate` and before `claimSetup`, satisfying "before claim" without moving code. 302 to Access or any 3xx halts `EMDASH_ENTRY_PROOF_FAILED` before claim; the existing `!== 200` branch carries it, no new halt code needed.
- **D5. `persistConfigSyncSmoke` is exported from deploy-core; `runLaunch` records `go_live.config_sync_smoke` after the post-import liveness succeeds**, re-reading `deployConfigPath` first (the `config` variable is the pre-prep snapshot; prep and bring-up rewrite the file) and passing `smoke_target = livenessCheck.url`, keeping `assertConfigSyncSmokeSettled` green for a later `go_live`.
- **D6. Live proof script `fresh-bringup-live.ts` under `.claude/skills/dev-build-emdash/test/live/`**, run as `bun --env-file=<framework>/.env <script>`:
  1. `<n>` = 1; names `probe-<YYYYMMDD>-fresh-bringup-<n>`; scratch dir; inventory JSON written first and filled after each create.
  2. GitHub `POST /orgs/Tamdoma/repos` private + `GET` for numeric id.
  3. Fixture bootstrap: `cp` the repo's `emdash-kit/site` into scratch, `bun install`, deploy an inert `wrangler.jsonc` main (`export default { fetch: () => new Response("ok") }`) to get a Worker script/tag, then git init/commit, token remote, push `main`.
  4. Write `inputs/deploy.yaml` (`worker.emdash: { location: enam }`, `liveness_routes: ["/"]`, `builds: {}`) and copy `.spec/shared/infrastructure/deploy-accounts.yaml` shape as `--registry` pointing at env names.
  5. Produce `.emdash/site-package.emdash` + conversion receipt via `startLocalEmDash` + the `export.ts` flow.
  6. `cliMain(["--launch", ...])` for the real first launch (real Playwright claim).
  7. Assert: persisted `builds.repo_connection_uuid`/`production_trigger_uuid`, `GET /builds/workers/<tag>/triggers` contains the recorded trigger, `worker.emdash.resources.d1_database_id` created with `enam` (allocation evidence), `launch.json` claim + verified import + liveness 200, `config_sync_smoke` recorded, and no D1 created outside allocation (list read-back).
  8. Cleanup in grant order on success and failure: trigger DELETE + list 0; builds poll (15 s, 10 min bound) until every `build_outcome` terminal — pending at bound = recorded blocker, stop; connection DELETE then second DELETE expects 404/12022; `closeGate` app/token deletes + list reads; `wrangler delete` + `GET /workers/scripts/<name>` 404/10007; `wrangler d1 delete -y` + GET 404/7404; `kv namespace delete` + list absent; R2 objects + bucket DELETE + list absent; repo DELETE + GET 404.
  9. Report JSON to stdout-only artifact path under the evidence dir: created ids, trigger list read, launch evidence, every absence read. No `.env` writes; values only inside the run process.
- **D7. No preview trigger, no enable call, no new halt codes, no `liveness_routes` semantics change.** `liveness_routes` defaults to `["/"]` as today. The design's `Open for the plan: none` stands; no brief-vs-design conflict found.

## Interfaces needed

- deploy-core exports to add: `persistConfigSyncSmoke`, `EMDASH_LIVENESS_TIMEOUT_MS`, `EMDASH_LIVENESS_ATTEMPTS`.
- `LivenessOptions.fetch`, `BringUpDependencies.fetch`, `LaunchDeps.checkLiveness`, `LaunchJson.liveness`.
- Reuse unchanged: `connectRepository`, `createBuildTrigger`, `firstBuildToken`, `persistBuildResource`, `accessHeaders`, `checkLiveness`.

## Waves

### Wave 1

**U1 — deploy-core wiring + sensors primitives.** Owns `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `test/deploy-core.test.ts`. Tests first (red at synthesis): (a) `builds: {}` first launch creates exactly one connection + one production trigger, persists both ids, no preview trigger; rerun with recorded ids makes neither call; (b) `checkLiveness` sends `redirect: manual` and halts on a 302 liveness response; (c) setup readiness inside `runEmdashBringUp` sends Access headers with `redirect: manual` (via `deps.fetch`) and halts `EMDASH_ENTRY_PROOF_FAILED` on 302. Product: D1, D2, D4, D3's evidence side (`liveness_check` skipped reason, `persistConfigSyncSmoke` + liveness-constant exports).

**U2 — launch-core sequencing.** Owns `.claude/skills/dev-build-emdash/scripts/launch-core.ts`, `test/launch-sequence.test.ts`. Depends on U1 (exports, `BringUpDependencies.fetch`). Tests first (red at synthesis): (d) ordering — `checkLiveness` after `runSiteImport` before `closeGate`, and a `proveGate` failure makes no `runBringUp` call (trigger-order criterion at launch boundary); (e) liveness 302 stub halts before `closeGate`; empty-D1 home-route regression — `/` 404 pre-import is tolerated by the new order and `liveness_routes` 200 post-import passes; (f) `go_live.config_sync_smoke` persisted post-liveness. Product: D3 launch side, D5, `LaunchDeps.checkLiveness`/`LaunchJson.liveness`, CLI real-deps wiring (`fetch: fetchImpl` into `runBringUp` deps).

### Wave 2

**U3 — live proof script + docs.** Owns `.claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts`, `dev-build-emdash/SKILL.md` (launch row: post-import liveness sentence), `dev-cf-workers-deploy/SKILL.md` (`connectors/builds-wiring` emdash sentence, `runtime: emdash` bullet). Depends on U1+U2 landed product. Runs the real launch under the grant and writes the report.

Serial-solo does not apply (waves hold >1 unit across the run; W1 has two units).

## Done-criteria → proof

| # | Proof (test/command) | Boundary + before/after | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fresh bring-up"` | Stubbed CfRestClient call log: `connectRepository` + `createBuildTrigger` called once each with `builds: {}`, none on rerun; deploy.yaml gains both persisted uuids. Red at synthesis: `INVALID_CONFIG` halt at deploy-core.ts:3039 (`check fresh-bringup-c1-c3-deploy-core: 1`, log `check-fresh-bringup-c1-c3-deploy-core-*.log`) | seconds | deploy-core diff touching wiring |
| 2 | launch-sequence `a gate proof failure leaves no bring-up and no Builds write` (passes today — `check fresh-bringup-c2-gate-order: 0`) + c1 test's `connect-repo` < `create-trigger` index assertion | Call order `proveGate`→`runBringUp`; `failProveCall` throws before `runBringUp`, no trigger in client log | seconds | launch-core/deploy-core order diff |
| 3 | deploy-core `emdash bring-up setup readiness uses redirect manual` | Stub `deps.fetch` records init; 302 produces `DeployHalt EMDASH_ENTRY_PROOF_FAILED`. Red at synthesis: `WORKERS_DEV_LIVENESS_FAILED`, liveness fetched `/` before readiness (same run log as c1) | seconds | readiness or fetch handling diff |
| 4 | launch-sequence `post-import liveness runs between verified import and gate close` (red: `checkLiveness` index -1, `check fresh-bringup-c2-c4-launch: 1`), `a liveness login redirect halts before gate close` (red: launch succeeded on 302, `check fresh-bringup-c4-redirect: 1`), `runLaunch orders stubs` (red: `checkLiveness` missing from order, `check fresh-bringup-c4-orders-stub: 1`) + deploy-core `checkLiveness sends redirect manual` (red: stub fetch unused, `check fresh-bringup-c1-c3-deploy-core: 1`) | `calls.order` contains `runSiteImport` < `checkLiveness` < `closeGate`; 302 liveness halts; stubbed bring-up makes no `/` fetch and post-import 200 passes | seconds | liveness placement or redirect mode diff |
| 5 | `bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts` | Real launch on `probe-<date>-fresh-bringup-<n>` reaches gate close; report records created ids, `GET /builds/workers/<tag>/triggers`, `enam` D1 allocation, launch.json claim/import/liveness | 10-20 min | any product or script diff; rerun requires fresh `<n>` |
| 6 | same run's cleanup block in the report | Every absence read: builds terminal, trigger list 0, connection DELETE #2 → 404/12022, Access lists absent, Worker 404/10007, D1 404/7404, KV/R2 lists absent, repo GET 404 | inside same run | cleanup code diff |

Criterion proof runners: `bun test` (bun:test, at `AKROGON_BASE`) and `bun --env-file` direct script invocation — no new proof machinery.

## Docs affected

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `connectors/builds-wiring` stage description gains the emdash provisioning path; `runtime: emdash` bullet loses "audits triggers only" and notes post-import launch liveness.
- `.claude/skills/dev-build-emdash/SKILL.md` — launch row notes setup-readiness gate and post-import liveness.
- No other agent or human doc claims these surfaces.

## Risks

- R1: `assertConfigSyncSmokeSettled` for later `go_live` silently breaks if U2's smoke write is missed — criterion coverage: deploy.yaml check in live script step 7 + a launch-sequence assertion on persisted `config_sync_smoke`.
- R2: Moving liveness out of `runEmdashBringUp` means a standalone EmDash `bring_up` (non-launch caller) no longer proves served content — accepted: launch is the sole product caller today; direct bring-up keeps setup readiness and records `liveness_check` skipped with the post-import reason.
- R3: Live run `claimSetup` needs Playwright chromium present on the operator machine — same requirement the launch CLI already has; not new.
- R4: A rerun of the live script after failure must bump `<n>` or reuse the same inventory when resources remain — cleanup-on-failure covers both; the script writes the inventory first so a crash mid-create still cleans by name.
