# Plan: emdash-deploy-profile

Direct synthesis. `debate: no` in state.yaml, no positions or rebuttals exist. Plan built from brief.md, design.md, and live checkout only.

## Brief vs design conflicts

C1: brief criterion 5 says the D1, R2 and KV IDs persist in `worker.emdash.resources`. Design resources shape is `d1_database_id`, `session_kv_id`, `worker_tag` with no R2 id. R2 buckets are identified by name, there is no separate id. Design wins. Persist D1 id plus KV id plus tag. Prove R2 by name read-back. Noted for review.

C2: design says `data/wrangler-version.txt` stays unchanged at 4.54.0 and also says static projects install wrangler 4.143.1 from pattern-package.json while the runner spawns the project-local binary and preflight asserts the version. Jointly unsatisfiable: static bring_up would halt on version mismatch. Resolution: update `data/wrangler-version.txt` content to 4.143.1. Static assert code still reads that file, so the code path is unchanged and only the pinned value moves. This honors the Taken intent of one exact tested version run from the project. Noted for review. Risk: static pin moves down from 4.54.0 to 4.143.1.

C3: design flow step 2.2 and brief criterion 5 require reads on D1, R2, Access apps and Access service tokens, but the design cf-rest method list omits all four. Resolution: add `listD1Databases`, `listR2Buckets`, `listAccessApps`, `listAccessServiceTokens`. The flow and criteria win over the method list. Noted for review.

C4: design omits `deploy-handoff.schema.json`, `deploy-log.schema.json` and `deploy-error.schema.json`, but all three are forced. Prep is the only project-config producer, so emdash prep inputs need a handoff channel. The log schema rejects unknown evidence fields and requires fields emdash cannot produce. The error schema enums halt codes. Resolution: extend all three as specified below. Noted for review.

C5: design says the preflight unit fixture is the deploy-runtime S11 captured subscriptions response. No S11 capture exists in the repo (grep over `issues/` and `.claude/` finds no `workers_paid`, `prod_stream` or `/subscriptions` fixture). Resolution: hand-shape fixtures from the design field rules and reconcile against the live capture during criterion 5. Noted for review.

C6 (2026-09-30, live starter probe): the real adapter output contradicts three synthesis shapes. Receipt `configPath` is relative to `.wrangler/deploy/`, not the project root. Dist `main` is `entry.mjs` relative to `dist/server/`, and the adapter always overwrites project `main`, so the renderer hardcodes kit-fixed `./src/worker.ts` instead of taking `main` input. Real wrangler placement is `{mode: smart}`, not one of region, host or hostname. Design intent (placement near D1, entry proof) is kept, shapes follow the adapter. Checker, renderers, both placement schemas, contracts, deploy-core call sites, fixtures, tests and the four placement doc lines were updated, with the real adapter receipt plus dist config plus dry-run tail recorded as fixtures. Noted for review.

C7 (2026-09-30, live API probe): the Builds API exposes no trigger list or read (GET list, GET single and path variants all 404), while DELETE works. The audit was redesigned to delete the persisted preview trigger uuid and trust the persisted production trigger, proven behaviorally by the successful first build. `listWorkerTriggers` was removed from `CfRestClient` with its tests. R2 list nests under `result.buckets` and sender subdomains use the `name` field, both fixed with fail-first tests. Sender zone lookup strips subdomain labels to the apex. Settings carry vars as `plain_text` bindings, adapted after the bring_up deploy observes the shape. Noted for review.

## Read-first

Read in this order before editing:

1. `docs/reference-index.md` - grounding index top file
2. `.claude/skills/AREA.md` - skill commands and patterns
3. `learnings/LESSONS.md` - plus history for this leaf:
   - `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` - bun test needs ./ prefix
   - `learnings/history/2026-09-18-real-subprocess-spawn-capture.md` - capture real Bun.spawn at module top
   - `learnings/history/2026-09-18-as-unknown-cast-test-fixtures.md` - typed fixtures or satisfies, never as-unknown
   - `learnings/history/2026-09-26-bun-test-shared-process-ordering.md` - isolate run is authoritative
   - `learnings/history/2026-09-13-fixture-shim-chmod-path-spawn.md` - shim needs chmod 0755
   - `learnings/history/2026-09-26-doc-gate-misses-second-changed-claim.md` - grep every claim on changed surfaces
   - `learnings/history/2026-09-18-plan-named-fixture-sibling-file.md` - each named fixture file must hold its cases
   - `learnings/history/2026-09-29-last-leaf-integration-serial-defects.md` - share one function between writer and checker, record real output as fixture
4. `issues/open/emdash-cms/emdash-runtime/emdash-deploy-profile/brief.md`
5. `issues/open/emdash-cms/emdash-runtime/emdash-deploy-profile/design.md`
6. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - runPrep l.1161, runBringUp l.1519, runGoLive l.1789, runner call sites l.1530 and l.1881, requiredWranglerVersion l.115, owned projection l.263, GoLiveDependencies l.1045
7. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - ProjectDeployConfig, owned regions, evidence shapes
8. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` - request helper and failure mapping
9. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` - current PATH spawn, version assert
10. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - HALT_CODES list
11. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` - resolveAccount pattern
12. `.claude/skills/_shared/libraries/cf-transport/index.ts` - CfTransportError kinds, status, 403 and api_error paths
13. `.claude/skills/_shared/libraries/secret-env/index.ts` - readSecret registers values for redaction
14. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - v4.0.0 worker shape
15. `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` - prep variant with unevaluatedProperties false
16. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` - strict evidence variants plus skipped unions
17. `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - error_code enum
18. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - createFixture l.734, installLiveBringUpStubs l.538, createRollbackClient l.480, reviewBuildClient l.755, spawn stubs keyed on args
19. `.claude/skills/dev-cf-workers-deploy/SKILL.md` - prep inputs, invariants, validation checklist
20. `.claude/skills/dev-build-astro/kit/pattern-package.json` - no wrangler today

## Decisions

D1: `project-deploy.schema.json` gains optional `worker.runtime` enum `static|emdash` where absent means static, plus `worker.emdash`. An `allOf` conditional requires `worker.emdash` when `worker.runtime` is `emdash`, so the schema rejects emdash without the block. Emdash fields per design: `d1_database_name`, `media_bucket_name`, `session_kv_title`, `placement`, `site_url`, `bun_version`, `alert_inbox`, optional `resources`. Placement is exactly one of `region`, `host`, `hostname` via `anyOf` plus `maxProperties: 1`. Resources holds optional `d1_database_id`, `session_kv_id`, `worker_tag`, all optional so a crash mid-allocation leaves valid partial state and the renderer gates on presence. No R2 id per C1. `_schema_version` stays `4.0.0`. `contracts.ts` mirrors the types.

D2: prep handoff gains three optional flat keys matching existing style: `runtime`, `emdash_placement`, `emdash_alert_inbox`. Added identically to `deploy-handoff.schema.json` prep variant, `PrepHandoff` inputs type, and four manifests (`SKILL.md`, `preflight.md`, `emit-deploy-config.md`, `resolve-deploy-target.md`), since routed subroutines replace the skill manifest and all four must stay in sync. Resource names derive from worker name: D1 `<worker>-emdash`, bucket `<worker>-emdash-media`, KV title `<worker>-emdash-session`. No name inputs per YAGNI, derivation is deterministic across reruns. `site_url` equals handoff `workers_dev_url` with trailing slash stripped, so prep reads no registry. `bun_version` comes from `packageManager` field `bun@V` when present else running `bun --version`, and halts `INVALID_CONFIG` when both exist and differ. Missing placement or inbox with `runtime: emdash` halts `INVALID_CONFIG` naming the key.

D3: emdash `runPrep` asserts `src/worker.ts` exists and halts `EMDASH_ENTRY_PROOF_FAILED` when missing. It keeps `assertAstroBuildScript` since the kit builds with astro. It skips `detectAllNoindexDist`, `assertSitemapFinalizerPair`, the `_headers` write, and `installReviewWrapper`. It renders no config and runs no build. It stamps `artifact_authority` without `finalizer_contract_version`, mirroring the all-noindex shape since emdash has no finalizer. It carries preserved `emdash_resources`. Evidence omits `wrangler_config_path` and sets `forbidden_routing_keys_present` to `[]`.

D4: `PROJECT_DEPLOY_OWNED_REGIONS` gains `emdash_resources` at path `["worker","emdash","resources"]`, presence optional, owner and writer `bring_up`, so prep reruns keep the IDs through the existing projection reader with no reader change.

D5: new `scripts/libraries/emdash-profile.ts` holds the leaf logic. `EMDASH_REQUIRED_BINDINGS` lists DB, MEDIA, SESSION, IMAGES, EMAIL. `EMDASH_DRILL_BINDINGS` is that list without EMAIL. `renderEmdashWranglerConfig` takes name, `main`, compatibility date, D1 name and id, media bucket, KV id, placement, site URL, crons, workers_dev flag and routes, and always emits `send_email: [{name: "EMAIL"}]`. The `main` input is the kit-defined built entry path, project-relative. Its fixture value comes from the live run since the exact adapter output path is kit-defined. `renderEmdashDrillConfig` shares the binding builders, emits drill bindings, no `send_email`, crons `[]`, `workers_dev: true`. Both renderers halt `INVALID_CONFIG` when a resource id is missing. `assertEmdashDeployedConfig(projectRoot, requiredBindings)` reads `.wrangler/deploy/config.json`, requires `configPath` to resolve to `dist/server/wrangler.json`, requires that config `main` to resolve to an existing file, requires `src/worker.ts` to exist, and requires every listed binding present with a non-empty id or name. It returns `EmdashEntryProof`. `resolveEmdashAccount(registry, config)` returns sender domain value plus worker secret env names and halts `EMDASH_SENDER_DOMAIN_INVALID` on empty sender. `runEmdashPreflight(client, account, projectRoot)` is exported by that name and runs checks 1 to 6. Pure helpers `toPermissionHalt`, `translateAllocationFailure`, `assertNoSiteUrlRefusal` and `parseDryRunGzipSize` carry the halt shaping and parsing for unit tests.

D6: preflight follows design flow step 2. Paid-plan match is literal: Workers Paid is an entry with `rate_plan.id == "workers_paid"` and `state == "Paid"`, Images Paid is an entry with `product.name == "prod_stream"`, `rate_plan.id` starting with `images_` and `state == "Paid"`, else halt `EMDASH_PLAN_MISSING` naming the plan. Each surface read is wrapped so a `DeployHalt` with context status 401 or 403, or a message matching Cloudflare code 10000, becomes `EMDASH_TOKEN_PERMISSION_MISSING` naming the required permission. Other failures rethrow untouched. Wrangler version check calls `assertWranglerVersion` with the emdash pin and project root. Evidence records D1 count plus this worker trigger count. No account-wide cron scan: Workers Paid is a hard halt so free limits cannot bind.

D7: `createWranglerRunner(account, dryRun, projectRoot)` spawns `<projectRoot>/node_modules/.bin/wrangler` with `cwd` set to the project root and the same three env names. The existence pre-check runs on the spawn path only, so dry runs never touch the filesystem for wrangler and existing dry-run tests are unaffected, while any real spawn is preceded by the check per criterion 4. Missing binary halts `WRANGLER_NOT_INSTALLED`. `secretPut(name, envName)` reads via `readSecret` so the value registers for redaction, sends it on stdin, and records args without the value. `exportToFile(args, outputPath)` writes raw stdout to the file and records the fixed placeholder `[d1 export output discarded]` for stdout and stderr. `assertWranglerVersion(expected, projectRoot)` uses the project-local binary. `requiredWranglerVersion(runtime)` reads the per-profile pin file. `data/wrangler-version.txt` content becomes 4.143.1 per C2. Both existing call sites pass the handoff project root and the config runtime.

D8: `cf-rest.ts` gains twelve methods: `setTriggerBuildVariables`, `listWorkerTriggers`, `deleteBuildTrigger`, `listD1Databases`, `listR2Buckets`, `listKvNamespaces`, `listAccessApps`, `listAccessServiceTokens`, `workerSettings`, `zoneByName`, `listEmailSendingSubdomains`, `accountSubscriptions`. The middle four of the read group are the C3 additions forced by flow and criteria. `setTriggerBuildEnvironment` delegates to `setTriggerBuildVariables` with SITE only. `setTriggerBuildVariables` sends one PATCH with the nested value shape then GETs the same path and returns the read-back. `workerSettings` returns vars plus bindings so one call serves the SITE_URL read-back and the EMAIL binding proof. Each method gets a dry-run shaped result. Response shapes are hand-shaped from the design field rules and reconciled against live captures in criterion 5 per C5.

D9: `runBringUp(handoffPath, deps = {})` where deps carries optional `accessHeaders`, `createCfRestClient`, `commitExactFiles`, `pushProductionBranch` and `verifyRemoteProductionCommit`, defaulting to the real implementations. The L8 literal call `runBringUp(handoffPath, {accessHeaders})` stays valid. Static behavior is unchanged except the runner binary path. The emdash path runs preflight, then allocation with read-back and persist before first render, then render, then local build by spawning the parsed `build_command` with cwd at project root, then entry proof, then dry-run size check parsed from `wrangler deploy --dry-run --outdir <tmp>` output with a 10 MiB gzip cap, then `wrangler deploy` with no `--config`, then one `secretPut` per secret env, then commit plus push plus remote-verify of `wrangler.jsonc`. Trigger audit requires exactly one trigger whose deploy command equals `npx wrangler deploy` and deletes every other trigger. Build vars go in one PATCH plus GET read-back. Non-success terminal build halts `EMDASH_BUILD_FAILED`, poll timeout stays `BUILD_POLL_FAILED`. Missing EMAIL binding post-deploy halts `EMDASH_ENTRY_PROOF_FAILED`. Liveness sends access headers on every request with first-response options. Setup page must not contain the siteUrl refusal. Evidence uses sitemap skipped reason `emdash_profile`, omits `preview_trigger_uuid`, sets `preview_trigger_removed: true`, and embeds entry proof plus preflight. Headers never enter handoff, evidence or logs. `checkLiveness` gains optional `{headers, timeoutMs, attempts}` and emdash passes headers with 120s timeout and 2 attempts.

D10: emdash `runGoLive` keeps DNS preview, snapshot, delete, rollback, canonical redirect and DoH readiness untouched. It replaces only the attach slot: render canonical config with site URL, routes and workers_dev per policy, then commit plus push plus poll Builds, in the existing delete-before-attach order, so snapshot then delete then render plus push plus poll. SITE_URL read-back retries up to 180s then halts `EMDASH_SITE_URL_MISMATCH`. Review-off is skipped automatically since emdash prep never sets review mode. Custom domain results record `declared_in_wrangler_config`. Evidence records `emdash_site_url`. `shouldRestoreAfter` also restores on `EMDASH_BUILD_FAILED`, `SOURCE_COMMIT_FAILED`, `GITHUB_PUSH_FAILED` and `REMOTE_COMMIT_MISMATCH` since DNS is deleted before the push plus build. Durability model stays `config_declared`, the branch key is runtime.

D11: `deploy-log.schema.json` makes prep `wrangler_config_path` optional and bring_up `preview_trigger_uuid` optional, adds optional bring_up keys `emdash_resources`, `emdash_secret_names`, `emdash_bun_version`, `preview_trigger_removed`, `first_response_seconds`, `emdash_entry_proof`, `emdash_preflight`, and adds optional go-live `emdash_site_url`. Evidence version consts stay since all additions are optional. `deploy-error.schema.json` `error_code` enum gains the nine new codes with version staying 1.2.0 since the change is additive. Emdash sitemap verification uses the existing skipped union with reason `emdash_profile`, no `$defs` change.

D12: halt-code map. New codes: entry proof failures including missing `src/worker.ts` at prep use `EMDASH_ENTRY_PROOF_FAILED`. Missing paid plan uses `EMDASH_PLAN_MISSING`. Permission failures use `EMDASH_TOKEN_PERMISSION_MISSING`. Sender empty or not enabled uses `EMDASH_SENDER_DOMAIN_INVALID`. Empty secret values use `EMDASH_SECRET_ENV_MISSING`. Allocation failures use `EMDASH_RESOURCE_CREATE_FAILED` with 10000 translation to permission missing. Local build failure, size over budget and terminal build non-success use `EMDASH_BUILD_FAILED`. SITE_URL mismatch or read-back timeout uses `EMDASH_SITE_URL_MISMATCH`. Missing project-local binary uses `WRANGLER_NOT_INSTALLED`. Reused codes: missing resource id at render, shape violations, bun mismatch and missing prep inputs use `INVALID_CONFIG`. Trigger audit no-match or ambiguous match uses existing `BUILDS_TRIGGER_FAILED`. Missing worker tag uses existing `WORKER_ESTABLISH_FAILED`. Poll timeout uses existing `BUILD_POLL_FAILED`. Size and local-build mapping to `EMDASH_BUILD_FAILED` and audit mapping to `BUILDS_TRIGGER_FAILED` are synthesis resolutions since design names no code for them.

D13: tests split by typecheck surface. `test/emdash-profile.test.ts` covers only `emdash-profile.ts`, `wrangler-runner.ts` and new `cf-rest.ts` methods via fetch stubs, and imports no `deploy-core`, keeping the typechecked program small. `test/deploy-core.test.ts` covers prep branches, byte-identical static renders, runner spawn path plus cwd plus missing binary plus secret plus export, pattern-package equality, pin-file equality, registry and template names, hermetic emdash bring_up ordering via injected deps, and the emdash go-live path. Static baselines are recorded from current code into `test/fixtures/static-baseline/` before any edit, and both runtime-absent and runtime-static prep must reproduce them byte-equal. New committed fixtures live under `test/fixtures/emdash-project/` and each test copies them into a temp root, following the `materializeArtifactAuthorityProject` precedent. `createFixture` installs an executable `node_modules/.bin/wrangler` shim with mode 0755. Fixtures use typed shapes or `satisfies`, never `as unknown` casts. The real `Bun.spawn` is captured at module top before stubbing. New `CfRestClient` methods get throwing stubs in `createRollbackClient` so unexpected calls fail fast with a clear message.

D14: `package.json` `test:cf-workers-deploy` becomes `bun test ./.claude/skills/dev-cf-workers-deploy/test/` with the `./` prefix so bun treats it as a path and runs both test files. `skills:typecheck` appends `emdash-profile.ts` and `emdash-profile.test.ts`. `pattern-package.json` gains `devDependencies.wrangler` 4.143.1. `data/wrangler-emdash-version.txt` is created with 4.143.1. `SKILL.md` and `preflight.md` document runtime inputs, emdash behavior, halt codes and per-profile pins. One-line profile-scope qualifiers go into `emit-deploy-config.md`, `resolve-deploy-target.md`, `builds-wiring.md`, `bring-up.md` and `kit/quickref.md` so no stale static-only claim stands. `data/emdash-env.template` is created per design and preflight halt messages point at it. The operator appends it to the root env example file after merge, which is outside this leaf.

D15: live runs use the TAMDOMA label. Criterion 5 procedure is static prep plus static bring_up on an all-noindex minimal starter first, which establishes the existing Worker plus triggers, then emdash prep plus emdash bring_up rerun through `run-bring-up.ts`. Scripts needing env run as `bun --env-file=<authoritative checkout .env>`. The run records the subscriptions capture, `.wrangler/deploy/config.json`, `dist/server/wrangler.json` and a dry-run output sample as fixtures with date and capture command, and reconciles hand-shaped fixtures. Criterion 6 go-live uses a test domain on the tamdoma.ai zone with `disable_after_config_sync` and expects workers.dev 404. Criterion 7 cleanup is a manual procedure deleting Worker, D1, KV, R2 bucket and GitHub repo, each proven by a list read-back pasted redacted into the report. No cleanup code is added. Starter dependency versions are recorded in the fixtures.

D16: consumer exports are frozen by exact name with no renames: `renderEmdashWranglerConfig`, `renderEmdashDrillConfig`, `EMDASH_REQUIRED_BINDINGS`, `EMDASH_DRILL_BINDINGS`, `assertEmdashDeployedConfig`, `resolveEmdashAccount`, `createWranglerRunner` with `secretPut` and `exportToFile`, `CfRestClient.setTriggerBuildVariables`, `runBringUp(handoffPath, {accessHeaders})`, `runEmdashPreflight`. The drill renderer stays a separate pure function, never a mode flag. `resolveEmdashAccount` returns sender value plus secret names only.

## Needed interfaces

- `EmdashBinding = {kind: d1|r2|kv|images|send_email, name: string}` and the two readonly binding lists
- `EmdashWranglerInput` with name, main, compatibility date, D1 name and id, media bucket, KV id, placement, site URL, crons, workers_dev flag, routes
- `EmdashDrillInput` with name, compatibility date, D1 name and id, media bucket, KV id, site URL
- `EmdashWranglerConfig` with name, main, compatibility date, d1, kv, r2, images and send_email bindings, vars with EMDASH_SITE_URL, triggers, placement, compatibility flags with nodejs_compat, observability enabled, workers_dev and routes
- `EmdashEntryProof = {config_path, main, bindings: string[]}`
- `EmdashPreflightEvidence` with paid flags, sender domain, secret names, wrangler version, D1 count, trigger count
- `ResolvedEmdashAccount = {senderDomain: string, workerSecretEnvs: string[]}`
- `BringUpDependencies` with optional accessHeaders, client factory and three git functions
- `checkLiveness` options with optional headers, timeoutMs and attempts
- Twelve `cf-rest.ts` method signatures per D8 with dry-run results
- Runner `secretPut(name, envName)` and `exportToFile(args, outputPath)` plus the placeholder literal
- Prep input keys `runtime`, `emdash_placement`, `emdash_alert_inbox` across schema, types and four manifests
- Registry `emdash` block with sender env name required and admin, footer, backup plus secret names optional
- Evidence keys per D11 and error enum per D12

## Acceptance criteria

AC1: `bun run test:cf-workers-deploy` runs every file in `test/` and passes. Runtime-absent and runtime-static prep render byte-identical `wrangler.jsonc` and `deploy.yaml` against pre-change baselines. Schema rejects `runtime: emdash` without `worker.emdash`. Production renderer emits DB, MEDIA, SESSION, IMAGES, EMAIL, the every-minute cron, placement, nodejs_compat, observability and vars SITE_URL. Drill renderer emits drill bindings with no send_email, empty crons and workers_dev true. Checker passes drill output with drill bindings and halts with required bindings. Both renderers halt `INVALID_CONFIG` on missing resource id.

AC2: entry proof negatives. Emdash prep halts on missing `src/worker.ts`. Checker halts when receipt configPath misses `dist/server/wrangler.json` and when main or source entry is absent, and passes with the file present while bring-up evidence carries `emdash_entry_proof`. Emdash prep on a fixture with no finalizer and no `_headers` passes and writes no `_headers`.

AC3: one preflight unit test per halt with its code. Workers Paid missing, Images Paid missing, 403 naming Billing Read, empty sender domain, sender missing or disabled, empty secret env, one missing-permission case each for KV, D1, R2, Access apps, Access service tokens and Email Sending, and wrong project-local wrangler version.

AC4: runner proof. `secretPut` sends value on stdin and records no value. `exportToFile` records the fixed placeholder. Runner spawns the project-local binary with cwd at project root for both profiles with both call sites passing the root. Missing binary halts `WRANGLER_NOT_INSTALLED` before spawn. Pattern-package wrangler equals the emdash pin file.

AC5: live bring_up rerun on TAMDOMA shows preflight pass with paid checks, sender check and wrangler 4.143.1, D1 plus R2 plus KV read-backs with IDs persisted before first render, secret names from secret list, EMAIL binding in script settings, SITE plus BUN_VERSION on the production trigger after one PATCH, no preview trigger left, successful first Build, GET / 200 within budget, and setup wizard reachable with no siteUrl refusal.

AC6: live go-live on a tamdoma.ai test domain records deployed `EMDASH_SITE_URL` from Worker settings. Workers.dev answers 404 under `disable_after_config_sync`.

AC7: cleanup deletes throwaway Worker, D1, KV, R2 bucket and GitHub repo, each proven by a list read-back.

AC8: `bun run skills:typecheck` passes with the two new files in its list.

## Ordered file checklist

1. `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt` (new) - exact pin 4.143.1. Covers AC3, AC4.
2. `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt` - content to 4.143.1 per C2. Covers AC4.
3. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - runtime plus emdash block plus conditional plus placement plus resources. Covers AC1.
4. `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` - optional emdash block. Covers AC3.
5. `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml` - commented emdash example. Covers AC3.
6. `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` - three optional prep keys. Covers AC1, AC2.
7. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` - optional evidence keys per D11. Covers AC2, AC5, AC6.
8. `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - nine codes in enum. Covers AC2, AC3.
9. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - nine codes in HALT_CODES. Covers AC2, AC3.
10. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - runtime and emdash types, registry block, owned region, entry proof, preflight and evidence extensions, prep inputs, BringUpDependencies. Covers AC1, AC2, AC5, AC6.
11. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` - project root param, project-local spawn plus cwd, pre-check, secretPut, exportToFile, version assert with root. Covers AC4.
12. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` - twelve methods plus delegation. Covers AC3, AC5, AC6.
13. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (new) - constants, renderers, checker, account resolve, preflight, pure helpers. Covers AC1, AC2, AC3, AC5.
14. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - prep branch, bring_up signature plus emdash path, go-live emdash path, liveness opts, pin wiring, restore codes. Covers AC1, AC2, AC5, AC6.
15. `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (new) - commented per-label section. Covers AC3.
16. `.claude/skills/dev-build-astro/kit/pattern-package.json` - wrangler devDependency 4.143.1. Covers AC4.
17. `package.json` - test script runs test dir, typecheck gains two files. Covers AC1, AC8.
18. `.claude/skills/dev-cf-workers-deploy/test/fixtures/static-baseline/` (new) - pre-change wrangler plus deploy.yaml baselines. Covers AC1.
19. `.claude/skills/dev-cf-workers-deploy/test/fixtures/emdash-project/` (new) - starter, receipt and dist configs, subscriptions capture, dry-run sample. Covers AC1, AC2, AC3.
20. `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (new) - renderer, drill, checker, account, preflight and helper cases. Covers AC1, AC2, AC3, AC4.
21. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - prep and byte-identical and runner and pin and hermetic bring_up and go-live cases, shim in createFixture, throwing stubs in createRollbackClient. Covers AC1, AC2, AC4, AC5-shape, AC6-shape.
22. `.claude/skills/dev-cf-workers-deploy/SKILL.md` - runtime inputs, emdash invariants, halt codes, per-profile pins. Covers AC1, AC3.
23. `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` - runtime plus prep inputs plus halt codes. Covers AC1, AC3.
24. `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` - prep inputs plus one-line emdash scope note. Covers AC1.
25. `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md` - prep inputs plus one-line emdash scope note. Covers AC1.
26. `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md` - one-line emdash trigger audit note. Covers AC5-shape.
27. `.claude/skills/dev-cf-workers-deploy/subroutines/phases/bring-up.md` - one-line project root scope note. Covers AC5-shape.
28. `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` - one-line per-profile scope notes on prep, bring_up and go-live claims. Covers AC1, AC5-shape.
29. Live runs plus `implementation/report.md` - criteria 5 to 7 evidence with redacted read-backs. Covers AC5, AC6, AC7.

## Docs affected

- Agent doc `.claude/skills/dev-cf-workers-deploy/SKILL.md` - documents runtime inputs, emdash invariants, halt codes and per-profile pins.
- Agent doc `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` - documents runtime plus emdash prep inputs and new halt codes.
- Agent doc `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` - documents prep inputs and emdash skip scope.
- Agent doc `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md` - documents prep inputs and emdash header skip.
- Agent doc `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md` - notes emdash trigger audit replacing preview creation.
- Agent doc `.claude/skills/dev-cf-workers-deploy/subroutines/phases/bring-up.md` - notes project root may gain wrangler.jsonc mid-run under emdash.
- Agent doc `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` - scopes prep, bring_up and go-live claims per profile.
- Human docs: none edited in this leaf. The operator appends the template to the root env example file after merge, outside the criteria.

## Verification

Each row maps one criterion to proof command, failure caught, size and rerun trigger.

- AC1: `bun run test:cf-workers-deploy` - catches static render drift, missing conditional, wrong binding output or drill contrast failure. Size seconds. Rerun on any schema, renderer, prep or package.json change.
- AC2: `bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts -t "entry"` plus `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "emdash prep"` - catches missing proof halt or stray _headers write. Size seconds. Rerun on checker, prep branch or fixture change.
- AC3: `bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts -t "preflight"` - catches wrong code, missing permission name or bad plan match. Size seconds. Rerun on preflight, cf-rest or pin change.
- AC4: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "wrangler runner"` plus `-t "pin"` - catches PATH spawn, leaked secret, logged export output or pin drift. Size seconds. Rerun on runner, pattern-package or pin file change.
- AC5: `bun --env-file=<authoritative .env> .claude/skills/dev-cf-workers-deploy/scripts/run-bring-up.ts <emdash handoff>` after static bring_up on the throwaway - catches allocation, wiring, var, build or liveness failures only Cloudflare can show. Size hours. Rerun on any emdash bring_up, renderer, runner or cf-rest change after the first live run. Final run at final commit is the proof.
- AC6: `bun --env-file=<authoritative .env> .claude/skills/dev-cf-workers-deploy/scripts/run-go-live.ts <go-live handoff>` - catches SITE_URL switch, route attach or readiness failure. Size tens of minutes. Rerun on go-live path change.
- AC7: manual delete commands with list read-backs, pasted redacted into the report - catches leftover throwaway resources. Size minutes. Runs once after AC6.
- AC8: `bun run skills:typecheck` - catches type errors in the two new files and their imports. Size minutes. Rerun on any touched TS file change.
- Repo gates: `bun run hooks:parity && bun run contracts:verify` plus `bun run skills:scan` and `bun run test:schema-version-bumps` - catches doc shape drift, contract drift and schema version violations from manifest plus schema edits. Size minutes. Rerun before every commit.

## Slow-run restart boundaries

AC5 plus AC6 are the slow runs. Boundaries in order:

1. Static prep plus static bring_up on the throwaway - establishes Worker plus triggers. Safe to rerun. Starter must stay all-noindex so the served-sitemap check skips.
2. Emdash prep - safe to rerun. Re-derives names and rewrites deploy.yaml while keeping persisted resources.
3. Emdash bring_up - rerun reuses persisted IDs after read-back, secrets set idempotently, trigger audit converges, builds retrigger. On `EMDASH_BUILD_FAILED` fix the cause and rerun the same handoff. On poll timeout rerun directly.
4. Emdash go-live - snapshot then delete then render plus push plus poll. Restore triggers on build or push failure codes. Safe to rerun after restore.
5. Cleanup - runs once after AC6 proof is recorded. Each delete is proven by a read-back before moving on.

Keep bring-up and go-live evidence files from the final runs as the artifact. Record the live captures in fixtures with date and capture command, and reconcile any hand-shaped fixture the same day.

## Open limitations preserved

- Adapter interplay is proven by the live run only. The exact `main` value and the receipt-to-dist chain come from the real build and are recorded as fixtures.
- Cloudflare response shapes for the twelve methods are hand-shaped from design rules until the live capture reconciles them. Shape drift is fixed with fail-first test updates under the slow-run rule.
- The checker proves config shape plus file coexistence, not byte derivation of the bundle from `src/worker.ts`. Derivation is proven by the live deploy plus liveness.
- Existing static projects have no project-local wrangler until their package gains it. They halt `WRANGLER_NOT_INSTALLED` with a clear message. The consumer migration path is outside this leaf.
- The minimal starter is not the L6 kit. Adapter or output-shape churn between starter and kit is reconciled by L6, which owns kit shape.
- R2 identity is the bucket name. No separate R2 id exists to persist.
- Static pin moves from 4.54.0 to 4.143.1 per C2. Static behavior delta between those wrangler releases is unprobed.

## Credentials

Presence check against the authoritative checkout env prints present for all seven names: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_EMAIL_SENDER_DOMAIN`, `TAMDOMA_GITHUB_REPO_TOKEN`, `TAMDOMA_EMDASH_ADMIN_EMAIL`, `TAMDOMA_EMDASH_FOOTER_LABEL`, `TAMDOMA_EMDASH_BACKUP_BUCKET`. No blocker. The last three are consumer template values this leaf never reads.

Live runs pass env via `bun --env-file=<authoritative checkout .env>` and never open or print the file. Per-site `EMDASH_OAUTH_GITHUB_CLIENT_ID` and `EMDASH_OAUTH_GITHUB_CLIENT_SECRET` for the throwaway project are run-time operator inputs: the operator creates a GitHub OAuth app in the agency org with workers.dev plus domain callbacks at live-run time and provides both values in the shell that runs bring_up. `EMDASH_TOKEN` is not used by this leaf. Workers Paid, Images Paid, sender onboarding and Billing Read on the token are recorded done before this leaf opened.

## Dependencies

Blocked by none. L6 is blocked by this leaf, which orders nothing here. L5 appends its own files to the same `skills:typecheck` line, which is merge overlap, not ordering.

## Implementation order

1. Record static baselines from current code before any edit.
2. Pin files, then schemas, then halt codes, then contracts.
3. Runner, then cf-rest, then emdash-profile.
4. Deploy-core branches plus liveness opts plus restore codes.
5. Env template, pattern-package, package.json scripts.
6. Fixtures plus both test files plus doc updates.
7. Full unit suite plus typecheck plus repo gates, all green.
8. Live bring_up, reconcile fixtures, live go-live, cleanup, report.

## Implementation notes

- Changed-test command is `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5`.
- No seat opens `.env`. Presence checks print `present`/`absent` per name only. Live scripts run via `bun --env-file=<file>`.

## Implementation notes (2026-09-30)

- Single-writer files, each owned by one brief only: `deploy-core.test.ts` by brief-9, `emdash-profile.test.ts` by brief-8, `deploy-core.ts` by brief-7, `emdash-profile.ts` by brief-6, `cf-rest.ts` by brief-4, `wrangler-runner.ts` by brief-3. Refines D13.
- Worker worktrees live at `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-deploy-profile-u<N>`, created with `git worktree add --detach` at the leaf HEAD. Refines Implementation order.
- Waves: (brief-1, brief-2), (brief-3, brief-4, brief-5), (brief-6), (brief-7), (brief-8, brief-9). Refines Implementation order.
- Intermediate states that are safe: `skills:typecheck` stays red until brief-6 lands since the package.json list names files before they exist, and changed tests never run it. Between brief-3 and brief-7, `deploy-core.ts` still calls the one-arg version assert, which is runtime-safe because changed tests never execute deploy-core. Refines D7.
