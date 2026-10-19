# Worker brief U2 — launch-core sequencing

Worktree: /home/ivan/.akrogon/worktrees/framework/fresh-bringup-u2
Leaf: fresh-bringup, unit U2 of plan.md (launch side of D3, D5, LaunchDeps/LaunchJson additions).

## 1. Goal

Move EmDash content liveness into `runLaunch` between the verified import and `closeGate`, record `launch.json liveness` and `go_live.config_sync_smoke`, and thread `fetchImpl` into the bring-up deps so setup readiness uses the launch fetch with `redirect: "manual"`. D3 (launch side), D5.

## 2. Acceptance criteria

1. `runLaunch` calls `deps.checkLiveness ?? checkLiveness` (deploy-core import) after the verified-import `launch.json` write and before `deps.closeGate`, with `(config.worker.workers_dev_url, config.worker.liveness_routes ?? ["/"], "validation/workers-dev-liveness", { headers: accessHeaders(credentials), fetch: fetchImpl, timeoutMs: EMDASH_LIVENESS_TIMEOUT_MS, attempts: EMDASH_LIVENESS_ATTEMPTS })`.
2. A 302 from a liveness route propagates as `DeployHalt LIVENESS_HTTP_ERROR` before `closeGate` — do not wrap it.
3. `launch.json` gains `liveness: { url, status_code, at }` written after the liveness call, before close.
4. `go_live.config_sync_smoke` is persisted to `deployConfigPath` after liveness via deploy-core's `persistConfigSyncSmoke`, with `durability_model` and `workers_dev_post_go_live` taken from a fresh re-read of the deploy config file (the in-memory `config` is the pre-prep snapshot; prep and bring-up rewrite the file) and `smoke_target = liveness.url`, `observed_at = new Date().toISOString()`.
5. The `deps.runBringUp(...)` call passes `{ accessHeaders: bringUpHeaders, fetch: fetchImpl, ...(deps.bringUpDeps ?? {}) }`; `LaunchDeps.runBringUp`'s second arg type widens to `BringUpDependencies`.
6. `LaunchDeps` gains `checkLiveness?: typeof checkLiveness`; `LaunchJson` gains `liveness?: { url: string; status_code: number; at: string }`.

Planned tests on this branch (red before your change) that must pass:
- `launch-sequence.test.ts` "post-import liveness runs between verified import and gate close and persists config-sync smoke"
- `launch-sequence.test.ts` "a liveness login redirect halts before gate close"
- `launch-sequence.test.ts` "runLaunch orders stubs and passes gated headers" (updated order includes `checkLiveness`)

A gate-proof failure leaving no bring-up is already green — keep it green.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `runLaunch` ~L518-825, `LaunchDeps` ~L340-357, `LaunchJson` ~L392-401, CLI real deps ~L957-971, imports ~L30-41.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `checkLiveness`, `persistConfigSyncSmoke`, `EMDASH_LIVENESS_TIMEOUT_MS`, `EMDASH_LIVENESS_ATTEMPTS`, `BringUpDependencies`, `assertEmdashSetupReachable` (all exported after U1).
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — stub harness and the new tests.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Files owned by this unit:
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`

Interfaces (already exported from deploy-core in your worktree):
- `checkLiveness(baseUrl, routes, phase, opts)` → `Promise<HttpLivenessCheck>`; `LivenessOptions` has `headers`, `timeoutMs`, `attempts`, `fetch`.
- `persistConfigSyncSmoke(configPath, config, smoke)` → `Promise<ProjectDeployConfig>`; `ConfigSyncSmoke = { durability_model, workers_dev_post_go_live, smoke_target, observed_at }`.
- `EMDASH_LIVENESS_TIMEOUT_MS` (120000), `EMDASH_LIVENESS_ATTEMPTS` (2).
- `BringUpDependencies` includes `fetch?: typeof globalThis.fetch` and `accessHeaders?: Record<string, string>`.

The `config` variable in `runLaunch` is the launch input deploy.yaml — it does NOT carry `go_live`/liveness routes that prep wrote. For the smoke write re-read `deployConfigPath` with `parseYamlFile` + `validateDeployConfig` (both already in file), then pass that config into `persistConfigSyncSmoke`. For `liveness_routes`, the launch input config is the source of truth — `config.worker.liveness_routes` is correct.

`cliMain`'s `real` deps: add `checkLiveness: checkLivenessReal` is unnecessary — `deps.checkLiveness ?? checkLiveness` resolves the import. Leave cliMain unchanged except the `runBringUp` wrapper signature (it forwards `bringDeps` — the widened `BringUpDependencies` type flows through unchanged).

## 5. Do-not, reasons and exceptions

- Do not wrap the liveness DeployHalt in CodedError or try/catch: criterion 4 requires the coded product failure to propagate.
- Do not add a `runSetupReadiness` dep: setup readiness stays inside bring-up (plan D4); threading `fetch: fetchImpl` is all launch-core owes it.
- Do not gate-close when liveness failed — the throw already prevents it; adding a guard duplicates the invariant.
- Do not change `expectedProbes`, claim, or import code.
- Do not write or edit tests: the planned tests are A's; a wrong expectation is a mismatch return to A.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Restated: scope and interface changes come back to A, not into the diff.

## 6. Ordered steps

1. Imports: `checkLiveness`, `persistConfigSyncSmoke`, `EMDASH_LIVENESS_TIMEOUT_MS`, `EMDASH_LIVENESS_ATTEMPTS` from deploy-core (value import; `BringUpDependencies` type already imported).
2. `LaunchDeps`: add `checkLiveness?: typeof checkLiveness`; widen `runBringUp` second arg to `BringUpDependencies`.
3. `LaunchJson`: add `liveness?: { url: string; status_code: number; at: string }`.
4. `runLaunch`: pass `fetch: fetchImpl` into the runBringUp deps; insert the post-import liveness + launchJson.liveness + config_sync_smoke block between the import write and `deps.closeGate`.
5. `cliMain`: verify the `runBringUp` wrapper still compiles (forwards `bringDeps`); adjust the inline type if needed.
6. Run the targeted tests (section 7).

Advisory size: 1 file, ~5 edits, under 25 turns.

## 7. Commands

First run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worker worktree.

- `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — whole file (all launch sequencing including recovery tests)
- `bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` — sibling launch file touched by shared helpers

Keep output via `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Done when the whole launch-sequence file is green, launch-preflight is green, and the file type-checks within the repo's normal check (`bun run framework:verify:cheap` is too broad — use `bunx tsc` scoped or the skill's typecheck convention if present; otherwise note it in limitations). Commit `feat(fresh-bringup): post-import content liveness and config-sync smoke in launch`.

Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
