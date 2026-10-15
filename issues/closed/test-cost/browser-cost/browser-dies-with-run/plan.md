# Plan: browser-dies-with-run

Brief: a browser a test starts ends when its test process ends for any reason, including SIGKILL.
Debate: off (`debate: "no"`); this synthesis is direct from brief + design + live surface.

## Decisions

- **D1 — Env-tag + detached reaper, not process groups or parent-pipe cleanup.** Every real
  browser spawn carries two env tags: `TAMDOMA_BROWSER_OWNER=<pid>.<uuid>` of its owner process
  and `TAMDOMA_BROWSER_RUN=<runKey>` when the run propagated one. Each tagged process also may
  carry `TAMDOMA_BROWSER_DIR=<runtime dir>` for post-kill cleanup. A detached, reaper-proofed
  helper process watches the owner pid; when the owner dies (SIGKILL, SIGTERM, or plain exit
  that skipped closeBrowser) the reaper scans `/proc/*/environ` for the dead key, kills every
  match, then removes the `TAMDOMA_BROWSER_DIR` it saw. `/proc` environ is inherited by all
  browser descendants (zygote/gpu/renderer), so one env match kills the whole tree; the reaper
  kills matches, never the still-alive lane. Design binds: "run owner identified and propagated
  from the top-level runner (run-test-changed.ts:431/:440), not assumed from parent-pipe
  cleanup". Foreclosed-by-design alternatives rejected: PR_SET_PDEATHSIG needs per-launcher C
  glue; cgroup membership is not portable to every dev box; polling a parent pipe dies with
  the wrong ancestor. Mechanism is implementer-owned per the design's held-disagreement
  resolution; this mechanism was chosen here because it is the only one that satisfies
  "SIGKILL of the top-level check runner while its lane child stays alive" and "a browser of
  an unrelated concurrent run survives" at the same time.
- **D2 — One shared library owns all of it**: `.claude/skills/_shared/libraries/browser-owner/`
  (`index.mjs` + `reaper.mjs` + tests). Exports:
  `ensureRunOwner()` (sets `process.env.TAMDOMA_RUN_ID` to `<pid>.<uuid>` when unset, spawns
  the run reaper watching that pid — called once by the top-level check runner),
  `ensureBrowserOwner()` (sets `process.env.TAMDOMA_BROWSER_OWNER` to `<pid>.<uuid>` when
  unset, spawns the owner reaper watching that pid — idempotent, called by every launch path),
  `browserEnvTags(runtimeDir?)` (returns the `{TAMDOMA_BROWSER_OWNER, TAMDOMA_BROWSER_RUN?,
  TAMDOMA_BROWSER_DIR?}` env delta a browser spawn gets, never writes `process.env`),
  `launchOptionsEnv()` (same delta shaped for Playwright `use.launchOptions.env`),
  `launchTestBrowser(chromium, options)` (calls `ensureBrowserOwner()`, then
  `chromium.launch({...options, env: {...process.env, ...options.env, ...browserEnvTags()}})`).
  `run-test-changed.ts` calls `ensureRunOwner()` before its two lane `spawnSync`s so every
  leaf lane inherits `TAMDOMA_RUN_ID`; lanes outside `test:changed` simply get no
  `TAMDOMA_BROWSER_RUN` tag and are covered by their own owner reaper.
- **D3 — page-measure tags its real Chromium spawn.** `launchBrowser` adds
  `...browserEnvTags(runtimeDir)` to the spawn env and `launchIsolatedBrowser` calls
  `ensureBrowserOwner()` before launching. `closeBrowser` is unchanged (the reaper is a no-op
  while the owner lives). Boundary held with flaky-test-fixes: it owns launch retry +
  review-variants scratch output in the same file (its plan.md:64-72); this leaf adds env lines
  only, preserves the retry/error contract verbatim, and rebases + reruns its proofs if that
  leaf lands first.
- **D4 — Playwright lanes tag through `use.launchOptions.env` + one config call.** Six
  configs get `use.launchOptions.env = { ...process.env, ...launchOptionsEnv() }` and a
  config-load `ensureBrowserOwner()`. Because `createFixtureRoot` copies the `test/` dir to
  tmp, configs import the helper via `process.env.TAMDOMA_BROWSER_HELPER ??
  <relative ../../_shared path>`; each `run.js` that copies fixtures exports the env var.
  Playwright-test lanes without a config (the four `.spec.mjs` under
  `.claude/workflow/scripts/e2e/` plus `test:e2e:*` scripts) get a minimal
  `playwright.config.ts` beside their spec and the `package.json` scripts gain `--config`.
- **D5 — Every direct `chromium.launch` call site under `.claude/` switches to
  `launchTestBrowser(chromium, opts)`** — one-line mechanical swap at all live sites:
  site-nav-e2e-run.ts:638/:640, variant-geometry.test.ts:136/:290,
  measure-text-contrast.ts:379, migrate-to-baseline.js:883 (CJS: `require` the helper),
  motion-runtime-fixtures.js:97 (CJS), mockup-video-playback.spec.mjs:375,
  unchanged-output.ts:750, verify-offer-tracking.ts:131, verify-variant-parity.ts:190,
  add-offer.ts:810, admin-session.ts:354, freeze-check.spec.ts:90,
  setup-claim.playwright.ts:143, spine.ts:730, client-acceptance.test.ts:192/:283.
  Mocks that stub `chromium.launch` (deploy-core.test.ts :7569) keep binding the same
  symbol shape because the wrapper returns `chromium.launch`'s real browser.
- **D6 — Adoption is a scan, not a convention.** `browser-owner.test.ts` greps `.claude/` for
  `chromium.launch(` and requires every hit to be either the one-line `launchTestBrowser`
  call or an explicit allowlist entry naming why it is exempt; a second clause greps every
  `playwright.config.ts` for `launchOptionsEnv` and every `run.js` that spawns `playwright`
  for `TAMDOMA_BROWSER_HELPER`. A new leaking path fails the adoption test before it can
  orphan a browser.
- **D7 — Reaper hygiene.** Poll interval 250 ms; when the owner dies it does one pass,
  sleeps 500 ms, then a second pass so a browser that was mid-`clone` during the first pass
  still dies. The reaper never kills its own pid and never removes a dir that is not under
  `os.tmpdir()` or equal to `/`. Owner key embeds pid+starttime+uuid read from
  `/proc/<pid>/stat` field 22, so a recycled pid cannot satisfy the liveness check.
- **D8 — New leaf `test:browser-owner`** in `package.json` + `framework:verify:cheap`,
  ownership row in `test-changed-ownership.json`, and `test-changed-paths.json` regenerated
  with `bun run test:changed-paths:write`.

## Read-first paths

- `.claude/skills/_shared/libraries/page-measure.mjs` — launch :309-386, isolated :389-414,
  close :416-422 (the leaking spawn)
- `.claude/workflow/scripts/run-test-changed.ts` — `runCli` :356+, lane spawns :431/:440
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` — pw launch :638, page-measure :557
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — copies `test/` to tmp (why D4 needs the env fallback)
- `.claude/skills/dev-build-astro/test/*/playwright.config.ts` (5) +
  `test-audit-design-impeccable/test/motion-probe/playwright.config.ts` (six fixed-port configs, D4)
- `.claude/workflow/scripts/test-changed-ownership.json` + `test-changed-paths.json`
- `docs/reference-index.md`, `learnings/LESSONS.md` (env-pin fixtures need real cwd, 2026-10-10)

## Needed interfaces

- `browser-owner/index.mjs` exports (D2): `ensureRunOwner()`, `ensureBrowserOwner()`,
  `browserEnvTags(runtimeDir?)`, `launchOptionsEnv()`, `launchTestBrowser(chromium, options)`.
- `browser-owner/reaper.mjs` — `node reaper.mjs <watchPid> <watchStarttime> <envName> <envValue>`
  spawned detached by both ensure* helpers; scans `/proc/*/environ` after the watched pid dies.
- Env contract: `TAMDOMA_RUN_ID` (run-scoped, inherited only), `TAMDOMA_BROWSER_OWNER`,
  `TAMDOMA_BROWSER_RUN`, `TAMDOMA_BROWSER_DIR` (browser-scoped, never in `process.env`),
  `TAMDOMA_BROWSER_HELPER` (absolute helper path override for fixture copies).

## Checklist

### Wave 1

- **W1-U1 owner machinery** — owns `.claude/skills/_shared/libraries/browser-owner/{index.mjs,
  reaper.mjs,browser-owner.test.ts}`, `.claude/skills/_shared/libraries/page-measure.mjs`,
  `.claude/workflow/scripts/run-test-changed.ts`. Implements D1-D3, D7. No shared test
  resource; prerequisite of everything else.

### Wave 2 — all depend on W1-U1

- **W2-U1 Playwright lanes** — owns the six `playwright.config.ts` files, the new
  `.claude/workflow/scripts/e2e/playwright.config.ts`, `package.json` `test:e2e:*` script
  lines, `test/motion-probe/run.js`, `test/{lead-trigger,hero-small-h1,action-activation,
  mpa-navigation}/run.js`. Implements D4.
- **W2-U2 direct-launch wrappers** — owns the `chromium.launch` sites in D5.
  Implements D5.
- **W2-U3 leaf wiring** — owns `package.json` (`test:browser-owner` + `framework:verify:cheap`),
  `test-changed-ownership.json`, `test-changed-paths.json`. Implements D8.
  (`package.json` conflicts with W2-U1 by ownership convention — merge this unit into W2-U1
  if the reviewer enforces one owner per file.)

Docs affected: `page-measure.mjs` header comment gains the owner-tag contract line; no other
agent or human doc changes (the launch API surface is unchanged).

## Acceptance evidence

| Criterion | Proof | Command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1: SIGKILL owner -> browsers+descendants gone <10s, unrelated run survives | `browser-owner.test.ts` "SIGKILL of the direct browser owner": child A via `page-measure`, child B same path; kill -9 A, assert A's tag matches gone and B's survives | `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` | owner death leaves a tagged browser or kills the sibling run | minutes | page-measure spawn env, reaper, helper |
| 1: SIGKILL top-level runner, lane child stays alive | same file, "SIGKILL of the run owner": fake runner calls `ensureRunOwner` + `runCli`, lane child launches; kill -9 runner; asserts run-tagged browsers gone, lane pid alive | same | run-scope reap missing or wrong (also kills lane) | minutes | run-test-changed, helper |
| 2: page-measure + chromium.launch + playwright-test lanes | same file: wrapper child + real `playwright test` fixture lane, browser killed on owner kill; plus page-measure in C1 | same | any of the three launch paths leaks | minutes | helper, configs, wrapper |
| 2: no new leaking path | same file, "adoption": source scan requires every `chromium.launch(` to be `launchTestBrowser`, every playwright config `launchOptionsEnv`, `run-test-changed` `ensureRunOwner`, leaf wired | same | a new or missed launch path ships untagged | seconds | any `.claude` browser spawn or config edit |
| 3: SIGTERM + normal exit skipping closeBrowser | same file: `child.kill('SIGTERM')` and `process.exit(0)`-without-closeBrowser cases end with no tagged browser and no runtime dir | same | non-SIGKILL deaths leak or leave the runtime dir | minutes | reaper, page-measure |
| 4: normal end leaves no browser and no runtime dir | existing `page-measure-lifecycle.test.ts` "isolated browser cleanup after success/failure" + the playwright lane case ending in `browser.close()` asserting zero leftovers | `bun test ./.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts` + this leaf | normal-close path regresses into a leak or stray dir | minutes | closeBrowser, configs |
| 5: test_changed + cheap pass | `checks.test_changed` then `checks.cheap` (cheap gains `test:browser-owner`) | existing `checks` commands | selection breaks, new leaf or wiring regresses | hours | any leaf-owned path |

Every proof command uses only `bun test` against repo files plus the installed `akrogon`
checks; the playwright fixture uses the already-shipped `playwright` CLI and the repo's
installed `@playwright/test`. No new machinery.

## Red evidence (captured pre-implementation, `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`)

- C1/C3 (page-measure + SIGKILL/SIGTERM/exit cases): `browser pid <pid> carries
  TAMDOMA_BROWSER_OWNER — Received: null`.
- C1 run-owner case: `timed out waiting for <tmp>/run-owner-*/lane/ready.json`
  (runner import of the missing helper aborts the lane spawn).
- C2 wrapper + C4 playwright-close cases: `lane exited 1 … Cannot find module
  '…/libraries/browser-owner/index.mjs' from '<tmp>/pw-launch-*/lane.mjs'` and the
  same for `pw-close-*/lane.mjs`.
- C2/C5 adoption: `expect(offenders).toEqual([]) — Received +17` naming every
  unwrapped `chromium.launch` site plus the untagged configs and un-wired leaf.
- The reds also leaked real browsers on this host (the bug under test), swept by
  the test's afterEach pid/dir cleanup.

## Implementation notes

2026-10-14:

- D4 gains four minimal configs, not one shared e2e config: `playwright test` only
  auto-discovers a config in cwd, and each `test:e2e:*` spec lives in a different dir
  (emdash-kit, declared-surfaces, dev-build-emdash/test, workflow/scripts/e2e). The
  adoption test's config list was extended to all 10 dirs (Test-Change commit).
- D7 refinement: the reaper removes each killed process's `TAMDOMA_BROWSER_DIR` when
  set, else the `--user-data-dir=` value parsed from its own cmdline, only when the
  path sits under `os.tmpdir()`. Playwright's per-launch profile dir is unknown before
  launch, so the cmdline parse is the only dir cleanup available for those lanes.
- `index.d.ts` ships beside `index.mjs` so strict-TS consumers (run-test-changed.ts,
  the .ts configs) typecheck the helper import.
- Configs resolve the helper as `process.env.TAMDOMA_BROWSER_HELPER ?? <relative
  ../../_shared path>`; formspark's fixture config guards on the helper existing so a
  consumer repo that copies the fixture without `_shared` skips tagging rather than
  failing at config load.

2026-10-14 (wave-2 landing):

- Playwright 1.63 verified behavior: `use.launchOptions` reaches `chromium.launch`
  (proven via an `args` probe landing on the browser cmdline) and its `env` REPLACES
  the browser environ wholesale (a `env: {X_PROBE}` probe gave the browser a 1-entry
  environ). So every config sets `TAMDOMA_BROWSER_OWNER` (and `TAMDOMA_BROWSER_RUN`
  when a run key is inherited) on `process.env` in its preamble AND passes
  `env: { ...process.env, ...launchOptionsEnv() }` — the spread is load-bearing, not
  additive.
- CommonJS config dirs (formspark, emdash-kit, dev-build-emdash/test,
  workflow/scripts/e2e) cannot use the TLA/import.meta preamble: Playwright's
  require hook CJS-compiles the config and its `.mjs` imports. Those configs spawn
  `reaper.mjs` directly on `process.pid` (stdlib `spawn`, detached) and set the tag
  env themselves. An earlier spawnSync-child variant died with its child and would
  have left browsers unwatched.
- Lane reapers watch ONLY `TAMDOMA_BROWSER_OWNER` keyed to the lane pid; the
  `TAMDOMA_BROWSER_RUN` reaper belongs to the run owner (`ensureRunOwner`), matching
  index.mjs semantics (lanes never spawn a RUN-tag watcher, so a lane death cannot
  kill sibling lanes' browsers).
- The declaration file is `index.d.mts` (not `.d.ts`).
- `test-results/` at repo root is a runtime artifact from `bunx playwright` runs
  under load; not committed.

## Open limitations / boundaries

- A killed lane's browser dies only after the reaper's poll sees the dead pid; the 10 s
  bound has ~1 s of margin over the 250 ms + 500 ms reaper cadence.
- `bun install`-less ad-hoc `node`/`bun` scripts that spawn Chromium outside `.claude/`
  are outside this leaf's owned launch paths (brief owns only test-code spawns under
  `.claude/` plus page-measure).
- flaky-test-fixes owns page-measure launch retry + review-variants scratch output and the
  Playwright output paths; this leaf must not move them (design boundary, held disagreement C).
- No new proof machinery: the reaper is product code (it ships the fix), not test machinery.
