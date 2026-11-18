# Territory Map: test-proof-integrity — Slot C

Head inspected: `9ed11cb185` on `main` (`2026-11-18`), Bun `1.4.4 (38afee6c8)`, Linux host `32` cores / `123 GiB` RAM (`77 GiB` available, `246 GiB` swap via `free -h` / `nproc`). Read-only across live repo files.

---

## 1. Seed-by-seed reproduction at HEAD (`9ed11cb185`)

### `#633` — `framework:verify` memory fan-out on 22 GB machines & pinned parallel runner
- **Status at HEAD**: **Reproduces structurally at HEAD** on two coupled surfaces (verify runner + consumer skill prompt).
- **Evidence**:
  1. **Unbounded 17-lane fan-out**: `package.json:182` (`framework:verify:core`) runs `bun run --parallel --no-exit-on-error` across 17 lanes simultaneously (`hooks:selftest` at `--isolate --parallel=8` [`package.json:8`], `test:render-satellite` at `--parallel=4` [`package.json:214`], plus 15 lanes including `test:cf-workers-deploy`, `test:motion-probe`, `test:playback-probe`, `test:port-parallel`, `test:variant-review`, `test:audit-satellite-network`, `test:satellite-network`, and `framework:verify:rest-a..d` spanning 122 sequential sub-scripts with ~11 Playwright/browser suites). `bun run --parallel` has no concurrency cap. Even on this `123 GiB` / `32`-core host, the latest green merge run in `issues/verify-runs.jsonl` (`page-map-data-pairing`, `5dd899868d`, `2026-11-18T09:08:30Z`–`09:19:40Z`, log `check-verify-1794993579431-3054337.log`) took `20.8s` (`cheap`) + `646.5s` (`core`). Earlier chart `issues/chart/verify-core-waves/CHART.md` closed `2026-10-26` without bounding concurrency; `issues/chart/merge-verify-time/CHART.md` handed off `2026-10-28` replacing live Lighthouse/blepsis in chain renders without capping core lane fan-out.
  2. **Self-pinning tests blocking concurrency reduction**: `.claude/hooks/tests/run-with-root-state-guard.test.ts:58,64,88` literally pins `framework:verify` string-for-string and asserts `script('framework:verify:core').startsWith('bun run --parallel --no-exit-on-error ')`. `.claude/hooks/tests/verify-aliases.test.ts:724,799-895` pins the exact 7 `framework:verify*` script names and parallel-lane structure.
  3. **Why a consumer hit `framework:verify` inside `satellite-network-v2 content-finalize`**: `.claude/skills/write-satellite-content/SKILL.md:148-160` (`## Verification`) instructs every live `write-satellite-content` dispatch to run `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` before `run-verification-gates.ts`. Because `admin-factory-update` (`scripts/root-files.ts:14,735`, `scripts/run-factory-update.ts:327-350`) syncs `.claude/**` and merges `package.json` into consumer repos, a client content agent runs the entire framework self-test suite, OOMs on 22 GB RAM, logs the failure, and trips `LOG_RESIDUE`. Three other consumer skill docs carry the same leaked framework-migration block: `.claude/skills/test-audit-technical-seo/SKILL.md:455`, `.claude/skills/design-bootstrap-image-slots/kit/quickref.md:48-51`, and `.claude/skills/dev-cf-pages-deploy/kit/quickref.md:83-87`.
  4. **Low-confidence item**: Peak per-lane RSS under 22 GB RAM was not measured live during mapping because this host has `123 GiB` RAM and no `systemd-run -p MemoryMax=...` run of the 11-minute suite was executed here.

### `#665` — Hook tests outside every typecheck script
- **Status at HEAD**: **Reproduces at HEAD** (506 strict TS errors across ~115 files in `.claude/hooks/tests/**`, including both named cases).
- **Evidence**:
  1. **Config gap & broken `tsconfig.tests.json`**: `tsconfig.hooks.json:19-22` excludes `".claude/**/tests/**"`. `tsconfig.hooks-tests-fixtures.json:8-14` (`hooks:typecheck:state-fixtures`, `package.json:192`) covers only 5 files. `tsconfig.tests.json:1-15` is referenced by **no** `package.json` script and sets `"strict": false, "noImplicitAny": false` (`tsconfig.tests.json:4-5`), which disables `strictNullChecks` and breaks discriminated-union narrowing inside clean production `.claude/hooks/**` code: `./node_modules/.bin/tsc --noEmit -p tsconfig.tests.json --types bun,node` exits `2` with `511` errors (including `232` `TS2339` errors across `.claude/hooks/index.ts:274`, `.claude/hooks/infrastructure/verification-gates.ts:542,642`, etc., whereas `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json --types bun,node` exits `0` with `0` errors).
  2. **Strict bundler reproduction**: Running `./node_modules/.bin/tsc --noEmit -p tsconfig.tests.json --strict --module ESNext --moduleResolution bundler --allowImportingTsExtensions --types bun,node` exits `2` with **`527` errors**: **`506` errors in `.claude/hooks/tests/**`** (top files: `effort-failures.test.ts` [75], `validate-handoff-schema.test.ts` [42], `manual-phase-close.test.ts` [17], `extension-selection-flow.test.ts` [16], `phase-actor.test.ts` [15]) plus `21` missing-`DOM`-lib errors in cross-imported `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts`.
  3. **Both named seed cases reproduce verbatim**:
     - `.claude/hooks/tests/harness/satellite-config-fixture.ts:9` types `sites?: SatelliteNetworkConfig['sites']`, triggering `.claude/hooks/tests/orchestrator-wrapper.test.ts:33` (`TS2353: ... 'working_title' does not exist`) and `:93` (`TS2739: ... missing site_type, domain`).
     - `.claude/hooks/tests/gates.test.ts:13` (`import { ..., type Gate } from '../infrastructure/gates'`) fails with `TS2459: Module '"../infrastructure/gates"' declares 'Gate' locally, but it is not exported` (`.claude/hooks/infrastructure/gates.ts:12` imports `Gate` from `../types` without re-exporting).
  4. **Repo-wide `.ts` census** (`tsc --listFilesOnly` across `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`): `869` of `1,998` `.ts` files (`43.5%`) are typechecked; `1,163` are unchecked (`585` `.claude/skills/**` tests/fixtures excluded by `tsconfig.skills.json:16-23`, `427` `.claude/hooks/tests/**`, `84` `integrations/**`, `54` `.claude/workspaces/**`, `11` `dev-build-astro/kit/**`, `2` `.claude/scripts/**`).

### `#668` — Permanent scripts under `.claude` hardcoding issue or leaf slug paths
- **Status at HEAD**: **Original defect fixed at HEAD; verify-reachable path already guarded; non-verify proof/workflow scripts still hold `.temp/<slug>` paths.**
- **Evidence**:
  1. **Original site fixed**: `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:304-315` now uses `mkdtempSync(path.join(os.tmpdir(), 'variant-parity-selftest-'))` and refuses any path inside `REPO_ROOT` (`:312`), introduced when checkout-guard and `.claude/hooks/tests/scratch-root-inventory.test.ts:390` ("no scratch root reachable from `framework:verify:core` or `hooks:selftest` is anchored inside the checkout") banned in-checkout `.temp/` scratch writes on verify paths.
  2. **Remaining non-verify `.temp/` slug paths at HEAD**:
     - `.claude/workflow/scripts/check-effort-guard-live.ts:23` (`path.join('.temp', 'effort-dispatch-guard', 'runs.json')`), `.claude/workflow/scripts/run-satellite-live-replay.ts:177,2034` (`.temp/pilot-trials/...`), `.claude/workflow/scripts/lib/phase-capture.ts:307` (`.temp/phase-capture/...`), `.claude/workflow/scripts/run-context-acceptance.ts:62` (`.temp/context-acceptance`).
     - Hardcoded host + proof slug path `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b` in `.claude/workflow/scripts/lib/context-acceptance-consumer.ts:37`, `.claude/workflow/scripts/lib/blueprint-run.ts:22`, `.claude/hooks/scripts/run-with-root-state-guard.ts:48`, and `.claude/hooks/scripts/run-with-checkout-guard.ts:117`.
  3. **False-positive proof against naive slug scanning**: `.claude/skills/admin-client-handover/scripts/run-client-handover.ts:7` writes to `.temp/client-handover/`, which matches `issues/closed/client-handover/` because both name the skill's domain (`client-handover`, like `form-delivery`, `ia-revamp`, `serp-wireframing`).

### `#669` — `bun test .claude/...` runs zero tests on Bun 1.4.4
- **Status at HEAD**: **Command behavior reproduces on Bun 1.4.4, BUT the silent-green false-pass mechanism is ALREADY FIXED by Bun 1.4.4 (exits `1`, not `0`).**
- **Evidence**:
  1. Running `bun test .claude/hooks/tests/secret-field-registry.test.ts` on Bun `1.4.4` exits **`1` (non-zero)**:
     `The following filters did not match any test files: .claude/hooks/tests/secret-field-registry.test.ts / 27785 files were searched ... note: To treat ... as a path, run "bun test ./.claude/hooks/tests/secret-field-registry.test.ts"`. Running with `./` exits `0` (`2 pass`). Even in a temp fixture containing a non-hidden test named `test('.claude/hidden.test.ts', ...)`, `bun test .claude/hidden.test.ts` still exits `1` because Bun matches positional filters against discovered non-hidden file paths.
  2. **Live occurrences**: `0` in `package.json` (every `package.json` `bun test` target uses `./.claude/...` or `./integrations/`). **`19` occurrences** remain in docs, comments, fixture metadata, and an active leaf plan: `12` under `.claude/` (`.claude/skills/dev-cf-pages-deploy/kit/quickref.md:83`, `.claude/hooks/tests/satellite-review-spine.test.ts:23`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts:22`, `.claude/skills/arch-define-entity/test/business-name.test.ts:10`, `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts:7`, and `7` fixture `README.md`/`meta.json` lines under `.claude/hooks/tests/fixtures/{client-voice-spine,unit-outcome}/`) plus `7` lines in `issues/open/built-link-orphans/built-link-orphans/plan.md:197,252-254,288,380,382`.

### `#670` — `createReplayConsumer` ships replay tests and fixtures inside every capture consumer
- **Status at HEAD**: **Reproduces at HEAD — and read-only inspection of committed `transcript-child.jsonl` files confirms additional live oracle contamination in committed recordings.**
- **Evidence**:
  1. **Unstripped `git archive` in both consumer builders**: `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:191-195` runs `git archive -o head.tar <revision>` with **no pathspec exclusions**, shipping all tests, fixtures, `issues/`, and `learnings/` into `<evidenceDir>/consumer`. Sibling `.claude/workflow/scripts/lib/context-acceptance-consumer.ts:341` excludes only `:!issues`, shipping all `.claude/**/tests/**`, `.claude/**/fixtures/**`, and `learnings/`.
  2. **Caller census correction**: `45` other files reference `createReplayConsumer` (`39` `.ts` + `6` `README.md`). Rather than "only the pitch spine driver deletes its test", **`15` scripts** now carry hand-rolled `rmSync` arrays (`SPINE_TEST_RELS`, `REPLAY_TEST_RELS`, `LOCAL_TEST_RELS`, `STRIP_RELS`, `TRIAL_MACHINERY`), while **`~18` session-launching drivers** strip **zero** test files (including `ia-spine/scripts/capture-seo-planning.ts` and `capture-wireframes.ts` — missed alongside 3 stripped siblings in the same folder! — plus `backlink-audit-spine/scripts/capture-{audit,review}.ts`, 4 backlink `capture.ts` drivers, `capture-page-inventory-ingest.ts`, `record-fixture-weave.ts`, `record-homepage-chain.ts`, `record-satellite-write-stage.ts`, `record-topic-ownership.ts`, `run-satellite-update-replay.ts`, `run-execute-branch-live.ts`, `run-gate-receipts-live.ts`).
  3. **Live contamination found in committed recordings at HEAD** (scan of all `189` `*transcript*.jsonl` files under `.claude/`):
     - `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/transcript-child.jsonl:87,92` and `analysis-v1-prior/transcript-child.jsonl:77,81,86,90,100,105,114,136,155,160,206`: the captured child read `.claude/hooks/tests/backlink-audit-spine.test.ts` AND ran `diff`/`cmp` against `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/` inside its consumer.
     - `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/omit-fact/01-prep/transcript-child.jsonl:62,65`: even though `client-voice-spine` stripped *its own* test, the child read *another* suite's fixture (`.claude/hooks/tests/fixtures/check-writing-pages/ecom/...`), proving per-driver strip lists cannot close the mechanism.
     - `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/transcript-child.jsonl:44`: read `output/templates/service.json` inside `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2`.
  4. **Hidden couplings**:
     - `satellite-replay-consumer.ts:369` (`offlineLedgerInitSpawn`) preloads `path.join(consumerRoot, '.claude/skills/arch-plan-satellite-network/test/init-preload.ts')` from inside `consumerRoot`.
     - `composition-spine/recordings/stage-6/handoff.json:27-48` (`capture.ts` using `createAcceptanceConsumer`) passes `.claude/hooks/tests/fixtures/composition-spine/family/...` directly as `spec_path`/`context_paths` inside the consumer instead of staging into `.temp/`.

### `#671` — Test files register `process.on('exit')` cleanup that `bun test` never runs
- **Status at HEAD**: **Reproduces at HEAD on Bun 1.4.4 — across all 4 named `*.test.ts` files PLUS 1 brand-new `*.test.ts` file merged today and `createFixtureRoot`.**
- **Evidence**:
  1. **Live Bun `1.4.4` probe**: temp `exit.test.ts` registering `process.on('exit')`, `process.on('beforeExit')`, and `afterAll` under `bun test ./exit.test.ts` exited `0` with `on-exit=False`, `on-before-exit=False`, `after-all=True`.
  2. **Repo-wide scan (`32` `exit`/`beforeExit` listeners total)**:
     - **Leaking `*.test.ts` files with NO `afterAll` (3 files)**:
       - `.claude/skills/dev-build-astro/test/composition-page-map.test.ts:33`
       - `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts:28` (**unreported in `#671`**, landed today `2026-11-18` via `layer-import-check` by copying `composition-page-map.test.ts`!)
       - `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:21`
     - **Dead `process.on('exit')` in `*.test.ts` files that also call `afterAll` (2 files, 3 sites)**:
       - `.claude/hooks/tests/validate-handoff-schema.test.ts:1838,3356` (`afterAll` at `:2080,5447`; note `:3355` `writeRouteFixtureSkill()` writes `.claude/skills/__validate-handoff-route-fixture__` inside the live repo checkout *before* `:5447` registers `afterAll`, so a setup throw between `:3355` and `:5447` leaves the checkout dirty!).
       - `.claude/hooks/tests/context-embed.test.ts:114` (`afterAll(cleanup)` at `:115`).
     - **Shared library blind spot**: `.claude/skills/_shared/libraries/fixture-install/index.mjs:66` (`createFixtureRoot`) registers `process.on('exit', dispose)` for module-scope throws, and its self-test (`.claude/hooks/tests/fixture-install.test.ts:91-111`) spawned `bun caller-throws.mjs` (`:105`) rather than `bun test`, proving cleanup in a mode `bun test` never uses.
     - **24 legitimate standalone CLI/preload listeners**: `verify-variant-parity.ts:311`, `dev-build-astro/test/*/run.js`, `spec-sandbox-preload.ts:18` (inside `try { afterAll(...) } catch { process.on('exit', ...) }`), `effort-evidence-reconcile.test.ts:566` (inside a spawned `bun --preload` string literal), `context-acceptance-consumer.ts:122,212`, `unit-runtime-proof.ts:198` (standalone `bun` script that already runs `await cleanup()` in `try/catch` at `:200-204`).

### `#672` — `cases.json` declared argv patterns can drift from recorded `case.json` argv
- **Status at HEAD**: **Mechanism reproduces at HEAD; `0` of `53` canonical cases are currently drifted.**
- **Evidence**:
  1. `.claude/skills/_shared/scripts/recording-replay.ts:124,132` (`const pattern = decl?.argv ?? found.json.argv`) silently prefers `decl.argv` without checking `patternMatches(decl.argv, found.json.argv)`. `.claude/skills/_shared/scripts/recording-replay.test.ts:19-42` checks `case.json` versions against pin files and never reads `cases.json`.
  2. Across all `3` canonical Wrangler `cases.json` files (`dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/cases.json` [9], `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/cases.json` [38], `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard/cases.json` [6] = `53` cases), every `decl.argv` currently matches its `case.json` `argv`, `version`, `pin_file`, and `files_written` at HEAD. Any future edit to `cases.json` that drifts from `case.json` passes `test:recording-replay` and fails callers with misleading `recording-missing`.

---

## 2. Root mechanisms (and where seeds do NOT share a mechanism)

The seven seeds do **not** share one single code mechanism; they split into **four active root mechanisms** plus one seed (`#668`) whose verify-surface mechanism is already closed:

1. **M1 — Resource-blind fan-out + literal runner self-pinning + authoring verify leaked into consumer skills (`#633`)** *(false failure / unusable gate)*:
   `framework:verify:core` spawns all 17 heavy lanes at `t=0` via `bun run --parallel` with zero host-RAM backpressure; literal string assertions in `run-with-root-state-guard.test.ts` and `verify-aliases.test.ts` prevent lowering concurrency; and `write-satellite-content/SKILL.md:159` (+ 3 sibling skill docs) orders live consumer agents to run `framework:verify` during client workflows. Shares no code mechanism with `#665`–`#672`.
2. **M2 — Bun runtime vs TypeScript/Node lifecycle blind spots on test files (`#665`, `#671`; `#669` residual docs)** *(silent false pass / silent leak)*:
   All three stem from assuming `bun test` behaves like `tsc` + Node, **but their code mechanisms and fixes are separate**:
   - **M2a (`#665`)**: `bun test` erases types without checking them while `tsconfig.hooks.json:21` excludes `.claude/**/tests/**` (`tsconfig.tests.json` is unwired and `strict: false`).
   - **M2b (`#671`)**: `bun test` exits natively after `afterAll` without firing `process.on('exit' | 'beforeExit')`, silently skipping cleanup copied from standalone CLI scripts.
   - **Residual (`#669`)**: Bun's hidden-dir positional filter *used* to pass zero tests green on older Bun, **but Bun `1.4.4` already exits `1`**, closing the false-pass mechanism; only stale doc/plan command strings remain.
3. **M3 — Full-HEAD `git archive` consumer builders shipping oracle tests & recordings into live child workspaces (`#670`)** *(oracle contamination / false pass)*:
   `createReplayConsumer` and `createAcceptanceConsumer` archive `HEAD` with tests, prior recordings, and `learnings/` intact, letting live `claude -p` children read assertions and diff prior outputs (`backlink-audit-spine`, `client-voice-spine/ecommerce`, `composition-spine`).
4. **M4 — Unchecked secondary contract shadowing recorded ground truth (`#672`)** *(false failure / shadow drift)*:
   `replayRecording()` holds both `cases.json` (`decl.argv`) and `case.json` (`found.json.argv`) in memory and lets `decl.argv` shadow `found.json.argv` without verifying `patternMatches(decl.argv, found.json.argv)`.
5. **Non-shared / already closed on verify surface (`#668`)**:
   `verify-variant-parity.ts:309` is fixed at HEAD and `scratch-root-inventory.test.ts:390` + checkout-guard already block in-checkout `.temp/` scratch writes on verify-reachable scripts.

---

## 3. Systems view (Operator Message 4; locks `2a`, `3a`, `4a`)

### Stocks and flows
- **Stock S1 — Gate & Script Stock (`~180` `package.json` scripts; `21` parallel in `cheap`, `17` parallel lanes / `~140` steps in `core`)**:
  *Inflow*: Every leaf wires a new test/check (`verify-aliases.test.ts:427` `unwiredNewTests` enforces inflow). *Outflow*: Near zero (`verify-aliases.test.ts:409-455` blocks script/file removal unless allowlisted). Result: monotonic RAM and wall-time growth (`646.5s` on 123 GiB; swap collapse on 22 GB).
- **Stock S2 — Lesson-to-Check Backlog (`learnings/LESSONS.md` -> `/learn-issues`)**:
  *Inflow*: Review nits become lessons, then `/learn-issues` files issues asking for bespoke static checks (6 of 7 seeds here). *Outflow*: None unless structurally eliminated.
- **Stock S3 — Excluded Type Debt & Leaked Scratch (`1,163` unchecked `.ts` files; `506` TS errors in `.claude/hooks/tests/**`; `/tmp` leaks + 4 leaked `.temp/*/consumer*` trees currently on disk in main checkout)**:
  *Inflow*: Daily edits to excluded test trees and unrun exit hooks (`css-layer-imports.test.ts:28` added a new leak *today*).
- **Stock S4 — Call-Site Workaround Boilerplate (`15` per-driver `STRIP_RELS` arrays; `4` consumer skill docs invoking `framework:verify`)**.

### Reinforcing and balancing loops
- **R1 (Lesson-to-Check Ratchet)**: Authoring slip -> lesson -> `/learn-issues` seed -> new standalone scanner + literal self-pin -> grows S1, slows/breaks verify (`#633`), and introduces false-positive traps (`#668` domain-slug collisions) -> more lessons.
- **R2 (Exclusion Debt Spiral)**: Excluding `.claude/**/tests/**` in `tsconfig.hooks.json` avoids short-term friction -> `506` type errors accumulate silently -> re-enabling strict `tsc` looks costly, spawning micro-configs (`tsconfig.hooks-tests-fixtures.json` covering 5/427 files; `tsconfig.tests.json` with `strict: false` breaking union narrowing) -> more untyped tests land.
- **R3 (Patch-at-Call-Site Copy-Paste Loop)**: Unsafe default in `createReplayConsumer` (`git archive HEAD`) -> one child cheats -> author adds `SPINE_TEST_RELS` to *one* driver -> copied unevenly to 14 drivers, missed in 18+ (`ia-spine` stripped 3 of 5 scripts in its own directory; `client-voice-spine` child read *another* suite's fixture!) -> contaminated proofs keep landing.
- **R4 (Authoring-into-Consumer Boundary Blur)**: Framework repo doubles as consumer release tree -> leaf migration verification (`bun run framework:verify`) pasted into `write-satellite-content/SKILL.md:159` -> client machine runs 5,700+ framework tests during content finalize -> OOMs -> `LOG_RESIDUE` deadlocks client blueprint (`#633`).
- **Missing Balancing Loop B1 (Host Resource Backpressure)**: `bun run --parallel` ignores available RAM/CPUs, and literal string pins (`run-with-root-state-guard.test.ts:64`) actively block adding backpressure.
- **Bypassed Balancing Loop B2 (Single-Reader Invariant)**: `replayRecording()` loads both `cases.json` and `case.json` on every call (`recording-replay.ts:82-106`) yet skips checking `patternMatches(decl.argv, c.json.argv)` where both meet.

### Simplifications and removals (cuts over new checks, locks `2a`, `3a`, `4a`)
1. **Cut framework-dev verification out of consumer skills**: Remove `bun run framework:verify`, `hooks:typecheck`, `skills:scan`, and `hooks:verify` from `write-satellite-content/SKILL.md:148-160`, `test-audit-technical-seo/SKILL.md:455`, `design-bootstrap-image-slots/kit/quickref.md:48-51`, and `dev-cf-pages-deploy/kit/quickref.md:83-87`. Consumer skills validate handoff outputs via `run-verification-gates.ts`, never framework repo self-tests.
2. **Delete literal runner/namespace pins & bound concurrency in `run-verify-stages.ts`**: Remove string-prefix/namespace pins in `run-with-root-state-guard.test.ts:58,64,88` and `verify-aliases.test.ts:853-895` (lock `2a`, `4a`); add a RAM/CPU-bounded lane pool in `run-verify-stages.ts` so concurrency scales down automatically on 22 GB hosts without adding a new wrapper script.
3. **Delete 2 tsconfig files and 1 `package.json` check script**: Fold `.claude/hooks/tests/**` + `.claude/workflow/**` into strict `hooks:typecheck` (`tsconfig.hooks.json`) and **delete** `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json`, and `hooks:typecheck:state-fixtures` (net `-2` tsconfigs, `-1` cheap/hooks verify script).
4. **Delete 15 per-driver `STRIP_RELS` blocks**: Strip tests, fixtures, `issues/`, and `learnings/` once inside `createReplayConsumer` (and `createAcceptanceConsumer` after staging `composition-spine` inputs) and delete the 15 ad-hoc caller deletion lists.
5. **Reject 3 standalone check proposals (`#668`, `#669`, `#672`) & piggyback `#671` on existing `biome lint`**:
   - **Close `#668`** (already fixed & guarded on verify path; slug scanner collides with domain names).
   - **No scanner for `#669`** (Bun `1.4.4` already exits `1`; just fix the 12 stale `.claude/` doc strings).
   - **No new script for `#672`** (validate `patternMatches(decl.argv, c.json.argv)` inside `replayRecording()` itself).
   - **No new script for `#671`** (1 GritQL file under `biome.json` `overrides` runs in `1.4ms` inside existing `bun run lint`).

---

## 4. Material forks

### Fork F1: `#633` concurrency control & consumer boundary
- **1a (Recommended)**: **(i)** Extend `run-verify-stages.ts` (or core stage invocation) with a bounded worker pool over `framework:verify:core`'s 17 lanes (`defaultConcurrency = clamp(1, min(cpus, floor(memAvailableGiB / 3.5)), laneCount)`, overridable via `TAMDOMA_VERIFY_JOBS`), preserving `--no-exit-on-error` completion and per-lane failure reporting; replace literal `bun run --parallel` / script-list pins in `run-with-root-state-guard.test.ts` and `verify-aliases.test.ts` with behavioral tests (lock `4a`). **(ii)** Delete leaked `framework:verify` / `hooks:typecheck` / `skills:scan` commands from the 4 consumer skill docs.
  - *Could break/invite*: Under-estimating per-lane peak RSS if two Playwright-heavy lanes (`test:cf-workers-deploy`, `rest-d`, `hooks:selftest --parallel=8`) co-schedule on low RAM; mitigated by capping inner `hooks:selftest` `--parallel` when `TAMDOMA_VERIFY_JOBS` is low or budgeting ~3.5–4 GiB per active lane.
- **1b**: Fixed static waves (the closed `verify-core-waves` model) without `MemAvailable` scaling or consumer `SKILL.md` cleanup.
  - *Breaks*: Still OOMs when free RAM is 4 GB (`#633`), throttles 123 GiB servers, and leaves `write-satellite-content` running `framework:verify` on client repos.
- **1c**: Switch `framework:verify:core` to `--sequential`.
  - *Breaks*: Pushes merge verify on the 123 GiB Akrogon host from `~11 min` to `~41 min` (`2450s`).
- **Pick**: **1a** — restores missing balancing loop B1 and removes R4's cross-boundary leak while keeping 123 GiB host merge times fast.

### Fork F2: `#665` typecheck scope & tsconfig consolidation
- **2a (Recommended)**: Remove `.claude/**/tests/**` from `tsconfig.hooks.json` `exclude`, align compiler options (`"types": ["bun", "node"]`, `"lib": ["ES2023", "DOM"]`, bundler/extension support as needed for cross-imported helpers), fix all `506` strict errors in `.claude/hooks/tests/**` (and `0` in `.claude/workflow/**`), and **delete** `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json`, and `hooks:typecheck:state-fixtures`. Keep `.claude/skills/**` tests (`585` files), `integrations/**` (`84`), and `.claude/workspaces/**` (`54`) explicitly out of scope for this chart.
  - *Could break/invite*: Touches ~115 files in `.claude/hooks/tests/**`, creating rebase surface with in-flight hook-test leaves.
- **2b**: Wire `tsconfig.tests.json` (`strict: false`) into `package.json`.
  - *Breaks*: `strict: false` disables `strictNullChecks`, generating `232+` false `TS2339` union-narrowing errors in `.claude/hooks/**` while failing to catch nullability and excess-property defects.
- **2c**: Typecheck all `1,163` unchecked `.ts` files repo-wide in one leaf.
  - *Breaks*: Unbounded blast radius across 30+ skills and active Astro/SEO leaves.
- **Pick**: **2a** — fixes `#665` at strictness parity with `hooks:typecheck` and `skills:typecheck` (#621) while deleting 2 redundant configs and 1 verify script.

### Fork F3: `#670` consumer test/fixture stripping boundary & contaminated recordings
- **3a (Recommended)**: Strip non-production surfaces (`issues`, `learnings`, `**/*.test.*`, `**/*.spec.*`, `.claude/**/test/**`, `.claude/**/tests/**`, `.claude/**/fixtures/**`) inside `createReplayConsumer` (`satellite-replay-consumer.ts:191-195`); resolve `offlineLedgerInitSpawn`'s `init-preload.ts` (`:369`) from `FRAMEWORK_ROOT` (or copy it beside `TRAP_SOURCE`); delete the `15` per-driver `STRIP_RELS`/`REPLAY_TEST_RELS` blocks across `createReplayConsumer` callers. Also strip tests/`learnings` in `createAcceptanceConsumer` (`context-acceptance-consumer.ts:341`), staging `composition-spine/scripts/capture.ts`'s `family/` inputs into `.temp/` (or keeping `createAcceptanceConsumer` fixture-strip scoped to `recordings/` + `*.test.*` if `composition-spine` handoff paths must stay unchanged). Do **not** re-capture existing recordings in this chart (hard limit: no paid calls); record the `backlink-audit-spine` / `client-voice-spine/ecommerce` / `composition-spine` contamination findings for operator re-capture grant when those spines next change.
  - *Could break/invite*: Any driver that implicitly executes a helper inside `.claude/**/test(s)/**` in `consumerRoot` fails fast at driver launch (caught immediately by unit tests of `createReplayConsumer` + `offlineLedgerInitSpawn`).
- **3b**: Post-capture transcript scanner only (leave `git archive HEAD` intact).
  - *Breaks*: Violates lock `3a`; wastes paid `claude -p` runs only to reject them afterward.
- **3c**: Opt-in `{ stripTests: true }` flag on `createReplayConsumer`.
  - *Breaks*: Leaves 18+ existing drivers unstripped unless manually maintained.
- **Pick**: **3a** — makes oracle files unreachable by construction at the single producer and deletes 15 boilerplate strip lists.

### Fork F4: `#671` exit-handler cleanup & Biome GritQL scoping
- **4a (Recommended)**: Convert all `5` `*.test.ts` files (`composition-page-map.test.ts:33`, `css-layer-imports.test.ts:28`, `verify-form-delivery.test.ts:21`, `validate-handoff-schema.test.ts:1838,3356`, `context-embed.test.ts:114`) to `afterAll` (moving `validate-handoff-schema.test.ts:3355` `afterAll` registration *before* `writeRouteFixtureSkill()` so a setup throw cannot dirty `.claude/skills/`), update `fixture-install/index.mjs` + `fixture-install.test.ts:91` so `bun:test` callers do not rely on `process.on('exit')`, and add `.claude/scripts/no-exit-in-bun-test.grit` under `biome.json` `overrides` scoped to `["**/*.test.ts", "**/*.test.js", "**/*.test.mjs", "**/*.spec.ts", "**/*.spec.mjs"]` (also adding `**/*.test.{js,mjs}` to `biome.json` `files.includes` or keeping `.ts` if JS lint hits unrelated rules — verify during leaf).
  - *Could break/invite*: Adding `.test.js`/`.test.mjs` to `biome.json` `files.includes` could surface unrelated `recommended` lint errors in legacy `.test.mjs` files unless standard linter rules are kept off for `.js`/`.mjs` in that override.
- **4b**: Global GritQL plugin in top-level `biome.json` `plugins`.
  - *Breaks*: Flags `24` valid standalone CLI scripts and preloads (`verify-variant-parity.ts:311`, `spec-sandbox-preload.ts:18`, `context-acceptance-consumer.ts:122,212`).
- **4c**: Fix the 5 test files with no GritQL rule.
  - *Breaks*: `css-layer-imports.test.ts:28` was copy-pasted *today* (`2026-11-18`); without the `1.4ms` override plugin in existing `biome lint`, copy-paste recurrence will continue.
- **Pick**: **4a** — fixes every live leak, closes the recurrence loop inside existing `bun run lint` (`0` new scripts), and avoids false positives on CLI scripts (verified in temp Biome `2.5.13` probe: `1.37ms`, `0` false positives).

### Fork F5: `#672` `cases.json` vs `case.json` drift enforcement
- **5a (Recommended)**: Validate inside `replayRecording()` (`recording-replay.ts:102-106`): whenever a `cases.json` declaration matches the active `pinBase` and a corresponding `case.json` candidate exists, assert `decl.version === pinVersion` and `patternMatches(decl.argv, candidate.json.argv)` (throwing `recording-declaration-drift` naming the case, declared pattern, and recorded argv). Add one good + one drifted-declaration test in `recording-replay.test.ts` (lock `4a`).
  - *Could break/invite*: Adds ~10 lines of in-memory token comparison over at most 38 cases (`<0.1ms`).
- **5b**: Delete `cases.json` `argv` and match callers directly against `case.json` `argv`.
  - *Breaks*: `case.json` stores literal capture probe names (`probe-20261016-c1-std-uploads`), which cannot match caller-supplied dynamic bucket/db names (`my-test-bucket`) without `{slot}` placeholders.
- **5c**: New standalone `verify-cases-json.ts` script in `package.json` / `framework:verify:cheap`.
  - *Breaks*: Violates locks `2a`/`3a` by growing Stock S1 when the single reader (`replayRecording`) already loads both files.
- **Pick**: **5a** — enforces the invariant at the single reader with zero new scripts and turns silent `recording-missing` misdirection into an exact root-cause error.

### Fork F6: `#668` and `#669` disposition
- **6a (Recommended)**: **Close `#668`** at chart level (`verify-variant-parity.ts:309` already fixed at HEAD; verify path already guarded by `scratch-root-inventory.test.ts:390` + checkout-guard; slug scanner fails lock `3a` due to domain-name collisions like `client-handover`). For **`#669`**, fix the `12` stale `.claude/` doc/comment paths (`./.claude/...`) alongside adjacent touches and **add no prose scanner**, because Bun `1.4.4` already exits `1` with an explicit `./.claude/...` diagnostic.
- **6b**: Add static scanners for `issues/` slugs in `.claude/**` (`#668`) and `bun test .claude/` strings (`#669`).
  - *Breaks*: False-positives on legitimate skill/domain names and historical records while growing check stock for non-bugs.
- **Pick**: **6a** — directly honors locks `2a`, `3a`, and `6a`.

---

## 5. Pitfalls over the work's lifetime and what removes each

1. **Main-checkout `node_modules` corruption masking `tsc` truth**: Main checkout currently has an untracked `node_modules/@types/@types` self-symlink (`TS2688` when `types` is omitted) and lacks `node_modules/@types/babel__traverse` (`skills:typecheck` exits `2` on `verify-secret-env-index-shared.ts:2,107` in main checkout while clean Akrogon worktrees pass). *Removal*: Pin explicit `"types": ["bun", "node"]` in `tsconfig.hooks.json` and run all leaf proofs in clean worktrees after `bun install --frozen-lockfile`.
2. **Orphaned child trees on stage/lane interrupt**: `hooks:selftest` and Playwright lanes spawn nested worker trees; killing only a top-level `bun run` child on `SIGTERM`/`SIGINT` can leave browsers/workers running. *Removal*: Spawn each bounded lane in its own process group (`detached: true`) in `run-verify-stages.ts`, forward signals to `-child.pid`, and keep the `run-with-root-state-guard.test.ts:512-550` signal tests green.
3. **Stripping breaking `offlineLedgerInitSpawn` or `composition-spine`**: `satellite-replay-consumer.ts:369` preloads `.claude/skills/arch-plan-satellite-network/test/init-preload.ts` inside `consumerRoot`, and `composition-spine/scripts/capture.ts` (`handoff.json:27-48`) references `.claude/hooks/tests/fixtures/composition-spine/family/...` inside `CONSUMER`. *Removal*: Point `offlineLedgerInitSpawn` at `FRAMEWORK_ROOT` (or copy `init-preload.ts` like `TRAP_SOURCE` at `:201`), and stage `composition-spine` `family/` inputs into `.temp/` (or strip `recordings/` + `*.test.*` in `createAcceptanceConsumer` if `composition-spine` handoff paths are contract-pinned).
4. **`afterAll` hook timeouts under load**: `.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts:23-28` enforces explicit numeric timeouts on `afterAll(..., ms)` in `emdash-kit` because parallel I/O can stretch `rmSync` past Bun's 5s default. *Removal*: Pass an explicit timeout (`afterAll(cleanup, 30_000)`) when converting multi-root `rmSync` exit handlers in FS-heavy tests, and register `afterAll(cleanupRouteFixtureSkill)` *before* `writeRouteFixtureSkill()` in `validate-handoff-schema.test.ts:3355`.
5. **Merge conflicts with active `issues/open/` leaves**: `accepted-residue-close`, `shared-pack-recovery`, and `walk-rewind` (`akrogon status`: `plan.synthesis`) touch hook tests (`verification-gates.test.ts`, `validate-orchestrator-work.test.ts`, etc.), and `run-with-root-state-guard.test.ts:82-84` asserts `hooks:typecheck:state-fixtures` membership. *Removal*: Land small fast leaves (`verify-bounded-concurrency`, `bun-test-exit-cleanup`) before or cleanly rebased with the 115-file `hooks-tests-typecheck` leaf.

---

## 6. Proposed split (one leaf per root mechanism, lock `7a`)

- **Closed at chart level (no leaf)**: **`#668`** — `verify-variant-parity.ts:309` already uses `mkdtempSync(os.tmpdir(), ...)`, `scratch-root-inventory.test.ts:390` + checkout-guard already block verify-time `.temp/` writes, and a slug scanner fails locks `2a`/`3a`.

| Leaf | Root mechanism & seeds | Observable outcome | Real dependencies |
|---|---|---|---|
| **1. `verify-bounded-concurrency`** | **M1** (`#633`, plus `#669` fix in `dev-cf-pages-deploy/kit/quickref.md:83`) | `run-verify-stages.ts` runs `framework:verify:core` lanes through a memory/CPU-bounded pool (`TAMDOMA_VERIFY_JOBS` override + automatic `MemAvailable`/CPU cap) preserving `--no-exit-on-error` and stage lines; literal `bun run --parallel` / namespace pins in `run-with-root-state-guard.test.ts` and `verify-aliases.test.ts` are replaced by behavioral good/bad pool tests (including `TAMDOMA_VERIFY_JOBS=2` capping concurrent children to `<=2`); consumer skill docs (`write-satellite-content/SKILL.md`, `test-audit-technical-seo/SKILL.md`, `design-bootstrap-image-slots/kit/quickref.md`, `dev-cf-pages-deploy/kit/quickref.md`) no longer instruct live dispatches to run `framework:verify` / `hooks:typecheck` / `skills:scan`. | Independent (land before Leaf 2 to avoid `package.json` + `run-with-root-state-guard.test.ts` conflict). |
| **2. `hooks-tests-typecheck`** | **M2a** (`#665`) | `hooks:typecheck` (`tsconfig.hooks.json`, strict) typechecks all `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts` including `tests/**` with `0` errors (fixing `satellite-config-fixture.ts:9` / `orchestrator-wrapper.test.ts:33,93`, `gates.test.ts:13`, and remaining ~502 errors); `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json`, and `hooks:typecheck:state-fixtures` are deleted; a planted type error in a hook test fails `hooks:typecheck`. | Soft order **after Leaf 1 and Leaf 4** (shares `package.json` + `run-with-root-state-guard.test.ts:82-84` with Leaf 1, and `validate-handoff-schema.test.ts` + `context-embed.test.ts` with Leaf 4). |
| **3. `replay-consumer-isolation`** | **M3** (`#670`) | `createReplayConsumer` (and `createAcceptanceConsumer`) exclude tests, test fixtures/recordings, `issues/`, and `learnings/` from materialized consumers by default; `offlineLedgerInitSpawn` resolves `init-preload.ts` without reading a consumer `test/` path and still passes; the `15` per-driver `STRIP_RELS`/`SPINE_TEST_RELS` arrays are deleted; a good/bad consumer build test proves no `*.test.*` or `fixtures/` recording exists under `consumer.root`. | Completely independent. |
| **4. `bun-test-exit-cleanup`** | **M2b + residual doc hygiene** (`#671`, `#669`) | All `5` `*.test.ts` files (`composition-page-map.test.ts`, `css-layer-imports.test.ts`, `verify-form-delivery.test.ts`, `validate-handoff-schema.test.ts`, `context-embed.test.ts`) clean up via `afterAll` with zero `process.on('exit')` calls and leave zero new temp dirs; `fixture-install` documents/guards `bun test` `afterAll` disposal; `biome.json` `overrides` plugin `.claude/scripts/no-exit-in-bun-test.grit` fails a `*.test.*` file registering `exit`/`beforeExit` while passing standalone CLI scripts; remaining `11` `.claude/` doc/comment `bun test .claude/...` strings use `./.claude/...`. | Independent (land before Leaf 2 to avoid touching `validate-handoff-schema.test.ts` & `context-embed.test.ts` twice). |
| **5. `recording-declaration-invariant`** | **M4** (`#672`) | `replayRecording()` (`recording-replay.ts`) validates every loaded `cases.json` declaration against its matching `case.json` (`patternMatches(decl.argv, c.json.argv)` and `version`), throwing `recording-declaration-drift` on mismatch; `recording-replay.test.ts` passes all `53` live cases and fails a temp fixture with a drifted `{slot}` token with `recording-declaration-drift` rather than `recording-missing`. | Completely independent. |

---

## 7. Practitioner questions & surprises

### Surprising findings at HEAD
1. **Active copy-paste leak landed today (`2026-11-18`)**: `layer-import-check` (`9ed11cb185`, merged ~1 hour before this map) added `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts:28` with `process.on('exit', ...)` and no `afterAll`, copied straight from `composition-page-map.test.ts:33`.
2. **`#633` was triggered by a skill prompt ordering client content runs to execute `framework:verify`**: `write-satellite-content/SKILL.md:159` literally tells the live satellite content weaver to run `bun run framework:verify` before `run-verification-gates.ts`.
3. **`tsconfig.tests.json` (`strict: false`) breaks production code**: Disabling `strict` turns off `strictNullChecks`, causing `232` false `TS2339` union-narrowing errors in `.claude/hooks/**` files that compile cleanly under `strict: true`.
4. **Live oracle contamination already sits in committed recordings**: Read-only scan of `189` committed `*transcript*.jsonl` files caught `backlink-audit-spine` (`analysis-second`, `analysis-v1-prior`), `client-voice-spine/ecommerce/omit-fact/01-prep`, and `composition-spine/stage-2` reading `.test.ts` assertions, cross-suite fixtures, or prior recording outputs inside their consumers.
5. **`createFixtureRoot`'s exit-cleanup self-test (`fixture-install.test.ts:91-111`) tested the wrong runner**: It spawned `bun caller-throws.mjs` (where `process.on('exit')` fires) instead of `bun test` (where `process.on('exit')` never fires).
6. **Bun `1.4.4` already closed `#669`'s silent-zero-test pass**: `bun test .claude/...` now exits `1` with an explicit `./.claude/...` hint, yet `issues/open/built-link-orphans/built-link-orphans/plan.md` *today* still published 7 `bun test .claude/...` commands without `./`.

### Questions the chart should settle
1. **Target host floor for `#633`**: Is the supported zero-config floor a `16 GB` or `22 GB` machine with `~6–8 GB` `MemAvailable`? Setting ~`3.5–4 GiB` per concurrent core lane gives `2` lanes at `8 GB` free (`22 GB` busy desktop) and `17` lanes at `77 GB` free (`123 GiB` server), plus should `hooks:selftest`'s inner `--parallel=8` (`package.json:8`) also scale with `TAMDOMA_VERIFY_JOBS`?
2. **Contaminated committed recordings (`#670`)**: Since paid re-captures are out of bounds without an operator grant (`signposts.md` hard limits), should the chart log a follow-up seed/notice for `backlink-audit-spine` (`analysis-second`, `analysis-v1-prior`) where the child explicitly read `backlink-audit-spine.test.ts` and diffed prior outputs?
3. **Should `admin-factory-update` ship `framework:verify*` and `.claude/**/test(s)/**` to client repos at all?** Removing `framework:verify` from the 4 skill docs stops client dispatches from invoking it (`#633`), while stripping framework test suites from consumer installs would shrink client repos further in a separate packaging chart if desired.
4. **Hardcoded `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b` (`#668` adjacent)**: Leave untouched since `proof-34b` trust in `~/.claude.json` is path-keyed (`context-acceptance-consumer.ts:35-37`), or derive from `FRAMEWORK_ROOT`? (Recommendation: leave untouched here because Claude workspace trust in `~/.claude.json` is keyed to that exact absolute path.)
