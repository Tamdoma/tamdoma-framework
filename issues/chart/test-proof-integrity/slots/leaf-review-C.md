# Leaf review: test-proof-integrity — Slot C

Reviewed all 7 draft leaves against `forks/*.md` (`## Taken`) and `main` head `08e322db25`. Disagreements only.

---

## 1. `verify-load / client-skill-verify`
No objection.

---

## 2. `verify-load / verify-lane-limit`

- **`verify-load/verify-lane-limit/brief.md:15` (Criterion 3 Proof runs neither replaced test file)**
  - **Evidence**: `package.json:8,181,182` runs `.claude/hooks/tests/run-with-root-state-guard.test.ts` and `.claude/hooks/tests/verify-aliases.test.ts` inside `hooks:selftest` (`framework:verify:core`), not in `framework:verify:cheap`. `bun run framework:verify:cheap` executes zero tests in either file.
  - **Proposed rewrite (`brief.md:15` Proof)**:
    `Proof: the reviewing seat reads the replaced tests; bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/verify-aliases.test.ts and bun run framework:verify:cheap pass.`

---

## 3. `hook-tests-typecheck`

- **`hook-tests-typecheck/design.md:9,21,22` (Deleting `hooks:typecheck:state-fixtures` fails two unowned/unlisted hook tests at merge)**
  - **Evidence**:
    1. `.claude/hooks/tests/verify-aliases.test.ts:439-454` fails `AKROGON_BASE` merge verify with `missingNames: ['hooks:typecheck:state-fixtures']` when `"hooks:typecheck:state-fixtures": "tsc --noEmit -p tsconfig.hooks-tests-fixtures.json"` (`package.json:181,192`) is removed: `fileCoveredScripts` covers `bun test` only (`:434-440`), `runsOnlyDeletedFiles` inspects `bun`/`node`/`python3` only (`:275-283`), and `retiredUnderSkillsTypecheck` requires `token.includes('/')` and checks `tsconfig.skills.json` (`:294-319`). `design.md:21` does not own `verify-aliases.test.ts` (it has 0 TS errors at base) and `design.md:22` falsely states `verify-aliases.test.ts membership lists (read package.json, follow)`.
    2. `.claude/hooks/tests/hooks-verify-chain.test.ts:50` also pins `'hooks:typecheck:state-fixtures'` in `hooks:verify:core` (`expect(hasMember(value, member)).toBe(true)` at `:57`), which `design.md:9,21,22` misses (it also has 0 TS errors, so `"every .ts under .claude/hooks/ the new program reports"` does not grant ownership).
  - **Proposed rewrite (`design.md:9,21,22`)**:
    - `design.md:9`: add `and the hooks:typecheck:state-fixtures member assertion in hooks-verify-chain.test.ts:50`.
    - `design.md:21` (`Owned`): add `.claude/hooks/tests/verify-aliases.test.ts` (extending `tsc`-step retirement to `hooks:typecheck` / `tsconfig.hooks.json`) and `.claude/hooks/tests/hooks-verify-chain.test.ts`.
    - `design.md:22`: replace `verify-aliases.test.ts membership lists (read package.json, follow)` with `hooks-verify-chain.test.ts:50 (remove member pin) and verify-aliases.test.ts:304-319,441-444 (recognize retirement of a base tsc -p step whose files tsconfig.hooks.json now covers)`.

- **`hook-tests-typecheck/brief.md:5,13` and `design.md:7,24` (`tests/fixtures/*/scripts/*.ts` misses 12 non-data fixture `.ts` scripts)**
  - **Evidence**: At `08e322db25`, 12 real fixture helper/replay `.ts` files sit under `.claude/hooks/tests/fixtures/` outside `fixtures/*/scripts/*.ts`: `fixtures/spec-root-probe.ts`, `fixtures/agent-ledger/{cleanup-turn,lock-holder,reader-loop,recorder-once,writer-loop}.ts`, `fixtures/backlink-audit-spine/replay.ts`, `fixtures/client-voice-spine/{replay,review-plants}.ts`, `fixtures/context-acceptance/scratch-hook.ts`, `fixtures/size-fit/size-fit-copy.ts`, and `fixtures/unit-outcome/rendered-review/{build-review-cases,case-nav-labels}.ts`.
  - **Proposed rewrite (`brief.md:5,13`, `design.md:7,24`)**: Replace `tests/fixtures/*/scripts/*.ts` with "every `.ts` under `.claude/hooks/` (keeping `.claude/workflow/**/*.ts` in `tsconfig.hooks.json:15`) except the named fixture-data/negative-input subtrees under `.claude/hooks/tests/fixtures/` (`browser-policy/**`, `composition-spine/stage11-site/**`, `internal-gate-function/recordings/**`, `reader-consistency/project/**`, `schema-spine/{fixture-site,recordings}/**`)".

---

## 4. `blind-capture-consumer`

- **`blind-capture-consumer/brief.md:5,16` and `design.md:10` ("Each builder refuses a destination that already holds files" breaks `createAcceptanceConsumer` and fails two existing tests)**
  - **Evidence**: `createAcceptanceConsumer` (`.claude/workflow/scripts/lib/context-acceptance-consumer.ts:35-38,333-336`) operates on a fixed, reused path (`.temp/proof-34b/consumer`, keyed in `~/.claude.json`) and already runs `fs.rmSync(consumerRoot, { recursive: true, force: true })` (`:335`) under `consumer.flock` before extracting — so stale judges already cannot survive there. Making `createAcceptanceConsumer` refuse a non-empty `consumerRoot` breaks crash recovery and fails `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts:69-78` (8 workers sequentially rebuilding the same `f.consumer` without calling `dispose()`) and `:93-105` (`successor` rebuilding `f.consumer` after `SIGKILL` of `holder`). Only `createReplayConsumer` (`.claude/workflow/scripts/lib/satellite-replay-consumer.ts:189-194`) extracts without wiping or checking emptiness.
  - **Proposed rewrite (`brief.md:5,16`, `design.md:10`)**:
    - `brief.md:5` / `design.md:10`: `createReplayConsumer` refuses a destination that already holds files; `createAcceptanceConsumer` keeps its locked whole-folder `rmSync` before extraction so no prior file survives.
    - `brief.md:16`: `2. Building with createReplayConsumer into an evidence consumer destination that already holds a file fails with the destination named and extracts nothing, and rebuilding with createAcceptanceConsumer over a destination holding a prior excluded file removes it before extracting. Proof: the leaf's own builder tests.`

- **`blind-capture-consumer/brief.md:17` and `design.md:9,24,25` (Contradiction on `offlineLedgerInitSpawn`, unexercised Proof in Criterion 3, and unowned builder/staging tests)**
  - **Evidence**:
    1. `design.md:9` ("Couplings staged, not kept: `offlineLedgerInitSpawn` preload...") and `brief.md:17` ("without reading an excluded path inside it") contradict `design.md:25` ("`offlineLedgerInitSpawn` preloads `.claude/skills/arch-plan-satellite-network/test/init-preload.ts` inside the consumer (kept: not a `*.test.*` file; plan confirms)").
    2. `brief.md:17` claims *"Proof: their existing offline replay tests pass on the leaf's head"*, but at `08e322db25` **no existing offline test calls** `offlineLedgerInitSpawn` (only called in live drivers `run-satellite-{live-replay,update-replay,cadence-capture}.ts`), `capture-audit.ts:194`'s `seedTechPack(consumer)` (`backlink-audit-spine/replay.ts:286` calls a separate non-consumer `seedTechPack`), or `composition-spine/scripts/capture.ts` stage-6 (`composition-spine.test.ts:1606` reads committed `recordings/stage-6/` directly). Thus existing offline replay suites prove only `seedFixtureNetwork` (`satellite-replay-consumer.test.ts:212`) and leave the other three untested.
    3. `.claude/hooks/tests/recording-driver-inputs.test.ts:62-75` asserts `seedStage10Consumer` copies into `consumer/.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs` (inside the excluded `.claude/hooks/tests/fixtures/` tree), and `design.md:24` (`Owned`) omits `satellite-replay-consumer.test.ts`, `context-acceptance-consumer-lock.test.ts`, and `recording-driver-inputs.test.ts`.
  - **Proposed rewrite (`brief.md:17`, `design.md:24,25`)**:
    - `design.md:25`: align with `design.md:9` (`offlineLedgerInitSpawn` resolves `init-preload.ts` from `FRAMEWORK_ROOT` or stages it outside `test/`, and `composition-spine` `capture.ts` stages both stage-6 and stage-10 consumer inputs outside `.claude/hooks/tests/fixtures/`).
    - `design.md:24` (`Owned`): add `.claude/hooks/tests/satellite-replay-consumer.test.ts`, `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`, and `.claude/hooks/tests/recording-driver-inputs.test.ts`.
    - `brief.md:17`: `3. offlineLedgerInitSpawn, backlink seedTechPack, composition-spine consumer input staging and seedFixtureNetwork succeed against a built consumer without reading any excluded path inside it. Proof: direct offline unit tests against a built consumer in satellite-replay-consumer.test.ts, recording-driver-inputs.test.ts and a seedTechPack unit check, plus existing offline spine replay tests; no paid call.`

---

## 5. `bun-test-exit-cleanup`

- **`bun-test-exit-cleanup/design.md:11,17` (Nonexistent file paths in `Owned` and `Exclusions`)**
  - **Evidence**: `.claude/hooks/tests/composition-page-map.test.ts` and `.claude/hooks/tests/css-layer-imports.test.ts` (`design.md:17`) do not exist at `08e322db25`; the files live at `.claude/skills/dev-build-astro/test/composition-page-map.test.ts:33` and `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts:28`. `design.md:11` names `.claude/skills/_shared/fixture-install/index.mjs`; the actual path is `.claude/skills/_shared/libraries/fixture-install/index.mjs:66` (and its `bun:test` callers already dispose via `afterAll`/`afterEach`/`finally`).
  - **Proposed rewrite (`design.md:11,17`)**:
    - `design.md:11`: `.claude/skills/_shared/libraries/fixture-install/index.mjs` `createFixtureRoot` unchanged (its `bun test` callers already dispose via `afterAll`/`afterEach`/`finally`, and its plain-`bun` callers fire `exit`).
    - `design.md:17` (`Owned`): `.claude/skills/dev-build-astro/test/composition-page-map.test.ts`, `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts`, `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/context-embed.test.ts`, `learnings/history/2026-10-15-bun-test-never-runs-exit-handlers.md`.

- **`bun-test-exit-cleanup/brief.md:14` (Criterion 2 promises unowned repo-wide non-`exit` cleanup and proves via `framework:verify:cheap`, which runs 0 of the 5 owned files)**
  - **Evidence**: `brief.md:14` asserts *"every `bun test` file under `.claude/` that creates a temp root still removes it"* (spanning ~1,000 unowned test files not audited for non-`exit` teardown) and cites `Proof: bun run framework:verify:cheap passes`, whereas all 5 owned test files run only in `framework:verify:core` (`hooks:selftest`, `test:sb-arch-selftests`, `test:form-delivery` at `package.json:8,52,110-112,182,185`).
  - **Proposed rewrite (`brief.md:14`)**:
    `2. No bun test file under .claude/ registers cleanup on process.on('exit') or beforeExit, and validate-handoff-schema.test.ts and context-embed.test.ts pass and remove their temp roots on completion. Proof: bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/context-embed.test.ts ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts ./.claude/skills/dev-build-astro/test/css-layer-imports.test.ts ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts passes; the leaf report's grep across *.test.* under .claude/ shows zero exit/beforeExit cleanup listeners.`

---

## 6. `bun-test-path-args`

- **`bun-test-path-args/brief.md:13,14`, `design.md:11,17`, and `state.yaml:5` (Unblocked race with `client-skill-verify` on `quickref.md`, parenthetical scope excluding all 9 actual target lines, and `cheap` proof loophole)**
  - **Evidence**:
    1. At `08e322db25`, a full scan of `.claude/` for `bun test` with a bare dot-directory arg finds exactly `12` lines: `1` in `.claude/skills/dev-cf-pages-deploy/kit/quickref.md:83` (excluded in `design.md:11` as owned by `client-skill-verify`), `4` `Run:` header comments in test files (`satellite-review-spine.test.ts:23`, `arch-define-entity/test/business-name.test.ts:10`, `arch-define-entity/test/editorial-identity-e2e.test.ts:7`, `check-unit-outcome-proof.test.ts:22`), `5` `README.md` commands under `.claude/hooks/tests/fixtures/unit-outcome/**`, and `2` recording `meta.json` strings under `.claude/hooks/tests/fixtures/client-voice-spine/**`.
    2. Because `state.yaml:5` has `blocked-by: []`, if `bun-test-path-args` runs before `client-skill-verify` merges, `dev-cf-pages-deploy/kit/quickref.md:83` (a `kit` file, not a recording) still fails Criterion 2 (`brief.md:14`) while `design.md:11` forbids editing it.
    3. Conversely, `brief.md:14`'s parenthetical `(SKILL.md, kit, references, plan templates) ... except recorded transcripts and fixtures` excludes both the `4` `.test.ts` `Run:` comments and the `5` `fixtures/unit-outcome/**/README.md` commands, leaving `0` owned lines to fix (`design.md:17` expects ~`12`).
    4. In `brief.md:13`, `bun run framework:verify:cheap` does not run `verify-aliases.test.ts` (`hooks:selftest` is in `core`, `package.json:8,181-182`).
  - **Proposed rewrite**:
    - `state.yaml:5`: set `blocked-by: [client-skill-verify]` (or explicitly exempt `dev-cf-pages-deploy/kit/quickref.md` in `brief.md:14` naming `client-skill-verify`).
    - `brief.md:13` Proof: `Proof: bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts passes with one good and one broken fixture manifest case, and passes against the repo's package.json.`
    - `brief.md:14`: `2. No doc, README or Run: comment under .claude/ instructs running bun test .<dir>/... without ./, except committed recording artifacts (meta.json, transcripts). Proof: the leaf report's grep across .claude/ at its head lists only recording artifacts.`
    - `design.md:17` (`Owned`): `.claude/hooks/tests/verify-aliases.test.ts` and the `9` non-recording bare `bun test .claude/...` lines (`satellite-review-spine.test.ts:23`, `check-unit-outcome-proof.test.ts:22`, `arch-define-entity/test/{business-name,editorial-identity-e2e}.test.ts`, and `5` `.claude/hooks/tests/fixtures/unit-outcome/**/README.md` files).

---

## 7. `declared-argv-refusal`

- **`declared-argv-refusal/brief.md:14` (Criterion 2 Proof offers `framework:verify:cheap`, which runs zero `replayRecording` calls)**
  - **Evidence**: `test:recording-replay` (`package.json:54`), `test:cf-workers-deploy` (`:53`), and `test:cf-pages-deploy` (`:56`) all run in `framework:verify:core` (`:182,185`), never in `framework:verify:cheap` (`:181`). Offering `bun run framework:verify:cheap` in `"Proof: ... (bun run framework:verify:cheap or the suites the plan names)"` lets Criterion 2 pass without executing a single declaration check.
  - **Proposed rewrite (`brief.md:14` Proof)**:
    `Proof: bun run test:recording-replay and the Wrangler replay tests (./.claude/skills/dev-cf-pages-deploy/test/wrangler-replay.test.ts and ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts) pass on the leaf's head.`
