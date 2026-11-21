# Territory Map: suite-regrowth (slot C)

Date: 2026-11-21 · Host: 32 threads, 123 GiB RAM (`nproc`, `free -h`).
All timings grounded in `/home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl`, `issues/merge-attempts.jsonl`, the 2026-10-28 post-rebalance green log (`issues/closed/merge-verify-time/evidence.tar.zst` → `verify-lane-balance/implementation/check-verify-head-core-r6-1793199746271-2592803.log`, commit `1520752bf`), and two 2026-11-21 green merge logs (`issues/open/extraction-finding-owners/finding-producer/implementation/check-verify-1795232235591-1968259.log` and `producer-defect-stop/implementation/check-verify-1795239441520-1468325.log`, plus 5 additional 2026-11-21 open logs for cross-checking).

---

## 1. What Grew the Suite (2026-10-28 → 2026-11-21)

Total `framework:verify` wall time grew from **237.0 s (3.95 min)** on 2026-10-28 (4.4–5.0 min green median 11-02..11-06) to **768–773 s (12.8–12.9 min)** on 2026-11-21 (13.39 min median 11-20, 12.92 min 11-21).
- **`framework:verify:cheap`** barely moved: **15.9 s → 22.0–22.6 s** (+6.4 s), even after absorbing `test:satellite-fixture-network` (22.3 s) and whole-tree `skills:typecheck` (7.3 s).
- **`framework:verify:core`** grew **+527 s (+8.8 min)**: **221.1 s → 745.1–750.9 s**.
- Total parallel lane-work summed across all core lanes more than doubled: **1,731 lane-s (16 lanes) → 3,918 lane-s (17 lanes, 2.26×)**, creating both hard single-script walls and ambient CPU/disk contention (~30–100% inflation on unchanged suites such as `hooks:selftest` 86 → 180 s and `test:render-satellite` 47 → 119 s).

### Chronological cliffs (`issues/verify-runs.jsonl`, non-`compares`, `setup=0` green merge runs)
1. **11-06 → 11-08 (4.7 → 5.5–6.0 min)**: gradual additions (`raster-image-gate`, `network-design-draw`, `social-preview-card`) + load variance.
2. **11-11 → 11-12 (5.46 → 9.08 min — the +3.6 min cliff)**: three consecutive `admin-factory-update` leaves on 2026-11-12: `25b9ba5ad3` (`updater-install`, 5.5 → 6.12 m), `1ade05db39` (`drop-bun-pin`, → 7.06 m), `9646c4ba88` (`project-wrangler`, → 9.41 m).
3. **11-13 → 11-14 (9.34 → 10.66 min)**: `204fa70b68` (11 shared-library test files chained onto `test:audit-satellite-network`), `f54bb4c100` (`join-form-gate` 128 s test in `deploy-core.test.ts`), `11403d0d8f` (`test:emdash-routes` added to `rest-a`), `78d6739dd4` (`test:factory-update-proofs` + portable fixtures).
4. **11-18 → 11-19 (10.47 → 11.79 min)**: `44545779b6` (`pages-wrangler-home` expanded `project-wrangler.fixtures.ts` to 5 real `bun install`s + `wrangler-removed.fixtures.ts`), `31d01947e9` (`test:consent-ad-signals` +46 s in `rest-c`), `c89c9c2dc5` + `bfb5c2adcb` (`emdash-start-deadline` +186 s in `rest-a`).
5. **11-20 → 11-21 (11.79 → 13.39 / 12.92 min)**: `9ff40b2b0c`, `6c0bd1eec7`, `3f0280c27e` (`hero-first-paint` grew 54 → 132–210 s), `f03d2164b2` (`test:audit-live-site` +32 s in `rest-d`), plus ambient contention pushing `rest-b` to 745–751 s.

### Per-lane & per-script attribution (2026-10-28 vs 2026-11-21)

| Core lane / script | 10-28 (s) | 11-21 avg (s) | Delta (s) | Verified root cause (path / commit) |
|---|---:|---:|---:|---|
| **1. `framework:verify:rest-b`** *(sets wall)* | 209.6 | **748.0** | **+538.4** | |
| └ `test:factory-update` | 92.8 | **533.3** | **+440.5** | `.claude/skills/admin-factory-update/test/run-fixtures.ts:77` runs 60 `*.fixtures.ts` **serially in one process**. `25b9ba5ad3` (`run-factory-update.ts:658-676`) wipes `node_modules` and runs full `bun install --frozen-lockfile` with scripts on; `project-wrangler.fixtures.ts:88,102,133,168,172` (`9646c4ba88`, `44545779b6`) runs **5 real installs** (incl. `--backend=copyfile` full framework + 2 tool-folder wrangler installs + `skills:scan` + `lint`); `bun-pin-drop.fixtures.ts:91,114` (`1dedc71949`) runs **2 full-framework installs** incl. `ffmpeg-static` postinstall binary fetch; `transition-single.fixtures.ts:97,137` & `transition-five.fixtures.ts:125` run 3 more full-framework installs. |
| └ `test:satellite-network-plan` | 34.8 | **102.5** | **+67.7** | 14 files run serially (`package.json:136`, no `--parallel`): `network-plan.test.ts` 67.2 s (`replan c10` 29.7 s) + `one-client-link-e2e.test.ts` 20.9 s. |
| └ `drip-cadence` + `provider-discovery` + `factory-update-proofs` | 18.5 | **48.0** | **+29.5** | New replay/proof tests (`78d6739dd4` etc.). |
| **2. `framework:verify:rest-a`** | 212.3 | **473.5** | **+261.2** | |
| └ `test:emdash-kit` | 146.9 | **311.4** | **+164.5** | 18 files run serially (`package.json:64`, no `--parallel`). `c89c9c2dc5` (`local-dev-deadline.test.ts:15,91-152`) added **155.9 s** in 2 tests: 31 s config sleep in real Astro dev boot (104.3 s) + a **46 s `Bun.sleep`** at line 146 *after* already asserting `processesIn(dir) == []` (51.5 s). `bfb5c2adcb` (`local-dev-replace.test.ts`) added **30.1 s**. `local-dev.test.ts` is 89.0 s. |
| └ `test:emdash-routes` | — | **92.5** | **+92.5** | `11403d0d8f` appended 3 files (`add-offer-sitemap.test.ts` 45.6 s) sequentially onto `rest-a` (`package.json:190`). |
| **3. `framework:verify:rest-c`** | 215.0 | **442.8** | **+227.8** | (+261 s net after `satellite-fixture-network` 33 s moved to `cheap`.) 41 sequential scripts: `variant-parity` 64→102 s (+38 s), `homepage-design` 8→78 s (+71 s, 15 files no `--parallel`), `satellite-update-discard` 20→51 s (+31 s), `consent-ad-signals` 0→46 s (`31d01947e9`), `offer-tracking` 38→42 s, `cf-pages-deploy` 19→41 s (+22 s). |
| **4. `framework:verify:rest-d`** | 221.1 | **423.8** | **+202.7** | |
| └ `test:sb-hero-first-paint` | 53.6 | **170.8** *(132–210)* | **+117.2** | `dev-build-astro/test/hero-first-paint/run.js` spawns **~30+ sequential Playwright/Chromium node processes**: `9ff40b2b0c` added 7 cold font-shift runs (lines 201–249); `6c0bd1eec7` added ~14 reuse/invalidation runs (lines 469–585); `3f0280c27e` added simultaneous/sentinel-pool/viewport-order runs (lines 257–390). |
| └ `audit-live-site` + `satellite-content` + `remote-image` + `renderer-expectations` | 48.4 | **127.2** | **+78.8** | `f03d2164b2` (`audit-live-site` +32 s), 3 shared-lib files added to `satellite-content` (42 files no `--parallel`), `a5f36a1e7d` (`probe-ignore.js`), more frozen renderer versions. |
| **5. `test:audit-satellite-network`** | 94.0 | **381.1** | **+287.1** | **Two serial halves (`package.json:36`)**: (a) `run-fixtures.ts` grew ~90→**161.6 s** (+72 s; 7,545 lines, includes `dilutorServer` `/hang` 20 s timeout retried once = ~40 s at lines 169–171, 4047–4053 + 103 `runPerSite` / 45 `runNetworkComparison` / 11 `spawnSync`); (b) `204fa70b68` chained 11 `_shared/libraries/*.test.ts` serially after it = **+219.5 s** (no `--parallel`), led by `page-measure.test.ts` 159.3 s (two real 30 s timeout waits = 64.4 s) and `page-measure-runtime.test.ts` 34.0 s (`sleep 9` launch-fail = 31.1 s, lines 107–150). |
| **6. `test:satellite-network`** | 165.4 | **329.7** | **+164.3** | 39 files run serially (`package.json:135`, no `--parallel`). `a0348c225e` (`chain-capture-private-browser.test.ts`) added **132.3 s** (6 tests spawning ~15+ real `blepsis`/Chromium browsers; 2 tests alone = 63.0 + 59.2 s). Next files: `chain-recorded-audit` 45.5 s, `chain-capture-font-gate` 44.0 s, `satellite-ledger-concurrency` 33.5 s, `chain-timeout` 32.1 s. |
| **7. `test:cf-workers-deploy`** | 120.7 | **289.6** | **+168.9** | 11 files run serially (`package.json:56`, no `--parallel`). `deploy-core.test.ts` = 244.5 s: **one test** (`deploy-core.test.ts:8674`, `f54bb4c100`, `join prep hands the live candidate dist...`) takes **120.6–133.9 s (median 128.4 s) in 7 of 7 logs**, while its nearly identical twin at `:8695` takes **0.32 s**! Plus `capture defaults its settle bound to the current 30 s` (`:10860`) = **30.0 s** real hang. `emdash-build-site.test.ts` = 41.1 s. |
| **8–12. Other core lanes** | 406.0 | **694.4** | **+288.4** | `hooks:selftest` 86→180 s (5,930 tests/371 files, `--parallel=8`), `version-migration` 114→143 s, `render-satellite` 47→119 s (`--parallel=4`), `motion-probe` 109→115 s, `meta-content-coverage` 63→99 s, `form-delivery` 0→89 s (`4fc9ee53f0`). |

**Critical structural finding**: Five individual scripts now sit near or above 5 minutes **by themselves** (`test:factory-update` 8.9 m, `test:audit-satellite-network` 6.4 m, `test:satellite-network` 5.5 m, `test:emdash-kit` 5.2 m, `test:cf-workers-deploy` 4.8 m). **Lane rebalancing alone has a hard floor of ~9.3 min (`factory-update` + `cheap`).** Reaching ~5 min requires cutting internal bloat in these top scripts *and* parallelizing multi-file `bun test` suites *and* rebalancing `rest-a..d`.

---

## 2. Failed Merge Runs: Framework Scope vs Akrogon `merge-lanes` Scope

From `issues/verify-runs.jsonl` (Nov 12–21, non-`compares`, `setup=0`): **423 merge runs** total — **240 green (2,738.7 m)**, **183 red (1,931.8 m = 41.4% of merge run time)**, plus **21 `compares` base runs (214.1 m)**.

| Failure bucket (Nov 12–21) | Runs | Line time | Owner | Why / action |
|---|---:|---:|---|---|
| **Same-tree flakes** (red then green on identical tree) | 60 | 683.1 m (35%) | **Both** | **Framework** owns fixing active load-sensitive tests and lowering suite load; **akrogon (`merge-lanes`, signpost 5a)** owns evicting failed merges from the line immediately so retries happen off-line. Post `full-suite-load-flakes` (since 11-19T22:10Z), **16 of 37 reds (43%)** are still same-tree flakes; #1 offender is `capture-review.test.ts:14` (`satellite record keeps the prior fixture...`, 8 reds Nov 12–21, 4 same-tree flakes in 48 h), which times out at 120 s under current suite load (`check-verify-1795274995177-2945566.log:10497`: 144.7 s vs 10.6 s solo / 69.4 s lighter load). |
| **Fast static/wiring checks placed in `core` instead of `cheap`** | ≥23 *(16 `verify-aliases`, 7+ `input-manifest-vocabulary`, `blueprint-output-declarations`)* | **≥250 m** *(183.4 m `verify-aliases` alone)* | **Framework (this chart)** | `verify-aliases.test.ts` runs **33 tests in 0.48 s**, yet lives in `hooks:selftest` (`core`). Every unwired/misnamed script passes `cheap` (22 s), enters the merge line, burns **12–13 min** waiting for `rest-b`, and fails on a 0.48 s check! Compare: the 9 defects caught in `cheap` cost **3.4 m total (0.38 m each)** vs ~10.8 m each in `core`. |
| **Main-red streak** (`skills-typecheck-switch` Nov 15–17 + 1 other) | 42 | 424.8 m (22%) | **Akrogon (`merge-lanes`)** | Detecting/pausing on a broken main and avoiding repeated 10-min head+base pairs is line/orchestration policy. |
| **Genuine leaf defects in `core` + unretried flakes** | ~49 | ~570 m | **Akrogon (`merge-lanes`)** *(plus faster suite cuts cost per fail)* | Each failed core run currently pays the full slowest-lane wall (12.5 m) because `--no-exit-on-error` keeps all lanes running (`merge-speed/forks/red-stop.md`, Taken). Cutting the suite from 13 m → 5 m cuts every failed-core cost by ~60% even before `merge-lanes` lands. |
| **Caught in `cheap` (<2 m)** | 9 | 3.4 m (0.2%) | Working as designed | Proves moving cheap static checks into `cheap` has massive ROI. |

---

## 3. Surprising / Contradictory Findings

1. **`akrogon`'s slow alarm (`akrogon/src/verify.ts:353-426`) fired three times on 2026-11-12 and then went completely silent for 9 days while the suite boiled from 9.0 → 13.6 min.** Mechanism (`verify-runs.jsonl` trace): on `2026-11-12T12:57Z`, `project-wrangler` hit 9.90 m vs 5.75 m normal (`>1.5×`, notice shown); 21 minutes later `status-facts` ran in **8.38 m (1.46×)**, which `<1.5×` closed the episode as `close: 'recovered'` (`verify.ts:378`). Closing reset the pinned baseline so the rolling 20-run median immediately slid upward (5.75 → 7.10 → 8.99 → 10.74 → 12.93 → 13.57 m). Every later step was `<1.5×` the new rolling median. *(Akrogon alarm fix belongs to `merge-lanes`, not here, but this chart cannot rely on it to prevent regrowth.)*
2. **`deploy-core.test.ts:8674` (`join prep hands the live candidate dist...`) deterministically burns 120.6–133.9 s (median 128.4 s) in 7 of 7 logs, while its twin test 21 lines below (`:8695`) takes 0.32 s.** Same fixture helper, same `installJoinFetch()`, same `runPrep` path except `await expect(...).rejects.toMatchObject(...)` vs passing `await runPrep(...)`. Exact internal wait cause is **low-confidence** (unprofiled; could be a real fallback/timeout inside `runPrep` on the failure path, a `bun:test` `.rejects` interaction, or teardown), but fixing this single test recovers **~2 minutes** in `test:cf-workers-deploy`.
3. **`TAMDOMA_VERIFY_JOBS` (`run-verify-stages.ts:42-65,144`, added 2026-11-18 `f9c52f7519`) is unset in `issues/config.yaml` and `~/.akrogon/config.yaml`.** It did **not** cause the regrowth; and setting a low cap without first cutting the 5–9 min single scripts would *worsen* wall time by serializing parallel lanes.
4. **Regrowth itself fuels the load flakes.** `capture-review.test.ts` runs in 10.6 s solo and 69.4 s under moderate load, but hits its 120 s timeout (144.7 s) when `rest-b` + `rest-a` + `rest-d` + `satellite-network` blast 5+ concurrent `bun install`s and 10+ Chromium processes simultaneously.

---

## 4. Material Forks, Candidate Changes, Savings & Risks

Every change preserves all checks and assertions (`INTAKE.md` Scope; `signposts.md` Taken).

### Fork 1 — `test:factory-update` (533 s → target ~60–110 s; **saves ~420–470 s in `rest-b`**)
- **Option 1a (Recommended): Parallel fixture runner + share/eliminate redundant full-framework `bun install`s.**
  - Split `run-fixtures.ts:77` from serial single-process `for (const file of files) await import(...)` to bounded parallel worker subprocesses (`--jobs=4` or `bun test --parallel=4`, noting `run-fixtures-proof.test.ts` pins runner contracts and `TMPDIR` per worker must be isolated).
  - Refactor the 4 real-install fixtures (`project-wrangler.fixtures.ts`, `bun-pin-drop.fixtures.ts`, `transition-single.fixtures.ts`, `transition-five.fixtures.ts`) so they do not repeat **10+ full-framework `bun install`s** (Astro + Playwright + Lighthouse + Sharp + Fontsource) per verify:
    - In `project-wrangler.fixtures.ts:168`, stop running a full `bun install --frozen-lockfile --backend=copyfile` on `frameworkDir` just to run `skills:scan` + `lint` (link or copy from the worktree's already-installed `node_modules`, or test on a minimal repo with `.claude/tools/pages-wrangler` installed); keep the real `bun install --frozen-lockfile --cwd <toolDir>` for wrangler 4.54.0 (small, proves C4).
    - For `bun-pin-drop.fixtures.ts` and `project-wrangler.fixtures.ts` seed/update installs: use `--offline` / local cache + `root-registry` synthetic packages where the contract is updater mechanics (already the pattern in `install-scripts.fixtures.ts`), keeping at most **one** real-lockfile / real-wrangler probe if required by operator criteria.
  - **Risk**: `project-wrangler.fixtures.ts` and `bun-pin-drop.fixtures.ts` were written against pinned commits (`OLD_BASE`, `PUBLISHED_RELEASE`) to prove real consumer migrations; replacing real framework `bun.lock` with a synthetic registry fixture could weaken real-lockfile regression coverage unless one real-pin proof stays (or shares a single pre-cloned/cached seed). **Low-confidence**: exact per-fixture split of the 533 s across the 60 files (not individually timed yet; line-index gaps + code inspection point strongly to `project-wrangler` + `bun-pin-drop` + `transition-*`, must be measured per-file first in the leaf).
- **Option 1b: Parallelize `run-fixtures.ts` only (no fixture edits).**
  - **Saving**: smaller (**~150–250 s**, wall still bounded by the slowest single fixture `project-wrangler.fixtures.ts`, est. ~200–300 s under load) and increases peak disk/network `bun install` contention across workers.

### Fork 2 — Real-clock sleeps & single-test bottlenecks (**saves ~185 s in `emdash-kit`, ~155 s in `cf-workers-deploy`, ~105 s in `audit-satellite-network`, ~100 s in `hero-first-paint`**)
- **`local-dev-deadline.test.ts` (`rest-a`, 155.9 s → ~20–30 s; saves ~130 s)**:
  - Line 146 sleeps **46 s** (`CONFIG_WAIT_MS + 15_000`) *after* line 145 already proved `processesIn(root.fixtureDir) === []`! Replace with a short re-check (e.g. 1–2 s) or a fast fake config wait (`deadlineMs: 2_000`, `CONFIG_WAIT_MS: 5_000`) for test 2 — test 2 only proves deadline rejection, NOT Astro's 30 s cap.
  - Test 1 (`CONFIG_WAIT_MS = 31_000`, 104.3 s) proves bypassing Astro 7.3.3's hardcoded 30 s background cap. **Fork**: keep 31 s in test 1 (accept ~40–60 s with `--parallel`) OR assert the launcher's spawn args (`ASTRO_DEV_BACKGROUND=0` / no `--background` flag) plus a 5 s slow config. Keeping 31 s in test 1 while running `test:emdash-kit` with `--parallel=3` still cuts `test:emdash-kit` from **311 s → ~105–120 s** with zero weakening of the Astro 30 s proof!
- **`deploy-core.test.ts` (`test:cf-workers-deploy`, 289.6 s → ~90–120 s; saves ~170–200 s)**:
  - Profile & fix `:8674` (**128.4 s → ~1 s**, **saves ~127 s**).
  - `:10860` (`capture defaults its settle bound to the current 30 s`, **30.0 s**) literally hangs an image for 30 s; either inject/assert the default constant + test with a short bound (saves ~29 s) or keep 30 s if the file is split/parallelized.
  - Add `--parallel=3` to `test:cf-workers-deploy` (runs `emdash-build-site.test.ts` 41 s in parallel with `deploy-core.test.ts`, **saves ~40 s**).
- **`test:audit-satellite-network` (381.1 s → ~120–150 s; saves ~230–260 s)**:
  - **Split the `&&` chain (`package.json:36`)**: run `run-fixtures.ts` and the 24-file `bun test` suite as **two parallel core members** (or parallel inside the script) instead of sequentially (`162 s + 220 s = 381 s` → `max(162, 220)` immediately **saves ~160 s** before touching a single test!).
  - Add `--parallel=4` to the 24-file `bun test` half (runs `page-measure.test.ts`, `page-measure-runtime.test.ts`, `satellite-site-capture.test.ts` concurrently → **220 s → ~160 s**, and with configurable short timeouts in `page-measure.test.ts` [34 s + 30 s waits] and `page-measure-runtime.test.ts` [`sleep 9` → `sleep 1` / short timeout, 31 s] → **~70–90 s**!).
  - In `run-fixtures.ts:4047-4053`, pass a short probe timeout option for the `/hang` timeout-retry test instead of waiting 2 × 20 s = **40 s** (saves **~38 s**; `run-fixtures.ts` drops ~162 → ~120 s).
- **`test:satellite-network` (329.7 s → ~140–160 s; saves ~170–190 s)**:
  - Add `--parallel=4` (`package.json:135`; 39 files, currently strictly serial, `--parallel` implies `--isolate`). Immediately collapses 330 s toward the slowest single file (`chain-capture-private-browser.test.ts`, 132 s).
  - Inside `chain-capture-private-browser.test.ts`, share `fontFixtureSite()` across tests in `describe` (currently rebuilt per test at lines 271, 317, 336, 357, 510 — 5× full site fixtures!) and check whether sub-cases inside the 63 s and 59 s tests can run concurrently (`Promise.all` over independent private browsers — which is literally what the test proves!).
- **`test:sb-hero-first-paint` (`rest-d`, 170.8 s → ~60–80 s; saves ~90–110 s)**:
  - `hero-first-paint/run.js` spawns **~30+ sequential `node verify-first-paint.js` child processes** (each cold-booting Node + Playwright + Chromium!). Run independent fixture cases in a small bounded pool (concurrency 3–4, since each case already uses its own `makeDist(siteDir, caseName, ...)` and `reuseProject()`!) — **saves ~90–110 s** without dropping a single case or assertion.

### Fork 3 — Multi-file `bun test --parallel=N` budget vs PC load / flake ceiling
- **Option 3a (Recommended): Targeted `--parallel=3` or `--parallel=4` only on the 5–6 multi-file suites >75 s** (`test:satellite-network`, `test:audit-satellite-network`'s test half, `test:emdash-kit`, `test:cf-workers-deploy`, `test:satellite-network-plan`, `test:homepage-design`), paired with `rest-a..d` rebalancing so browser-heavy suites do not all peak at `t=0`.
- **Option 3b: Broad `--parallel` across all 60+ `bun test` scripts.** Rejected: risks process/Chromium storms and load flakes (violating hard limit "PC stays inside its limits"; `verify-lane-balance` already observed 5–25% browser inflation from excess concurrency).
- **Risk**: Adding workers inside core parallel lanes increases peak concurrent Chromium/Node processes unless `test:factory-update` and `hero-first-paint` waste is cut *first* (cutting 10+ full `bun install`s frees huge CPU/disk headroom!). Measure before/after on this host (`merge-verify-time/forks/lanes-and-loop.md`, Carries).

### Fork 4 — Static checks in `cheap` + `rest-a..d` rebalance (`package.json` & `verify-aliases.test.ts`)
- Move `verify-aliases.test.ts` (0.48 s; caused **16 core failures = 183.4 m** Nov 12–21) and fast static contract tests from `hooks:selftest` (core) into `framework:verify:cheap` (where wall is 22 s, so 0.5 s adds **0 s** to `cheap`!). Exclude them from `hooks:selftest` via `--path-ignore-patterns` (matching existing `backlink-audit-spine.test.ts` pattern at `package.json:8`) so nothing runs twice (`verify-aliases.test.ts:1017`).
- Move `test:emdash-routes` (92.5 s) out of `rest-a` (note `verify-aliases.test.ts:1115` pins only `test:emdash-kit` before `test:e2e:emdash-kit` in one lane — NOT `test:emdash-routes`!).
- Rebalance `rest-a..d` by LPT using post-fix measured `Done in` times, keeping `verify-aliases.test.ts` namespace/pin invariants (`rest-a..d`, `emdash-kit` before `e2e:emdash-kit`, `variant-parity` out of `rest-b`) or updating pins intentionally if a new direct core member is added (`test:audit-satellite-network:unit`).
- **Expected total after Forks 1–4**: `cheap` ~22 s + `core` ~230–270 s = **~4.2–4.9 min** (back to early-November ~4.4–5.0 min!).

### Fork 5 — Regrowth prevention (balancing loop inside framework)
- **Why needed**: `akrogon`'s slow alarm (`src/verify.ts:353-426`) is blind to gradual drift (Section 3), and `merge-verify-time/forks/lanes-and-loop.md` (Taken Q2) only set timeouts on the two chain tests + `satellite-fixture-network`. Nothing alerted when `test:factory-update` grew 93 → 533 s or `emdash-kit` grew 147 → 311 s.
- **Option 5a (Recommended): Per-lane/per-script timing summary + soft/measured budget tripwire in `run-verify-stages.ts` (or a checked-in `verify-timings` baseline/per-script timeout ceiling on the heavy scripts) + update `LESSONS.md`.**
  - Print top-10 slowest scripts/lanes at the end of `run-verify-stages.ts` (so every verify log surfaces regressions immediately, no log scraping needed) AND set measured timeouts (e.g., 3× post-fix wall) on `test:factory-update`, `test:emdash-kit`, `test:sb-hero-first-paint`, `test:audit-satellite-network` — exact pattern settled in `merge-verify-time/forks/lanes-and-loop.md` (Taken Q2.2).
  - **Risk**: Hard wall-time caps were rejected by all slots in `merge-verify-time` (load noise causes red merges). Use generous 3× ceilings (catch 5× blowups like 93 → 533 s without flaking on ±25% host variance), and leave cross-run trend alerting to akrogon (`merge-lanes`).

---

## 5. Practitioner Questions & Lifetime Pitfalls

- **Questions to settle before cutting leaves**:
  1. In `test:factory-update`, which real-npm/real-wrangler installs are *contractually required* by the `drop-bun-pin` and `pages-wrangler-home` criteria vs replaceable with local cache/synthetic registry? (Needs exact per-fixture timing of all 60 `*.fixtures.ts` first.)
  2. What causes the deterministic 128 s stall in `deploy-core.test.ts:8674`? (Must reproduce and trace in Leaf 2 before picking a fix.)
  3. Does `test:emdash-kit` keep a real 31 s Astro boot in `local-dev-deadline.test.ts` Test 1 (fine under `--parallel=3`, ~105 s total) or replace it with a shorter proof?
  4. Should `capture-review.test.ts` (top active flake, 120 s timeout hit under load) be fixed in this chart (share/cache replay consumer or raise floor after load drops) or left to re-check after suite load drops by 2×?
  5. Can `test:audit-satellite-network` be split into two core members (`:fixtures` + `:unit`) while updating `verify-aliases.test.ts` closure/namespace assertions?
- **Pitfalls over the work's lifetime**:
  - **Contention rebound**: adding `--parallel` to several suites before cutting `factory-update`'s 10+ `bun install`s will spike CPU/IO and worsen `capture-review.test.ts` / browser flakes. Always land waste removal *before* lane/parallel tuning.
  - **Silent `verify-aliases` breakage**: `verify-aliases.test.ts:1059-1130` pins exact `framework:verify*` script names, 4 rest lanes, no duplicate reach across cheap+core, and `emdash-kit` before `e2e:emdash-kit`. Any leaf moving/splitting scripts must update and pass `verify-aliases.test.ts`.
  - **Next-month regrowth ("live-install & real-sleep ratchet")**: just as `LESSONS.md` (2026-10-28, live tool repair in merge gate) caught live Lighthouse runs, leaves in November repeatedly added full `bun install`s and 20–46 s real-clock `setTimeout`/`Bun.sleep` waits to satisfy strict review criteria. Without per-script 3× ceilings + top-10 timing output + a `LESSONS.md` entry, the suite will regrow again in 3 weeks.
  - **Do not run N2 (`merge-lanes` 2-at-once probe) before this chart lands**: `signposts.md` (Needs N2) explicitly sequences N2 after `suite-regrowth` lands; running it at 13 min / 3,918 lane-s would measure the bloated suite.

---

## 6. Proposed Leaf Cut & Observable Done-Criteria

Cut into **5 leaves** (4 independent/parallelizable leaves + 1 final rebalance & host-measurement leaf blocked by 1–4):

1. **`factory-update-suite-speed`** *(biggest single lever: ~420–470 s)*
   - Measure per-fixture wall times of all 60 `*.fixtures.ts`; parallelize `run-fixtures.ts` with isolated per-worker `TMPDIR`; eliminate redundant full-framework `bun install`s in `project-wrangler.fixtures.ts` (esp. the `--backend=copyfile` scratch install) and `bun-pin-drop` / `transition-*` while preserving every criterion assertion (including real `pages-wrangler` 4.54.0 install proof).
   - **Done-criterion**: `bun run test:factory-update` and `bun run test:factory-update-proofs` exit 0 with identical 60-pass / 0-skip count, and `test:factory-update` wall time drops from 528–538 s to **≤120 s** on this host (before/after recorded, no skipped fixtures).
2. **`emdash-and-deploy-test-waits`** *(saves ~170 s in `rest-a`, ~170–200 s in `cf-workers-deploy`)*
   - Remove the redundant 46 s post-kill sleep in `local-dev-deadline.test.ts:146`, add `--parallel=3` to `test:emdash-kit`; trace & fix the 128 s stall in `deploy-core.test.ts:8674`, trim `:10860`'s 30 s hang if acceptable, add `--parallel=3` to `test:cf-workers-deploy`.
   - **Done-criterion**: both scripts exit 0 with identical test counts (144 tests/18 files for `test:emdash-kit`, 624+ tests/11 files for `test:cf-workers-deploy`); `deploy-core.test.ts:8674` drops from ~128 s to **≤5 s**; `test:emdash-kit` drops from ~311 s to **≤130 s** and `test:cf-workers-deploy` from ~290 s to **≤110 s** (before/after recorded).
3. **`satellite-audit-and-first-paint-speed`** *(saves ~230 s in `audit-satellite-network`, ~170 s in `satellite-network`, ~100 s in `hero-first-paint`)*
   - Split `test:audit-satellite-network` fixtures vs unit tests (or run concurrently) + add `--parallel=4` to its unit suite + shorten real 20–30 s timeout waits in `run-fixtures.ts:4047` (`/hang`) and `page-measure*.test.ts` (configurable short timeout / `sleep 1`); add `--parallel=4` to `test:satellite-network` + share `fontFixtureSite()` across `chain-capture-private-browser.test.ts`; pool independent fixture runs (concurrency 3–4) in `hero-first-paint/run.js`.
   - **Done-criterion**: all three scripts exit 0 with identical test/case counts; measured walls drop to `test:audit-satellite-network` **≤150 s** (from 381 s), `test:satellite-network` **≤160 s** (from 330 s), `test:sb-hero-first-paint` **≤80 s** (from 132–210 s) on this host.
4. **`cheap-static-wiring-and-flake-relief`** *(cuts ~183+ m/week of wasted 12-min core failures + top load flake)*
   - Move `verify-aliases.test.ts` (0.48 s) and other fast static wiring/schema checks that caused core reds (`input-manifest-vocabulary`) from `hooks:selftest` into `framework:verify:cheap` (with `--path-ignore-patterns` in `hooks:selftest` so each runs once); verify `capture-review.test.ts` runtime under load and fix its consumer-install cost or timeout margin if still near 120 s.
   - **Done-criterion**: `framework:verify:cheap` runs `verify-aliases.test.ts` (deliberate unwired-script mutation fails `cheap` in <30 s before `core` starts), `verify-aliases.test.ts` passes with zero duplicate reach across `cheap+core`, and `cheap` wall stays **≤30 s**.
5. **`verify-lane-rebalance-and-guard`** *(blocked-by Leaves 1–4)*
   - Move `test:emdash-routes` out of `rest-a`, add `--parallel=3` to `test:satellite-network-plan` / `test:homepage-design` if still >60 s, LPT-rebalance `rest-a..d` from post-(1..4) measured `Done in` times, add top-10 slow-script summary output to `run-verify-stages.ts` + measured 3× timeout ceilings on the heavy scripts, and record the new live-install/real-sleep lesson in `learnings/LESSONS.md`.
   - **Done-criterion**: full `bun run framework:verify:cheap` + `bun run framework:verify:core` exits 0 on this host with **total wall ≤5.0 min (300 s)** (before/after per-stage and per-lane tables recorded), `verify-aliases.test.ts` passes with exact script/test-file parity (zero checks dropped or duplicated), and 3 consecutive post-merge runs in `issues/verify-runs.jsonl` show green median ≤5.5 min with no new load flakes.
