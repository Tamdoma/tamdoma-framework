# Worker brief U1 — deploy-core wiring + sensors primitives

Worktree: /home/ivan/.akrogon/worktrees/framework/fresh-bringup-u1
Leaf: fresh-bringup, unit U1 of plan.md (decisions D1, D2, D4, and the deploy-core side of D3/D5).

## 1. Goal

Make EmDash `bring_up` provision missing Builds ids (`#236`) and harden its two fetch sensors (`#237`), per plan decisions D1, D2, D4, plus the deploy-core side of D3 (evidence) and D5 (exports).

## 2. Acceptance criteria

1. With `builds: {}`, `runEmdashBringUp` calls `client.connectRepository(config)` and `client.createBuildTrigger(production input)` exactly once each, persists both ids via `persistBuildResource`, creates no preview trigger and requires no `build_token` pre-recorded (uses `firstBuildToken`). With recorded ids none of those calls run (rerun).
2. Trigger creation happens inside bring-up after `connectRepository`; a caller that never invokes `runBringUp` (gate proof failed upstream) leaves no trigger — covered by the launch-level test, nothing extra here.
3. `checkLiveness` calls fetch with `redirect: "manual"`; any 3xx halts `LIVENESS_HTTP_ERROR`. Optional `fetch` in `LivenessOptions` is honored.
4. `assertEmdashSetupReachable` fetches `/_emdash/admin/setup` with `redirect: "manual"` and the deps-supplied fetch (`BringUpDependencies.fetch`); a 302 halts `EMDASH_ENTRY_PROOF_FAILED`.
5. `runEmdashBringUp` no longer calls `checkLiveness` or `persistConfigSyncSmoke`; evidence `liveness_check` is `{ skipped: true, reason: "emdash_launch_post_import" }` and validates against `deploy-log.schema.json`.
6. deploy-core exports `persistConfigSyncSmoke`, `EMDASH_LIVENESS_TIMEOUT_MS`, `EMDASH_LIVENESS_ATTEMPTS` for U2's launch-core consumer.

The planned tests already exist on this branch and are currently red — your code makes them pass:
- `deploy-core.test.ts` "fresh emdash bring-up provisions one repo connection and one production trigger, and a rerun creates neither"
- `deploy-core.test.ts` "checkLiveness sends redirect manual and halts on a 302 liveness response"
- `deploy-core.test.ts` "emdash bring-up setup readiness uses redirect manual with access headers and a 302 halts EMDASH_ENTRY_PROOF_FAILED"

Do not weaken them to pass. A wrong expectation is a mismatch back to A, not a test edit.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runEmdashBringUp` ~L2960-3120, `auditEmdashTriggers` ~L2889, `persistBuildResource` ~L988, `firstBuildToken` ~L982, `persistConfigSyncSmoke` ~L1013, `checkLiveness` ~L1102, `assertEmdashSetupReachable` ~L2933, static wiring to copy ~L3175-3215, `BringUpDependencies` ~L2736.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `connectRepository` :209, `createBuildTrigger` :282, `BuildTriggerInput` :48.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — emdash stub harness ~L5851-6040, new tests at the `fresh bring-up wiring and sensors` describe.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Files owned by this unit:
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- nothing else (no test edits, no cf-rest edits unless the interface proves needed — mismatch if so)

Changes:
1. `LivenessOptions` gains `fetch?: typeof globalThis.fetch`; `checkLiveness` uses `opts.fetch ?? fetch` with `redirect: "manual"`.
2. `BringUpDependencies` gains `fetch?: typeof globalThis.fetch`.
3. `assertEmdashSetupReachable` uses `deps.fetch ?? fetch` (thread the deps fetch in — change its signature to accept the resolved fetch impl) and passes `redirect: "manual"`. Keep halt code `EMDASH_ENTRY_PROOF_FAILED`.
4. In `runEmdashBringUp` replace the `repo_connection_uuid` `INVALID_CONFIG` halt with: `config.builds.repo_connection_uuid ?? await client.connectRepository(config)`; persist when newly created (`persistBuildResource`). Resolve `buildTokenUuid` via `firstBuildToken(client, account.resolved_build_token_uuid ?? config.builds.build_token_uuid ?? null)` and persist when new. Resolve `productionTriggerUuid` via `config.builds.production_trigger_uuid ?? await client.createBuildTrigger({ external_script_id: workerTag, repo_connection_uuid, build_token_uuid, trigger_name: "Deploy production", build_command: config.worker.build_command, deploy_command: "npx wrangler deploy", root_directory: config.worker.repo_subdirectory, branch_includes: [config.worker.production_branch], branch_excludes: [], path_includes: ["*"], path_excludes: [] })`; persist when new.
5. `auditEmdashTriggers` must not halt on absent production uuid: change it to take the resolved production uuid (parameter) and keep only the preview-delete behavior. No preview trigger is ever created for emdash.
6. Remove the `checkLiveness` + `persistConfigSyncSmoke` block from `runEmdashBringUp`; emit `liveness_check: { skipped: true, reason: "emdash_launch_post_import" }`; keep `emdash_site_url`/`EMDASH_SITE_URL` evidence fields unchanged. `assertEmdashSetupReachable` stays where it is (after deploy, still inside bring-up).
7. Export `persistConfigSyncSmoke`, `EMDASH_LIVENESS_TIMEOUT_MS`, `EMDASH_LIVENESS_ATTEMPTS` (add `export` keyword).
8. `recovery` fields: keep `recovery.repo_connection_uuid`, `recovery.production_trigger_uuid`, `recovery.build_token_uuid` populated with resolved values as today (add `recovery.build_token_uuid` — the emdash path currently doesn't set it; set it for parity).

## 5. Do-not, reasons and exceptions

- Do not create a preview trigger: brief says explicitly none, and a preview trigger would serve unclaimed setup. Exception: none.
- Do not create the trigger before Access is proven — your code runs inside `runBringUp`, which launch calls only after `deps.proveGate`; moving connection/trigger earlier (before worker tag or before the commit) is the rejected alternative. Exception: the trigger still needs `workerTag`, so it cannot precede `listWorkerScripts`.
- Do not add enable/disable trigger calls: design says created after gate proof, not disabled-then-enabled.
- Do not edit tests: planned tests are A's. A red planned test when your code is correct is a mismatch return.
- Do not touch `launch-core.ts`: U2 owns it. If `runBringUp`'s second-arg type needs `fetch`, it already has `BringUpDependencies` — extend that interface, do not create a new param bag.
- Do not change `liveness_routes` semantics or default.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Restated: scope and interface changes come back to A, not into the diff.

## 6. Ordered steps

1. `LivenessOptions.fetch` + `redirect: "manual"` in `checkLiveness` (criterion 3).
2. `BringUpDependencies.fetch`; thread into `assertEmdashSetupReachable` with `redirect: "manual"` (criterion 3).
3. Exports: `persistConfigSyncSmoke`, `EMDASH_LIVENESS_TIMEOUT_MS`, `EMDASH_LIVENESS_ATTEMPTS`.
4. Wiring: connection, build token, production trigger provisioning + persistence in `runEmdashBringUp`; `auditEmdashTriggers` signature change (criterion 1).
5. Remove bring-up liveness + smoke write; skipped evidence (criterion 4).
6. `recovery.build_token_uuid`.
7. Run the three planned tests (section 7) — all must go green; also run the two neighboring emdash bring-up tests that cover the recorded-ids rerun path.

Advisory size: 1 file, ~6 focused edits, under 30 turns.

## 7. Commands

Targeted (run via `akrogon run-check --name <label> -- <cmd>`):
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fresh bring-up"` — the three new criterion tests
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "emdash bring_up"` — the whole emdash bring-up describe (rerun/dry-run/regression coverage)
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "liveness"` — checkLiveness consumers

First run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worker worktree before tests.

## 8. Done-when, evidence and report

Done when the three new tests pass, the wider emdash bring-up and liveness test sets pass, and `bun run hooks:typecheck` (or the deploy-core typecheck the repo uses — run `bunx tsc -p tsconfig.json --noEmit` scoped if a narrower script exists; check package.json scripts) reports no new errors on your file. Commit with message `feat(fresh-bringup): emdash bring-up provisions builds wiring and hardens sensors`.

Report back to A with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
