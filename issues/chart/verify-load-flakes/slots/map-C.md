# Territory map: verify-load-flakes (slot C)

## 1. Reproduction

### Test 1: `.claude/skills/test-verify/test/storefront-evidence.test.ts` (`test:meta-content-coverage`, `package.json:39`)
- **Fails under load: YES.** Historical flips in `akrogon flaky` (2026-11-18): `scroll-0 evidence is identical with and without card measurement` ×9, `image evidence records size, srcset choice, lazy state, bytes and remote flags` ×5; red verify pass `~/.akrogon/verify-passes/39b716f2-85b6-46b3-8712-5f66ae91b4fb/err:4189-4197,5653-5741` (`2026-11-18T13:26:02Z..13:37:05Z`, `wall_time=640.4s`, `exit_code=1`).
- **Unloaded baseline (2026-11-18T15:24:45+01:00):**
  - Command: `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts`
  - Result: `9 pass, 0 fail [35.63s]` (`first screen`: `11890.38ms`, `image evidence`: `0.16ms`, `scroll-0 evidence`: `11784.19ms`).
- **Live CLI load reproduction (2026-11-18T15:35:26+01:00):**
  - Command: `python3 /tmp/verify-load-flakes-c/repro-test1-netjitter.py` (invokes unmodified `bun test --isolate --test-name-pattern "^(image evidence|scroll-0 evidence)" ./.claude/skills/test-verify/test/storefront-evidence.test.ts` while applying 80 ms / 5 ms `SIGSTOP`/`SIGCONT` scheduling preemption slices to `defaultRun`'s Chromium `network.mojom.NetworkService` utility process).
  - Result: `0 pass, 2 fail [22.65s]`, reproducing `39b716f2` line-for-line:
    - `.claude/skills/test-verify/test/storefront-evidence.test.ts:173:50`: `error: srcset image not recorded` (`Received: undefined`).
    - `.claude/skills/test-verify/test/storefront-evidence.test.ts:266:22`: `expect(b.images).toEqual(a.images)` failed with `- "bytes": "unavailable", "current_src": "/product", "loaded": false, "natural_height": 0, "natural_width": 0, "state": "unobserved"` vs `+ "bytes": 7923, "current_src": "/assets/gallery-640w.png", "loaded": true, "natural_height": 360, "natural_width": 360, "state": "loaded"`.
- **Direct browser/HTTP ordering probe (2026-11-18T15:21:41+01:00):**
  - Command: `bun /tmp/verify-load-flakes-c/probe-capture.mjs` (drives real `launchIsolatedBrowser` + `openPage` + `setViewport` from `.claude/skills/_shared/libraries/page-measure.mjs` over `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html` with controlled 200 ms per-asset delays).
  - Result: reproduced **both** failure sub-modes seen across all 8 logged red runs in `issues/verify-runs.jsonl`:
    - *Sub-mode 1A (6/8 runs: `6072ca76`, `25209f10`, `04e581a3`, `ab3765e5`, `632e0092`, `39b716f2`)*: `openPage` navigates at default `780×437` and loads `/assets/gallery-320w.png`; `setViewport(360, 800)` triggers an unawaited post-load fetch of `/assets/gallery-640w.png`, leaving `currentSrc: ""`, `complete: false`, `naturalWidth: 0`, `rectH: 320` when `EXPR_IMAGES` runs.
    - *Sub-mode 1B (2/8 runs: `337cfb63`, `587b9166`)*: when `setViewport(360, 800)` runs before `gallery` sizes (Probe 3, 200 ms delay on `hero-1600.png` + `gallery-640w.png`), Chromium fetches `/assets/lazy-below.png` (`loading="lazy"`) at `+13 ms`, flipping `lazy-below.png` to `complete: true, naturalWidth: 400` (`state: "loaded"` instead of `"unobserved"`).

### Test 2: `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` (`test:satellite-update-discard`, `package.json:201`)
- **Fails under load: YES — and a timeout in one test deterministically corrupts the next test in the same file.** Seen in red verify pass `~/.akrogon/verify-passes/7a0e9268-8ee5-4926-8e5e-1754960039a3/err:3326-3456` (`2026-11-18T13:13:58Z..13:24:56Z`, `wall_time=635.0s`, `exit_code=1`) and 5 other runs across 4 files in `test:satellite-update-discard` (`issues/verify-runs.jsonl`: `e1bef0f0`, `b7fd15f5`, `8cab447c`, `e7d0c5a6`, `6b7beabb`).
- **Unloaded baseline (2026-11-18T15:24:45+01:00):**
  - Command: `bun test --isolate ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`
  - Result: `14 pass, 0 fail [4.55s]` (`a 0.3.0 ledger with named sites`: `732.40ms`; `partial reject succeeds`: `508.36ms`; `whole-network reject`: `310.06ms`; `all-open reject`: `258.02ms`).
- **Live load reproduction 1 — timeout + next-test `Received: 1` cascade (2026-11-18T15:26:35+01:00):**
  - Command: `systemd-run --user --scope -p CPUQuota=15% bun test --isolate ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`
  - Result: `11 pass, 3 fail, 2 errors [46.19s]`:
    1. `a 0.3.0 ledger with named sites... [5004.59ms]` -> `killed 1 dangling process`, `this test timed out after 5000ms.`, `# Unhandled error between tests: Expected: 0, Received: -1` (`.claude/skills/admin-satellite-discard/test/reject-branch.test.ts:42:26`).
    2. `partial reject succeeds... [5092.16ms]` -> `killed 1 dangling process`, `this test timed out after 5000ms.`, `# Unhandled error between tests: Expected: 0, Received: -1` (`:159:26`).
    3. Immediately following test `a crafted intent plus first-site-discarded... [2405.19ms]` -> `Expected: 0, Received: 1` (`:177:27`, non-timeout secondary failure identical in shape to `all-open reject returns reenter null [4283.51ms]` at `:308:27` in `7a0e9268`).
- **Live load reproduction 2 — exact named pair from `7a0e9268` (2026-11-18T15:29:35+01:00):**
  - Command: `systemd-run --user --scope -p CPUQuota=8% bun test --isolate --test-name-pattern "whole-network reject|all-open reject" ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`
  - Result: `0 pass, 2 fail, 2 errors [11.78s]`; `whole-network reject on 0.4.0 ... (L1) [5100.17ms]` `this test timed out after 5000ms.` + `Expected: 0, Received: -1` (`:284:27`).

### Test 3: `.claude/hooks/tests/verify-aliases.test.ts` (`hooks:selftest`, `package.json:8`)
- **Fails under load: NO.** Independently confirmed A's finding: its 2026-11-18 red was a deterministic wiring defect, not load.
- **Evidence from history and git:**
  - All four 2026-11-18 reds of `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names` in `issues/verify-runs.jsonl` (`d2515bc4` `layer-import-check`, `9963ec1e` `bfcache-window-events`, `59741d75` `built-link-orphans`, and `99042ddd` `accepted-residue-close` on `0d440eb721`) failed at `.claude/hooks/tests/verify-aliases.test.ts:454:5` in `148–160ms` with `missingCheap: [], missingNames: [], orphaned: []` and non-empty `unwired: [...]`.
  - In `99042ddd`, `akrogon log` shows `unwired: [".claude/workflow/scripts/residue-close-docs.test.ts"]`; commit `2f1ce72a0d` (`git show 2f1ce72a0`) wired `test:residue-close-docs` into `package.json:20,227`, and rerun `95d9a4ad` passed (`issues/closed/accepted-residue-close/accepted-residue-close/review-B.md`, sections `Mechanical merge repair: register the planned documentation test` and `Final merge verification and landing gate`).
  - `akrogon flaky` has **0 flips** for `verify-aliases` (the single `(script) hooks:selftest` flip on `2026-11-14` in `8dc7de93` was `git -C .../verify-8dc7de93... rev-parse HEAD` failing on worktree state, `akrogon log` of `check-verify-1794616263892-2315703.log`).
- **Live load checks (2026-11-18T15:24:45..15:26:32+01:00):**
  - Unloaded: `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` -> `31 pass, 0 fail [327.00ms]` (closure case: `101.52ms`).
  - `systemd-run --user --scope -p CPUQuota=35% env AKROGON_BASE=HEAD bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` -> `31 pass, 0 fail [1107.00ms]`.
  - `systemd-run --user --scope -p CPUQuota=15% env AKROGON_BASE=HEAD bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` -> `31 pass, 0 fail [2.64s]` (closure case: `1004.34ms` under `hooks:selftest`'s `--timeout=30000` at `package.json:8` — 30× headroom at 0.15 CPU).

---

## 2. Mechanism

### Test 1 mechanisms (`page-measure.mjs`, `site-capture.ts`, `product.html`, `storefront-evidence.test.ts`)
1. **Post-load `setViewport` triggers an unawaited responsive `srcset` candidate switch (`Sub-mode 1A`, 6/8 red runs):**
   - `.claude/skills/_shared/libraries/page-measure.mjs:1346-1348`: `measureOnce` calls `openPage(browser, url)` (`:1284-1288`), which opens `about:blank` and runs `navigate` at headless Chromium's default `780×437` viewport, **then** calls `setViewport(browser, target, width)` (`360×800`) after `window.onload` has already completed. (Notably, `:1278` already split `navigateTab` from `openPage` *"so callers can set viewport first"*, and `captureAnchor` at `:1586-1596` uses `openBlankTab` -> `setViewport` -> `navigateTab`, whereas `measureOnce` `:1346` and five sibling ops `:1451,1485,1543,1566,1614,1631` still navigate before resizing.)
   - `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html:29`: `<img class="gallery" src="/assets/gallery-320w.png" srcset="/assets/gallery-320w.png 320w, /assets/gallery-640w.png 640w, /assets/gallery-960w.png 960w" sizes="(max-width: 400px) 100vw, 320px">` evaluates `(max-width: 400px)` as `false` at `780px` (`sizes = 320px`), fetches `gallery-320w.png` before `load`, and then after `setViewport(360, 800)` flips `(max-width: 400px)` to `true` (`sizes = 360px > 320w`), queuing an asynchronous fetch of `/assets/gallery-640w.png` (often only initiated when `screenshot` at `page-measure.mjs:1363` forces a layout frame, as shown by `probe-capture.mjs` Probes 1 & 2).
   - `.claude/skills/_shared/libraries/page-measure.mjs:87-96,1313-1315,1362`: `settlePage` awaits `document.fonts.ready` and finishes finite animations, never awaiting non-lazy `!img.complete` elements, and runs *before* `screenshot`.
   - While `gallery-640w.png` is in flight under parallel CPU/IO contention, Blink keeps painting the previous `320×320` bitmap (so `png_sha256` at `.claude/skills/test-verify/test/storefront-evidence.test.ts:257` passed in all 8 logged failures) while reporting `img.complete === false`, `img.naturalWidth === 0`, and `img.currentSrc === ""`.
   - `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:373-386`: `toLocal(img.currentSrc || '')` passes `""` to `new URL("", location.href)`, resolving `""` to `location.pathname` (`"/product"`) and emitting `current_src: "/product", loaded: false, state: "unobserved", bytes: "unavailable"`.
2. **Below-fold `loading="lazy"` fixture image sits inside Chromium's `LazyLoadImageObserver` preload margin (`Sub-mode 1B`, 2/8 red runs: `337cfb63`, `587b9166`):**
   - `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html:15,17,29,31-33`: `<img class="gallery">` has no HTML `width`/`height` attributes (`rectH = 0` before image headers arrive), and `.below-fold` sets `margin-top: 1600px`.
   - At `360×800`, `<img src="/assets/lazy-below.png" loading="lazy">` sits at `rectTop = 1999px` before `gallery` sizes and `rectTop = 2319px` after `gallery` sizes (`probe-capture.mjs`).
   - Chromium's `LazyLoadImageObserver` preloads `loading="lazy"` images within `1250px` below the `800px` viewport on `4G` (`800 + 1250 = 2050px > 1999px`) and up to `2500px` on degraded RTT (`800 + 2500 = 3300px > 2319px`). Under load, `lazy-below.png` intermittently crosses that preload margin in one capture and not the other, failing `expect(b.images).toEqual(a.images)` (`storefront-evidence.test.ts:266`) or `expect(lazy.loaded).toBe(false)` (`:181`).
3. **Asymmetric memoization doubles `scroll-0`'s exposure (`storefront-evidence.test.ts:76-79,157,245-246`):**
   - `sharedDefault()` (`:78`) runs once and feeds `image evidence` (`:157`) and `scroll-0 evidence` (`:245`); `sharedNoCard()` (`:79`) runs a second independent capture read only by `scroll-0 evidence` (`:246`). When `defaultRun` hits 1A, both tests fail (5 flips); when `defaultRun` settles and `noCardRun` hits 1A or 1B, `scroll-0 evidence` fails alone (4 flips -> 9 total).

### Test 2 mechanisms (`package.json`, `fixture.ts`, `temp-project-root.ts`, `deployed-snapshot.ts`)
1. **Unconfigured 5,000 ms Bun default timeout over per-test multi-tree hashing + cold `bun` subprocess spawns:**
   - `package.json:201`: `"test:satellite-update-discard": "bun test --isolate ./.claude/skills/admin-satellite-discard/test/"` sets no `--timeout`, inheriting Bun's `5000ms` per-test wall-clock limit (whereas comparable subprocess suites set `--timeout=30000` at `package.json:8,54,55,131,140,215`; `bunfig.toml` `[test] timeout` is not honored by Bun per `issues/chart/merge-gate/forks/load-flakes.md`).
   - `.claude/skills/admin-satellite-discard/test/fixture.ts:34-39,202-246,356-436,502-576`: every one of the 52 tests across 7 files runs `createFixture()` (building 2 full site trees, SHA-256 `treeHash`, `currentBuildInputHashes`, `writeBuildRecord`, `writeSiteReview`, and `publishSnapshot` recursive copy + hash), often `rebuildCycleSite` × 1–2 (`:502`) and `rereview` (`:538`), plus 1–2 synchronous `spawnSync(process.execPath, [script, ...])` cold Bun subprocesses (`:430`). Normal verify-load durations are `800–1,815ms` per test (`7a0e9268/err:890-2943`), so a 3–4× CPU runqueue spike pushes whichever test is executing over `5000ms`.
2. **Out-of-order `cleanup()` clobbers global `process.env` across overlapping tests after a timeout (`Received: 1` cascade):**
   - When Test N exceeds `5000ms` inside `spawnSync`, Bun's watchdog kills the child (`killed 1 dangling process`), marks Test N failed, and **immediately starts Test N+1 in the same worker** while Test N's resumed frame throws `expect(-1).toBe(0)` (`# Unhandled error between tests`) and executes `finally { fix.project.cleanup(); }` (`.claude/skills/admin-satellite-discard/test/reject-branch.test.ts:284,299`).
   - `.claude/hooks/tests/harness/temp-project-root.ts:28-48`: `createTempProjectRoot` mutates process-global `process.env.CLAUDE_PROJECT_DIR` (`:32`) and `process.env.TAMDOMA_TEST_SPEC_ROOT` (`:35`), and `cleanup()` (`:43-44`) unconditionally restores Test N's saved pre-test values — overwriting the `process.env.TAMDOMA_TEST_SPEC_ROOT` that Test N+1 just set in `createFixture` (`fixture.ts:357`).
   - While Test N+1 is awaiting inside `createFixture` -> `buildSite` -> `publishSnapshot` (`fixture.ts:237` -> `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:20,111` -> `networkControlRoot`), `publishSnapshot` reads that clobbered `process.env.TAMDOMA_TEST_SPEC_ROOT` and writes deployed snapshots outside `fix.specRoot`. Test N+1's subsequent `fix.runReject` (`fixture.ts:424-435`, which passes `TAMDOMA_TEST_SPEC_ROOT: specRoot` explicitly to the child) then fails with exit code `1` (`UPDATE_BASELINE_MISSING`).

---

## 3. Systems

### Stocks and flows (measured from `package.json`, `issues/config.yaml`, `~/.akrogon/config.yaml`, `issues/verify-runs.jsonl`)
1. **Stock 1 — Active parallel verify demand vs fixed 32-thread host (`nproc = 32`, observed 15-min loadavg `69.08`):**
   - *Inflow*: `framework:verify:core` (`package.json:183`) spawns **17 parallel lanes at once** (`TAMDOMA_VERIFY_JOBS` unset -> `laneLimit = null` at `.claude/hooks/scripts/run-verify-stages.ts:144,240`), containing nested parallel pools (`hooks:selftest --parallel=8` at `package.json:8`, `test:render-satellite --parallel=4` at `:215`), ~12 Chromium-launching suites, and hundreds of `spawnSync("bun", ...)` subprocesses. Commit `22bd7438b2` (`issues/config.yaml`) removed `full: [verify]`, so merge verifies no longer serialize in Akrogon's `awaitLineTurn` (`~/.akrogon/releases/.../src/admission.ts:224-254`) and overlap with up to `max_active: 6` concurrent seats (`~/.akrogon/config.yaml`) running `cheap` (22 parallel scripts, `package.json:182`) and area checks.
   - *Outflow*: Process exit only after all 17 lanes complete (`--no-exit-on-error`, median merge wall time `585s` single, `748s` when two merge passes overlap).
2. **Stock 2 — Unbounded check growth & unguarded timing cliffs (`package.json`, `page-measure.mjs`):**
   - *Inflow*: `verify-aliases.test.ts:426-454` (`unwiredNewTests`, `findOrphaned`, `missingNames`) is a one-way ratchet: every leaf's new `.test.ts` file must join `framework:verify`, and nothing leaves unless its files are deleted. **65 of 77 `bun test` scripts** in `package.json` lack `--timeout` (5 s cliff), and **6 of 7 capture functions** in `page-measure.mjs` (`:1346,1451,1543,1566,1614,1631`) navigate before setting viewport.
   - *Outflow*: Reactive point fixes after enough merge bounces accumulate.
3. **Stock 3 — Wasted merge-verify runs & `akrogon flaky` counter (`issues/verify-runs.jsonl`, 2026-11-11..2026-11-18, `N = 260` merge runs):**
   - **36 of 260 merge runs (`13.8%`, ~1 in 7)** failed on a tree that subsequently passed unchanged (pure load flakes, turning ~11 min landings into ~23–25 min). Even at `concurrent_verify = 1` (`256` runs), `35` flaked (`13.7%`) because one 17-lane `core` run plus active seat checks already oversubscribes 32 threads.
   - **10 of 260 merge runs (`3.8%`, 4 on 2026-11-18 alone)** ran ~11 min of `core` only to fail `verify-aliases` (`unwired`, a `0.16s` check) because `verify-aliases` sits in `core` (`hooks:selftest`) rather than leaf `cheap` (`issues/config.yaml:8-12`).
   - `akrogon flaky` (`~/.akrogon/releases/.../src/flaky.ts:66-108`) is an open-loop sink: it logs historical red->green flip counts with zero feedback into gating, scheduling, or automatic repair intake.

### Reinforcing and balancing loops
- **R1 — Retry Load Amplification (Reinforcing):** Contention triggers a 5 s timeout or resize race at minute 11 -> merge slot reruns the entire 17-lane `framework:verify` -> adds ~11 CPU-minutes of 17-lane browser/subprocess load onto the same host -> elevates runqueue latency (`loadavg 59–69`) -> raises flake probability for peer checks and concurrent verify passes.
- **R2 — Check-Stock Ratchet (Reinforcing, `signposts.md` Taken 2a/3a):** Each leaf adds new subprocess/browser tests required by `verify-aliases` -> per-run process/browser count rises monotonically while CPU cores stay fixed at 32 -> per-worker CPU share shrinks -> 300–700 ms subprocess tests cross Bun's 5,000 ms default cliff and post-load browser races widen.
- **R3 — Timeout-Contamination Cascade (Reinforcing, intra-file):** One 5,000 ms timeout in `bun test` triggers out-of-order `temp-project-root.ts:43-44` `cleanup()` while the next test is mid-setup -> corrupts `process.env.TAMDOMA_TEST_SPEC_ROOT` -> manufactures a fake exit-code-`1` functional failure on the next test.
- **R4 — Late Wiring Discovery Rework (Reinforcing):** Leaf workers run `cheap` (`20s`), which omits `verify-aliases.test.ts` (`0.33s`) -> unwired test files escape to merge -> burn an 11 min `core` run -> 2-line `package.json` edit -> burn a second 11 min `core` run (~110 min wasted across 10 runs this week).
- **B1 — Retry Masking / Shifting the Burden (Balancing):** `requireGreenReceipt` (`~/.akrogon/releases/.../src/verify.ts:154-162,428-435`) accepts any green pass on `tree` even after an earlier red pass on the exact same `tree` -> immediate retry lands the leaf -> relieves acute pain while leaving the underlying race/cliff intact and silently incrementing `akrogon flaky`.

### Single-part removals that fix each class at the root
1. **Viewport-after-load class (`page-measure.mjs`):** Removing the 2-stage "navigate at `780×437` then resize" sequence (`openPage` + `setViewport`) in favor of `openBlankTab` -> `setViewport` -> `navigateTab` eliminates post-load `srcset`/media-query/layout invalidation across all `page-measure` callers without sleeps or retries.
2. **Timeout-contamination + 5 s cliff class (`temp-project-root.ts`, `fixture.ts`, `package.json`):** Removing parent-process `process.env` clobbering on out-of-order `cleanup()` in `temp-project-root.ts` (and avoiding `process.env` reliance in `fixture.ts`) eliminates the `Received: 1` cascade class across all 20+ suites using `createTempProjectRoot`; pairing `--timeout=30000` on `test:satellite-update-discard` with shared template-tree copying in `fixture.ts` cuts both the 5 s cliff and 52× redundant SHA-256 fixture builds.
3. **Late-wiring double-verify class (see Fork 5 / Part 6):** Running `verify-aliases.test.ts` (`0.33s`) in `cheap` instead of `core` removes 100% of unwired-test double-verify runs before merge starts.

---

## 4. Forks

### Fork 1: Leaf count
- **1a (Pick): One fix leaf** in `framework` repairing Test 1 and Test 2 at their root mechanisms (Test 3 requires no flake repair). Matches operator approval ("One fix leaf, approved by the operator", `INTAKE.md:5`); touched files are disjoint (`page-measure.mjs` + `product.html` + `site-capture.ts` vs `package.json` + `admin-satellite-discard/test/fixture.ts` + `temp-project-root.ts`) and share one full `framework:verify` proof.
- **1b: Two leaves** (browser capture vs satellite-discard timeout/env). *Breaks/invites:* doubles review/merge verify cycles (~25 min extra host load) with no dependency benefit.

### Fork 2: Fixing Test 1 (`storefront-evidence.test.ts` / `page-measure.mjs` / `product.html` / `site-capture.ts`)
- **2a (Pick): Set viewport before navigation (`openBlankTab` -> `setViewport` -> `navigateTab`) in `measureOnce` (`page-measure.mjs:1346-1348`) and its 5 remaining `openPage` -> `setViewport` siblings (`:1451,1485,1543,1566,1614,1631`) + settle non-lazy incomplete `<img>` elements (`load`/`error` + `decode()`) in `JS_SETTLE_BODY` (`page-measure.mjs:87-91`) + move `.below-fold` in `product.html:17` past Chromium's lazy-load margin (`margin-top: 3200px`, plus `width="320" height="320"` on `img.gallery` at `:29`) + return `""` for empty `img.currentSrc` in `toLocal` (`site-capture.ts:373-383`).**
  - *Why all parts belong together:* `openBlankTab` -> `setViewport` -> `navigateTab` makes `window.onload` wait for the *target* viewport's `srcset` candidate (`gallery-640w.png` at `360`, `gallery-320w.png` at `1440`) and eliminates double-fetching; `JS_SETTLE_BODY` covers images started by `load` handlers or media-emulation flips; and `product.html` **must** move `.below-fold` past `800 + 2500 = 3300px` because Probe 3 proved that setting `360×800` before `navigateTab` otherwise puts `lazy-below.png` at `1999px < 2050px` and loads it whenever `gallery-640w.png` takes `>13ms`. Zero assertions in `storefront-evidence.test.ts` are loosened.
  - *What it could break/invite:* Updates `measurementIdentity()` (`satellite-site-capture.ts:95-117`), which all tests compute dynamically (`satellite-site-capture.test.ts:120`, `run-fixtures.ts:6290`; `satellite-review-spine.test.ts` stubs site-1). Converting the 5 sibling ops in `page-measure.mjs` also closes the same class on `captureNavGroupsOpen` (which flaked in `6b7beabb` on 2026-11-18) and `measureHeaderFit`; if strict minimalism is preferred (`2a-narrow`), convert `measureOnce` only and record the 5 siblings.
- **2b: Keep `openPage` -> `setViewport` and only wait for `img.complete` in `settlePage` / `routeScrollEvidence`.**
  - *Breaks/invites:* Still fetches the wrong `780px` image first on every `360px` capture; races Blink's deferred resize task (`probe-capture.mjs` Probe 2 showed `img.complete === true` on stale `gallery-320w.png` right after `setViewport` until `screenshot` forced layout!); and leaves `Sub-mode 1B` (`lazy-below.png` loading in `337cfb63`, `587b9166`) unfixed.
- **2c: Loosen `storefront-evidence.test.ts` image comparisons or add capture retries.**
  - *Breaks/invites:* Violates the operator's verbatim lock ("not loosen them") and `merge-gate/forks/load-flakes.md` Taken 5a (forecloses retries).

### Fork 3: Fixing Test 2's 5,000 ms timeout (`package.json:201` + `admin-satellite-discard/test/fixture.ts`)
- **3a (Pick): Add `--timeout=30000` to `test:satellite-update-discard` in `package.json:201` AND pre-build/copy a reusable two-site baseline template directory per file in `.claude/skills/admin-satellite-discard/test/fixture.ts:356` (keeping real `spawnSync` CLI execution per `D9`).**
  - *Why this does not loosen the test:* `admin-satellite-discard/test/*.test.ts` makes zero wall-clock performance assertions; `5000ms` was merely Bun's unconfigured default when `--timeout=30000` (standard across sibling subprocess suites per `merge-gate/forks/load-flakes.md` Taken 2a, `package.json:8,54,55,131,140,215`) was omitted from `package.json:201`. Pre-seeding and `cpSync`-cloning the identical default two-site fixture cuts 52× redundant SHA-256 tree builds/snapshots (simplifying CPU/IO load on `rest-c`) while preserving byte-identical fixtures and real subprocess CLI calls (`D9`, `reject-branch.test.ts:5`).
  - *What it could break/invite:* Template caching in `fixture.ts` must key on `(networkId, newDomainSites)` or copy only the immutable base `buildSite` outputs before applying `openSites`/`closedSites`/`haltedSites`/`new Date()` readiness stamp (`fixture.ts:419-422`).
- **3b: Add `--timeout=30000` in `package.json:201` only (no `fixture.ts` template reuse).**
  - *Breaks/invites:* Still stops the 5 s flake across all 7 files with a 1-line runner change, at the cost of keeping ~4.5 s unloaded / ~46 s starved of avoidable SHA-256 fixture rebuilds. Acceptable fallback if `fixture.ts` caching is deemed unnecessary churn.
- **3c: Replace `spawnSync` (`fixture.ts:430`) with in-process `rejectSatelliteGate`/`discardUpdate` calls.**
  - *Breaks/invites:* Violates `D9` (`reject-branch.test.ts:5`, `fixture.ts:1`) and loosens CLI entrypoint coverage (`process.argv`, stdout formatting, exit codes).

### Fork 4: Fixing Test 2's post-timeout `process.env` corruption cascade (`temp-project-root.ts` + `fixture.ts`)
- **4a (Pick): Make `createTempProjectRoot` stack/ownership-safe on out-of-order `cleanup()` (`.claude/hooks/tests/harness/temp-project-root.ts:28-48`) AND remove live `process.env` dependence during async `createFixture` in `admin-satellite-discard/test/fixture.ts:237,357`.**
  - *Mechanism:* In `temp-project-root.ts`, track active roots in a module stack: if `cleanup()` runs for the active top root, restore `process.env` as today; if a newer root was created on top (after a `bun:test` timeout), pass the retired root's saved `previous*` down to the root immediately above it without clobbering `process.env`. Preserves `.claude/hooks/tests/temp-project-root.test.ts:39-81` while eliminating out-of-order `process.env` corruption for all 20+ callers.
  - *What it could break/invite:* None if LIFO behavior is preserved and unit-tested in `temp-project-root.test.ts` with an interleaved `A.create -> B.create -> A.cleanup -> B.cleanup` case.
- **4b: Leave `temp-project-root.ts` unchanged and rely on `--timeout=30000` preventing timeouts.**
  - *Breaks/invites:* Leaves the R3 cascade armed across the repo whenever any test times out or throws mid-async-setup.

### Fork 5: Placement of `verify-aliases.test.ts` (`cheap` vs `core`)
- **5a (Pick): Record as systemic follow-up in Part 6 (keep this leaf strictly to load-flake fixes)** — *unless* A chooses **5b** to include moving `verify-aliases.test.ts` into `framework:verify:cheap` (via `--path-ignore-patterns=.claude/hooks/tests/verify-aliases.test.ts` on `hooks:selftest`, matching `backlink-audit-spine.test.ts` at `package.json:8,165,182` and `verify-aliases.test.ts:496-503`).
  - *Trade-off:* **5a** honors strict scope discipline (Test 3 was not a load flake); **5b** eliminates 10 wasted 11-minute `core` runs/week (`~110 min` of duplicate full-verify load) at `+0.33s` in `cheap`, though it requires updating `verify-aliases.test.ts:382-399`'s own self-membership assertions.

---

## 5. Pitfalls

1. **Fixing `measureOnce` (`setViewport` before `navigateTab`) without moving `.below-fold` in `product.html` breaks `lazy-below.png`:**
   - Proven live (`probe-capture.mjs` Probe 3): at `360×800`, before `gallery-640w.png` arrives, `<img class="gallery">` has `0px` height and `lazy-below.png` (`margin-top: 1600px`) sits at `1999px < 2050px` (`800 + 1250`), causing Chromium to load `lazy-below.png` and fail `storefront-evidence.test.ts:180-181`.
   - *Removes it:* Raise `.below-fold` `margin-top` to `>= 3200px` in `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html:17` (and set `width="320" height="320"` on `img.gallery` at `:29`) so `lazy-below.png` stays `> 3599px` (past Chromium's `2500px` worst-case lazy-load margin at `vh = 800`), proven under a 200 ms delayed-asset test.
2. **`page-measure-lifecycle.test.ts:27` requires `capturePage(browser, url, 0)` to reject with `'set_viewport failed'` and clean up its tab:**
   - *Removes it:* Keep `setViewport` inside `const target = await openBlankTab(browser); try { await setViewport(browser, target, width); await navigateTab(browser, target, url); ... } finally { await closePage(browser, target); }` (`page-measure.mjs:1346-1418`).
3. **`storefront-evidence.test.ts:344-365` pins exact `blepsis` op and spawn counts (`14` `open_tab`, `2` `navigate` per route, `1` `serve`):**
   - *Removes it:* Reordering `open_tab -> navigate -> set_viewport` to `open_tab -> set_viewport -> navigate` issues the exact same ops over `blepsis serve` with zero extra tabs, navigations, or spawns.
4. **Hanging `settlePage` on broken (`404`) or lazy images (`page-measure.mjs:87-96`):**
   - *Removes it:* Only await `img` elements with `img.loading !== 'lazy' && !img.complete`, resolving on both `load` and `error` (`{ once: true }`), followed by `img.decode().catch(() => {})` when `img.naturalWidth > 0`. Lazy images stay untouched; `404` images resolve immediately on `error`; hung responses stay bounded by `evalOnPage`'s `OP_TIMEOUT_MS = 30000` (`page-measure.mjs:29`).
5. **Committed `finished-site-review` recordings (`products-drain-jetter-360.json:793`) contain `"current_src": "/products/drain-jetter"` on unloaded lazy images:**
   - Verified `.claude/hooks/tests/finished-site-review.test.ts:1-95,269-340`: pure replay over static recorded JSON (plus stub mode), never re-running live browser capture against recorded JSON, so fixing `toLocal("") -> ""` in `site-capture.ts:373` triggers no paid re-recording (`signposts.md` Needs N2).
6. **Freshness stamp in `admin-satellite-discard/test/fixture.ts:419-422` (`new Date().toISOString()`):**
   - *Removes it:* If `createFixture` copies a cached base template (Fork 3a), always write `network-deploy-readiness.json` with a fresh `new Date().toISOString()` per call so TTL checks never go stale.
7. **Breaking LIFO env restoration in `.claude/hooks/tests/temp-project-root.test.ts:39-81`:**
   - *Removes it:* Stack-based handoff in `temp-project-root.ts` (Pitfall-free for both nested LIFO `create A -> create B -> cleanup B -> cleanup A` and timeout-interleaved `create A -> create B -> cleanup A -> cleanup B`), proven by a dedicated interleaved unit test.

---

## 6. Outside the intake

1. **`blepsis` `getWsUrl` 1,000 ms `/json/version` probe turns CPU contention into non-retryable `browser_already_running` (repo: `blepsis`):**
   - Reproduced live on 2026-11-18 (`systemd-run --user --scope -p CPUQuota=15% bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts`): `page-measure.mjs:1037` runs `blepsis --port <port> list_tabs`; `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:547` (`applyPortOverride`) probes `/json/version` with a `5000ms` timeout and writes `browser-pin.json`, then `getWsUrl` (`cdp-core.mjs:507`) re-probes `/json/version` with a **`1000ms` timeout**. When that second probe exceeds `1000ms` under CPU load, `getWsUrl` sets `needsLaunch = true` (`:509,525`) and calls `launchBrowser()`, which sees the live `DevToolsActivePort` and throws `BrowserCoreError` `code: 'browser_already_running', retryable: false` (`:748`), defeating `bcTransient` (`page-measure.mjs:958`).
2. **`verify-aliases.test.ts` running in `core` instead of `cheap` caused 10 wasted full-verify runs (`~110 min`) in 7 days (`package.json:8,182-183`, `issues/config.yaml:8-12`):**
   - Four merge runs on `2026-11-18` alone (`d2515bc4`, `9963ec1e`, `59741d75`, `99042ddd`) ran ~11 min of `framework:verify:core` to discover an `unwired` new test file that `verify-aliases.test.ts` catches in `0.16s`. Moving `verify-aliases` into `framework:verify:cheap` eliminates that entire rework loop before merge.
3. **65 of 77 `bun test` scripts in `package.json` omit `--timeout` (5,000 ms Bun default):**
   - Subprocess-heavy suites without `--timeout` (e.g. `test:cf-pages-deploy` `:57`, `test:homepage-design` `:200`, `test:satellite-network` `:130`, `test:audit-satellite-network` `:34`, `test:emdash-*` `:56,62-64,219-222`) share the same 5 s cliff `test:satellite-update-discard` hit.
4. **Other active repeaters in `akrogon flaky` / `issues/verify-runs.jsonl` (36 same-tree flake merge runs out of 260 since 2026-11-11):**
   - `(script) test:remote-image` (13 flips total, 4 since 2026-11-11), `font gate at the browser boundary` (7/5/3/3/2 flips), `capture enforces its settle bound while a load handler blocks page tasks` (3 flips, hardcoded `<1800ms` wall-clock assertion), `(script) test:e2e:emdash-kit` (3 flips), `package chrome measurement > nav-group capture` (1 flip on `2026-11-18` in `6b7beabb` — covered if Fork 2a converts `captureNavGroupsOpen` at `page-measure.mjs:1543`).
5. **Unbounded default lane concurrency (`run-verify-stages.ts:144,240`) and passive `akrogon flaky` / `requireGreenReceipt` (`~/.akrogon/releases/.../src/verify.ts:154-162,428-435`):**
   - `TAMDOMA_VERIFY_JOBS` is unset by default (launching all 17 core lanes + inner `--parallel=8` / `--parallel=4` pools at once alongside `max_active: 6` seats), and `akrogon` accepts a green retry over a same-tree red pass without surfacing repeaters until manual review.
