# Implementation report: prep-registry-check

## Changes

| Commit | Files | Reason |
|---|---|---|
| `370c09eff` | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | Planned criterion tests, committed red first: `fixtureRegistry()` typed helper feeding `writeFixtureRegistry`, plus six tests (D6). `Test-Change` trailer carried. |
| `e5b584390` | `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` | D1 typed `readRegistry` (ENOENT/`YAMLException`/schema → `INVALID_CONFIG` `"validation/preflight"` with `registry_path`, schema case adds `validation_errors`), dead `readYaml` removed; D3 `runPrep` registry read + `account_label` lookup + `workers_dev_url` host vs `<worker.name>.<workers_dev_subdomain>.workers.dev` after the join dispatch and before any write; D4 `writeDone` removes `DEPLOY_ERROR_NAME` beside the log, ENOENT-tolerant. |

Serial-solo run (plan's single wave of one unit). No workers, no worktrees beyond the leaf.

## Base / head

- Base (`AKROGON_BASE`): `7190ac4b681c13d86036d33056f646adc3eabf22`
- Head: `e5b5843908e0c26b423e79f985f00c3282162e52`
- Refresh: fetched origin, rebase onto `origin/main` was a no-op (branch already on tip). Base unchanged; no refresh moved the branch.

## Criterion proofs (all green on head `e5b584390`, seconds each)

| Criterion | Command | Result | Receipt |
|---|---|---|---|
| 1 missing/invalid-YAML/missing-subdomain/missing-label registry → typed halt + error file + no writes | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "deploy registry"` | 3 pass / 0 fail | `check c1-prep-registry: 0` `implementation/check-c1-prep-registry-1792131706233-174931.log` |
| 2 `workers_dev_url` host mismatch halts naming both hosts; match succeeds | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "workers_dev_url"` | 1 pass / 0 fail | `check c2-workers-dev-url: 0` `implementation/check-c2-workers-dev-url-1792131711396-177252.log` |
| 3 bring-up schema-broken registry → `INVALID_CONFIG` in `validation/preflight`, error file replaced | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "schema-broken registry"` | 1 pass / 0 fail | `check c3-bringup-registry: 0` `implementation/check-c3-bringup-registry-1792131711877-177582.log` |
| 4 successful prep removes a stale `workers-deploy-error.json` | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "clears the error file"` | 1 pass / 0 fail | `check c4-stale-error-cleared: 0` `implementation/check-c4-stale-error-cleared-1792131712346-177931.log` |

Base-red evidence for each criterion is recorded in `plan.md` §Base-revision red evidence (runs `check c1-prep-registry: 1`, `c2: 1`, `c3: 1`, `c4: 1` on `7190ac4b6`).

## Checks

- Full file regression: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → 323 pass / 0 fail, 79.07s wall. `check deploy-core-full: 0` `implementation/check-deploy-core-full-1792131797042-180724.log`
- Typecheck of touched source: `bun run test:migrate-deploy-workers:typecheck` → 0. `check typecheck-deploy-core: 0` `implementation/check-typecheck-deploy-core-1792131804619-226303.log`
- `akrogon verify` on committed head: `verify leaf e5b5843908e0c26b423e79f985f00c3282162e52: green` (receipt `check-cheap-1792131928576-297314.log`; cheap stage covers typecheck/lint/suite shells).

## Known limitations / unverified

- Unparseable `workers_dev_url` halts via `observed_host: ""` mismatch (covered by the same code path as host mismatch; no separate test, consistent with plan D3).
- Docs unchanged by design decision D5 (dispatch docs already name the derived path).

## Operator blockers

None. `akrogon status` reported no `Missing:` env lines; fixture credential envs are set by `beforeEach`.

## check.fix — merge rejection repair (2026-10-16)

Rejected merge attempt `6b0c892b-dfaf-4fbb-bbe1-8444bb60d442`:
- Recorded command: `akrogon verify --attempt 6b0c892b-...` → `verify merge 61a26911ca56e6f72fbbc80ecc035d8e2bbfaf8c: red`
- Rejected run: base `6badb4648`, head `61a26911c`
- Reproducing command (narrowest red on the rejected head): `bun test --timeout=60000 ./.claude/hooks/tests/csp-spine.test.ts -t "ships the built _headers"` — red on `a78b8114e` (citation-only commit over `61a26911c`), both stage-5 tests fail `INVALID_CONFIG: deploy accounts registry is missing`. `check checkfix-csp-spine-red: 1 implementation/check-checkfix-csp-spine-red-1792132408935-725092.log`

Repair: `runSpinePrep` now writes a schema-valid `deploy-accounts.yaml` (label `primary`, subdomain `tamdoma`) at the spec path `joinRegistryPath(project_config_path)` resolves to — commit `c0e076395`, `Test-Change` trailer citing this leaf's new runPrep prerequisite.

Rerun on repaired head `c0e076395` (base `6badb4648`): same command green, 2 pass / 0 fail. `check checkfix-csp-spine-green: 0 implementation/check-checkfix-csp-spine-green-1792132428292-734495.log`
- Full-file rerun on `c0e076395` (the rejected run's failing test file): `bun test --timeout=120000 ./.claude/hooks/tests/csp-spine.test.ts` → 20 pass / 0 fail. `check checkfix-csp-spine-full: 0 implementation/check-checkfix-csp-spine-full-1792132542612-792777.log`
- Criterion proofs rerun on `c0e076395` (rebase changed `deploy-core.ts`): all four green — `checkfix-proof-deploy registry: 0`, `checkfix-proof-workers_dev_url: 0`, `checkfix-proof-schema-broken registry: 0`, `checkfix-proof-clears the error file: 0` (logs under `implementation/`).
- `akrogon verify` on committed head: `verify leaf c0e076395a21be600c6198ee3d5f49723b311474: green` (receipt `check-cheap-1792132525050-767514.log`).
- Refresh after repair: fetched, rebase no-op; branch already on `origin/main` tip. Handed-off base `6badb4648`, head `c0e076395`; prior reviewed base `7190ac4b6`, prior reviewed head `e5b584390`.

## check.fix round 2 — F2 satellite-network fixture (2026-10-16)

Rejected merge attempt `4aa6cc04-3483-481e-9ed5-25a9b6f6fcdc`: `verify merge c0e076395a21be600c6198ee3d5f49723b311474: red`; rejected run base/head `6badb4648`/`c0e076395`; nested failure `test:satellite-fixture-network` → `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` → `STEP_FAIL per-site-deploy-preflight: INVALID_CONFIG: deploy accounts registry is missing`.

- Reproducer: `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`. Red on the rejected tree (repair stashed): same `STEP_FAIL` line. `check checkfix-f2-red: 1 implementation/check-checkfix-f2-red-1792133284726-1531345.log`
- Repair `537e3b289`: `execDeployPrep` writes a schema-valid `deploy-accounts.yaml` (`label cf-fixture-a`, `workers_dev_subdomain: fixture`) at `join(ctx.runRoot,'seo','satellite-network','shared','infrastructure','deploy-accounts.yaml')` — the path `joinRegistryPath` derives from `seo/satellite-network/<NET>/<site>/09-deploy/project-config.yaml` (specRoot = 4 dirnames up). `Test-Change` trailer carried.
- Repair `5671429be` (sweep follow-through): `live-worker-proof.ts`'s `emitDeployConfig` had the identical defect (real `runPrep`, no registry) on a manual proof path nothing automated runs; same repair under its scratch `.spec`. `Test-Change` trailer carried.
- Green on repaired head `5671429be` (base `6badb4648`): `check checkfix-f2-green: 0 implementation/check-checkfix-f2-green-1792133295343-1535172.log` — `per-site-deploy-preflight` passes (`prep x4`), both runs `ok`, determinism 356/356.

### Why F1's repair missed F2 (same mechanism)

F1's reproducer (`csp-spine.test.ts`) exercised only hooks-suite callers; I searched `bun test` surfaces under `dev-cf-workers-deploy/test/` and `.claude/hooks/tests/` but not script runners outside bun:test. This pass grepped every real `runPrep`/`run-prep.ts` invocation:

- `.claude/hooks/tests/csp-spine.test.ts` — repaired (round 1)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:551` — F2, repaired
- `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts:171` — manual proof, repaired
- `.claude/skills/dev-build-emdash/scripts/end-offer.ts:519` — join prep (`offer_slug` set): dispatch returns `runJoinPrep` before the standalone check; unaffected
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts:929` — real launch on a real registry; `runLaunchPreflight` already validates registry + `account_label`, and `workers_dev_url` is emitted by the same config prep reads; unaffected
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts`, `subroutines/prep/*/index.ts` — production entry/dispatch; real projects carry the registry
- `.claude/skills/dev-build-emdash/test/*`, `write-satellite-content/test/*`, `capture-website.ts` — stubbed/replayed `runPrep` or unrelated local function names; never reach `deploy-core.runPrep`
- `dev-cf-workers-setup/test/setup-core.test.ts` — asserts the *emitted* handoff fields, never invokes `runPrep`
- `offer-hub.ts:123`, `validate-handoff-schema.test.ts` — written evidence/schema fixtures, no `runPrep` call

### Final evidence on `5671429be`

- Reproducer green (above), criterion proofs green (round-1 receipts, product and criterion-test inputs unchanged since: only fixture files changed this round — recorded as kept green), `akrogon verify` green: `verify leaf 5671429be0a03df9598f45cb41ac457c652f42c0: green` (`check-cheap-1792133363937-1565047.log`)
