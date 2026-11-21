# Fork Notes: suite-cuts (slot C)

Date: 2026-11-21 · Blind notes on `/home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-regrowth/forks/suite-cuts.md` (`## Question`, `### Carries`).

---

## Q1 — Where does the fix for `factory-update`'s history walk go?

### 1. Pick, reason, and cost
- **Pick: (a) Fix the updater (`readShippedTuples` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:573-628`) so it reads only the wanted paths in constant git processes; leave `project-wrangler.fixtures.ts`'s `OLD_BASE` pin unchanged.**
- **Reason**:
  1. **Real consumers already pay this O(N) walk on every update.** At `run-factory-update.ts:812-837`, `retiredCandidates` collects every file in `headTree` outside `owned` and `isProtected` — which is non-empty for every real consumer repo with consumer-authored site files — so `readShippedTuples` runs on **every** update (marked or markerless), not just markerless adoption. Real `refs/remotes/origin/release` is a first-parent chain of release commits (`release-build.ts:71-72`: `commit-tree <tree> -p <prev> -p <refSha>`) with **1,033 first-parent commits** since `RELEASE_GENESIS = b8026b2b444f4c860851be637ad91b706f0a4ac7` (`run-factory-update.ts:18`, 2026-09-18). At ~56 ms per commit (2 subprocesses per commit: `git ls-tree -r -z` + `git cat-file -p`), real consumers are already paying **~58 s** per update today and growing daily.
  2. **The fix ships automatically to existing consumers through `runReleaseRunner`.** `runUpdateWithGenesis` calls `runReleaseRunner(cwd, incoming, incomingTree)` at `run-factory-update.ts:773` — **before** `readShippedTuples` at `:837`. Whenever the incoming release's `.claude/skills/admin-factory-update/scripts/` differs from the local copy and contains `TAMDOMA_FACTORY_UPDATE_RELEASE_RUNNER`, `runReleaseRunner` (`:713-751`) extracts the incoming scripts to a temp dir and re-execs them. Every consumer on a post-`e8364ffcdd` (2026-10-09) updater gets the fast walk on its very next `framework:update` before the slow loop ever runs.
  3. **Measured speedup is >1,500×.** Replacing the per-commit `ls-tree` + `cat-file` loop with three git calls — (i) verify `genesis` sits on `git rev-list --first-parent <incoming>`, (ii) seed tuples from `git ls-tree -r -z <genesis>`, and (iii) collect all changed/added tuples along `<genesis>..<incoming>` via `git log -m --first-parent --raw --no-renames -z --format= <genesis>..<incoming>` (filtering `paths.has(p)` in memory) — was benchmarked directly on this repo (2026-11-21): **0.31 s** across all 8,519 `main` commits (`5234db46..HEAD`: 302.6 ms `log` + 8.1 ms `ls-tree`) vs **488 s** today, and **0.095 s** across all 1,033 real `origin/release` commits (`b8026b2b44..origin/release`: 89.5 ms + 5.5 ms).
  4. **Keeping `OLD_BASE = 5234db46` in `project-wrangler.fixtures.ts`** preserves a genuine 8,519-commit deep-history stress test at <0.4 s cost (note `project-wrangler.fixtures.ts:67-69` walks `main` commits because its `cloneSharedFramework` clone has no local `refs/heads/release`, so `buildReleaseCommit` sets `prev = null` and links directly to `HEAD`).
- **Cost**: Small, self-contained refactor of `readShippedTuples` (~50–70 lines) plus equivalence and edge-case tests in `admin-factory-update/test/`.

### 2. Rejected options
- **(b) Fixture-only (near genesis or synthetic history), updater unchanged**: Rejected. Leaves every real consumer paying ~58 s and growing daily on `origin/release`, hides an O(N) production defect behind a toy fixture, and violates the operator rule to remove real redundancies first (`forks/stack-fate.md`, Carries, 2026-10-18).
- **(c) Both**: Rejected. Once (a) cuts the 8,519-commit walk to ~0.31 s, rewriting `project-wrangler.fixtures.ts`'s genesis buys <0.3 s while losing a real deep-history witness and adding churn to the `#692` adoption proof. (Any remaining ~13 s solo install cost in `project-wrangler.fixtures.ts` is a separate Q2 setup question, not a genesis change.)

### 3. Evidence
- `[better-than-training]` `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:18,573-628,713-751,773,812-837` (2026-11-21): `RELEASE_GENESIS`, per-commit `ls-tree`/`cat-file` loop, `runReleaseRunner` handoff before `readShippedTuples`, `retiredCandidates` population on every update.
- `[better-than-training]` `.claude/skills/admin-factory-update/scripts/release-build.ts:49-74` (2026-11-21): 2-parent merge commit structure `[-p prev, -p refSha]` on `origin/release`.
- `[better-than-training]` Commands run 2026-11-21 in `/home/ivan/Work/infra/tamdoma/framework`: `git rev-list --first-parent --count b8026b2b444f4c860851be637ad91b706f0a4ac7..refs/remotes/origin/release` → **1,033**; `git rev-list --first-parent --count 5234db4668636cd438d31e14199d17a2cd65e601..HEAD` → **8,519**; live benchmark of `git log -m --first-parent --raw --no-renames -z --format=` + `git ls-tree -r -z` → **302.6 ms + 8.1 ms** (8,519 commits, 18.3 MiB) and **89.5 ms + 5.5 ms** (1,033 release commits, 5.5 MiB).
- `[better-than-training]` `slots/map-merged.md` (`## Causes`, M1, 2026-11-21): `project-wrangler.fixtures.ts` solo = 488 of 553 s; remaining 59 files = 64 s.

### 4. Pitfalls & mitigations
- **Omitting `-m` on `git log --first-parent --raw`** silently skips every 2-parent merge commit (which is every real commit on `origin/release`!). *Removed by*: requiring `-m --first-parent` in the implementation and a leaf done-criterion proving tuple-set equivalence on a multi-commit 2-parent release chain (plus `markerless-first-parent.fixtures.ts`).
- **Missing unchanged files present at `genesis` or when `incoming === genesis`**: `--raw` diffs `C` against `P1(C)` and emits only paths touched *after* `genesis`. *Removed by*: seeding the set from `git ls-tree -r -z <genesis>` first, then folding `newmode`/`newsha` (ignoring `status === 'D'`) from `<genesis>..<incoming>`.
- **Genesis not on the first-parent chain** (e.g., on a side branch merged as second parent, or missing in a shallow clone): `git rev-list <genesis>..<incoming>` alone does not fail if `genesis` is only reachable via second parents. *Removed by*: verifying `genesis` appears in `git rev-list --first-parent <incoming>` (after the existing `--is-shallow-repository` / `fetch --unshallow` guard) and preserving the exact error messages tested by `markerless-first-parent.fixtures.ts`, `markerless-main-only.fixtures.ts`, and `markerless-shallow.fixtures.ts`.
- **`GIT_MAX_BUFFER` (64 MiB at `run-factory-update.ts:23`) overflow on multi-year history**: all-paths `--raw` over 8,519 commits is already 18.3 MiB. *Removed by*: either streaming `git log` stdout (or passing `-- <paths>` in chunks with `--literal-pathspecs` when `wanted` is small/medium, or streaming line/NUL chunks in `spawnSync`/async or `git log` with chunked pathspecs so output stays KiB-sized: 50 paths across 1,033 commits was 10.7 KiB in 97.8 ms).

### 5. Unasked question
- `project-wrangler.fixtures.ts` (`:88,102,133,168,172`) still runs 5 real `bun install`s (~13 s solo, higher under full-suite parallel I/O load), including a full `--backend=copyfile` root install on `frameworkDir` just to run `skills:scan` and `lint`. Should the factory-update leaf leave those ~13 s alone (since Q1 already cuts ~488 s) or also eliminate the redundant `--backend=copyfile` scratch install under Q2?

---

## Q2 — What may a test change to get faster while "every check still runs"?

### 1. Pick, reason, and cost
- **Pick: (a) Each test keeps its assertions and proven behavior; replace real waits with injected short bounds where the logic around the bound is under test, keep real outside bounds only where the outside bound itself is the property (e.g., Astro's 30 s cap), delete sleeps after the condition is already proven, share/narrow repeated expensive setup that is not itself under test, and delete duplicates only under standing-design's rule.**
- **Reason**:
  1. Even after Q1 eliminates ~488 s from `test:factory-update`, core lane-work is still ~3,430 lane-s (vs 1,731 on 2026-10-28) and six scripts/lanes remain well above a ~4.5 min core budget (`rest-a` 474 s, `rest-c` 443 s, `rest-d` 424 s, `audit-satellite-network` 381 s, `satellite-network` 330 s, `cf-workers-deploy` 290 s).
  2. Concrete, zero-coverage-loss cuts exist in every bottleneck:
     - `local-dev-deadline.test.ts:146`: **46 s `Bun.sleep`** *after* line 145 already asserted `processesIn(root.fixtureDir) === []` (plus Test 2 only proves deadline rejection, not Astro's 30 s cap, so it can use a short config wait while Test 1 keeps the real 31 s Astro check).
     - `deploy-core.test.ts:8674`: one test burns **120.6–133.9 s (median 128.4 s) across 7/7 logs** while its twin at `:8695` takes **0.32 s**; plus `:10860` hangs an image for **30.0 s** to assert the default settle bound.
     - `page-measure.test.ts` (two real 30 s timeout waits = 64.4 s), `page-measure-runtime.test.ts:110` (`sleep 9` = 31.1 s), `test-audit-satellite-network/test/run-fixtures.ts:169-171,4047-4053` (2 × 20 s `/hang` = ~40 s).
     - `chain-capture-private-browser.test.ts:271,317,336,357,510`: rebuilds `fontFixtureSite()` 5 separate times for the same read-only fixture site.
     - `dev-build-astro/test/hero-first-paint/run.js`: spawns ~30+ independent `node verify-first-paint.js` Chromium processes strictly one after another (132–210 s), when independent cases already have isolated `makeDist()` / `reuseProject()` roots and can run in a bounded pool of 3–4.
- **Cost**: Targeted edits across 5–7 test files (plus optional timeout-injection params on internal helpers where absent), reviewed per leaf to confirm every assertion and failure path still fires on a deliberate break.

### 2. Rejected options
- **(b) Spread only, no test content changes**: Rejected. Single files already set an irreducible wall too high for ~5 min (`deploy-core.test.ts` 245 s in one file; `local-dev-deadline.test.ts` 156 s + `e2e:emdash-kit` 70 s pinned in `rest-a` plus `local-dev.test.ts` 89 s; `hero-first-paint/run.js` 132–210 s; `run-fixtures.ts` 162 s; `page-measure.test.ts` 159 s), and leaving ~3,430 lane-s of CPU/Chromium/sleep load running keeps ambient contention and load flakes (`capture-review.test.ts` 120 s timeout) high.

### 3. Evidence
- `[operator]` `INTAKE.md` (`## Scope`) and `forks/signposts.md` (`## Taken`, 2026-11-21): merge speed first under hard limits (no new failures on main, PC inside limits, every check still running).
- `[practitioner]` `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` (`### Standing design lines`, 2026-11-21): cheapest sufficient test, duplicate deletion rule, deliberate-break proof.
- `[better-than-training]` `dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts:15,91-152`, `dev-cf-workers-deploy/test/deploy-core.test.ts:8674-8713,10860-10886`, `_shared/libraries/page-measure-runtime.test.ts:107-150`, `test-audit-satellite-network/test/run-fixtures.ts:166-175,4047-4053`, `satellite-network/test/chain-capture-private-browser.test.ts:271,317,336,357,510`, `dev-build-astro/test/hero-first-paint/run.js:128-586` + 7 open verify logs (2026-11-21).

### 4. Pitfalls & mitigations
- **`deploy-core.test.ts:8674`'s 128 s stall may be a real product bug** (e.g., an unstubbed timeout/retry on `FORM_DELIVERY_FAILED` inside `runPrep`), not an intentional test sleep. *Removed by*: requiring the leaf to trace and document the cause of `:8674`'s 128 s wait before editing — if it is a product defect in `deploy-core.ts`, fix the product with a fail-first regression check.
- **Injecting a short timeout could bypass testing that the production default is wired**: e.g., if `capture defaults its settle bound to the current 30 s` only tests an injected 1 s bound, a broken default constant would escape. *Removed by*: asserting the exported/resolved default constant equals 30 s alongside exercising the timeout path with the injected short bound.
- **Shared fixture setup leaking mutable state across tests** (e.g., sharing `fontFixtureSite()` across `chain-capture-private-browser.test.ts`). *Removed by*: keeping the shared build read-only (copying/mutating only in per-test scratch dirs like `packageDirWithUnusedFont` already does at `:244-261`) and proving order-independence under `--isolate`.
- **Adding a concurrency pool inside `hero-first-paint/run.js`** could race on the shared `EFFECTIVE_TRACE_DIR` (`run.js:17-18,189,285`). *Removed by*: giving each pooled case its own per-case `FIRST_PAINT_TRACE_DIR` temp folder (keeping `reuse` sub-steps sequential within their single case).

### 5. Unasked question
- Does `standing-design.md` ("no leaf builds machinery") permit a ~10-line concurrency pool inside `hero-first-paint/run.js` to run its ~30 independent `runGate()` calls 3–4 at a time? (Clarifying this in the fork prevents a shapes-audit stall at handoff.)

---

## Q3 — After the cuts, how is what remains spread?

### 1. Pick, reason, and cost
- **Pick: (a) Targeted `--parallel=N` on multi-file scripts whose time is spread across files, split `test:audit-satellite-network`'s `&&` chain into two core members, then one LPT rebalance of `rest-a..d` from post-cut merge logs; keep-rule per move; no pool.**
- **Reason**:
  1. `bun 1.4.5` supports `bun test --parallel=<N>` (which implies `--isolate`, verified via `bun test --help` 2026-11-21) and already runs in `hooks:selftest` (`--parallel=8`) and `test:render-satellite` (`--parallel=4`).
  2. Splitting `test:audit-satellite-network`'s `&&` chain (`package.json:36`) immediately turns serial `run-fixtures.ts (~162 s) + 24 bun test files (~220 s) = 381 s` into two parallel core lanes (`max` instead of `sum`), saving ~120–160 s even before Q2 cuts.
  3. Adding conservative `--parallel=3` or `4` only to the 5–6 multi-file suites >75 s (`test:satellite-network` 39 files, `test:audit-satellite-network:unit` 24 files, `test:emdash-kit` 18 files, `test:cf-workers-deploy` 11 files, `test:satellite-network-plan` 14 files, `test:homepage-design` 15 files) collapses their multi-file walls without launching an unbounded process storm.
  4. Moving `test:emdash-routes` (92.5 s) out of `rest-a` respects the `verify-aliases.test.ts:1115` pin (which pins only `test:emdash-kit` before `test:e2e:emdash-kit`, not `test:emdash-routes`), and one LPT rebalance of `rest-a..d` from post-cut loaded `Done in` times keeps the existing 4-lane structure with minimal diff and zero new runner machinery.
- **Cost**: Small `package.json` edits + updating `verify-aliases.test.ts` if `test:audit-satellite-network` is split into two named scripts, plus measured before/after runs under the 2026-10-19 keep-rule.

### 2. Rejected options
- **(b) Bounded longest-first pool**: Rejected. The 10-20 reopen condition ("if the lists drift again") was meant for *packing drift across healthy scripts*, not for 5–9 min single-script blowups (an O(N) history-walk bug + 128 s test stall + 46 s dead sleep). A pool runner cannot shorten a single slow script, adds runner machinery to maintain and test (`run-verify-stages.ts`, `verify-aliases.test.ts`), violates the operator's 2026-10-18 preference to remove complexity first, and risks changing concurrency profiles unpredictably.
- **(c) List edits only, no `--parallel`**: Rejected. Leaves 39-file `test:satellite-network`, 18-file `test:emdash-kit`, 24-file `test:audit-satellite-network` unit tests, and the `&&` chain unnecessarily serialized, costing ~1–2 min on the core wall and forcing tighter packing of `rest-a..d`.

### 3. Evidence
- `[operator]` `suite-reshape/forks/lanes.md` (`## Taken`, 2026-10-19), `merge-speed/forks/lanes.md` (`## Taken`, 2026-10-20), `merge-stacks/forks/stack-fate.md` (`### Carries`, 2026-10-18).
- `[better-than-training]` `bun --version` (`1.4.5`) and `bun test --help` (2026-11-21): `--parallel=<val>` implies `--isolate`.
- `[better-than-training]` `package.json:8,36,56,64,135-136,189-192,205,220,232` and `.claude/hooks/tests/verify-aliases.test.ts:1059-1130` (2026-11-21): exact current `--parallel` usage and lane pins.
- `[better-than-training]` `issues/closed/merge-verify-time/verify-lane-balance/implementation/report.md` (2026-10-28): browser-heavy suites inflated 5–25% under excess parallel contention, and placing browser-heavy scripts late in rest lanes avoided t=0 bursts.

### 4. Pitfalls & mitigations
- **Parallelism-induced load flakes** (e.g., concurrent Chromium launches inside `satellite-network` / `emdash-kit` / `audit-satellite-network` colliding with `variant-parity` or `capture-review.test.ts`). *Removed by*: keeping `N` small (3–4), landing Q1+Q2 waste cuts *before* Q3 so total lane-work drops ~50% first, staggering browser-heavy scripts late in `rest-b..d` (per `verify-lane-balance`), and enforcing the 2026-10-19 keep-rule (any parallelism-only red drops that move or fixes its root cause).
- **`verify-aliases.test.ts` closure/pin failures** if `test:audit-satellite-network` is split carelessly (either double-reaching it or breaking the `framework:verify*` namespace pin at `:1100`). *Removed by*: naming the two halves `test:audit-satellite-network:fixtures` and `test:audit-satellite-network:unit`, putting both directly in `framework:verify:core`, keeping `test:audit-satellite-network` as a convenience alias outside `core` (or verifying `findAliasConflicts` at `verify-aliases.test.ts:618`), and passing `verify-aliases.test.ts`.

### 5. Unasked question
- `test:emdash-kit` and `test:e2e:emdash-kit` are pinned in one lane in order (`verify-aliases.test.ts:1115`). Does `test:e2e:emdash-kit` still depend on `test:emdash-kit` running before it now that fixture installs belong to the tests (`verify-aliases.test.ts:1126-1129`)? Probably not worth reopening if `--parallel=3` + Q2 puts `emdash-kit + e2e:emdash-kit` at ~170–190 s total, well inside `rest-a`.

---

## Q4 — Move `verify-aliases.test.ts` (and sub-second wiring checks that failed merges) to `framework:verify:cheap`?

### 1. Pick, reason, and cost
- **Pick: (a) Yes — move `verify-aliases.test.ts` (0.48 s) plus the proven sub-second static schema/manifest checks that caused core merge reds (`validate-handoff-schema.test.ts` 0.97 s, `blueprint-resolution.test.ts` 0.03 s) from `hooks:selftest` into `framework:verify:cheap`, excluded from `hooks:selftest` via `--path-ignore-patterns` so each runs once.**
- **Reason**:
  1. `verify-aliases.test.ts` runs 33 tests in **0.48 s** yet failed **16 merge runs (183.4 min)** Nov 12–21 after waiting ~12 min in `core` (plus ~7+ more core reds from `input-manifest-vocabulary` / `blueprint-output-declarations` in `validate-handoff-schema.test.ts` [0.97 s] and `blueprint-resolution.test.ts` [0.03 s]).
  2. `framework:verify:cheap` runs in parallel with a **22 s** wall (`test:satellite-fixture-network` 22.3 s, `test:browser-owner` 15.5 s, `hooks:typecheck` 10.4 s). Adding a ~1.5 s parallel script adds **0.0 s** to `cheap` wall time, and stops wiring mistakes at leaf-scope `akrogon verify` (22 s) before the leaf ever enters the merge line!
  3. Exact pattern already exists and is tested: `package.json:8` uses `--path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts`, and `verify-aliases.test.ts:627,744-753` already supports repeated `--path-ignore-patterns` flags.
- **Cost**: Tiny — one new script in `package.json`, adding `--path-ignore-patterns` flags to `hooks:selftest`, adding the new script to `framework:verify:cheap` and `hooks:verify:core`, and updating the `verify-aliases.test.ts:627` expectation if it pins exact ignored files.

### 2. Rejected options
- **(b) No**: Rejected. Keeping a 0.48 s static check behind a 5–13 min core wait wastes hours of merge-line time per week for zero benefit. Even after the suite returns to ~5 min, 16 reds in `core` cost ~80 min vs ~6 min in `cheap` (and 0 min of merge-line time when caught during leaf verify!).

### 3. Evidence
- `[better-than-training]` `issues/verify-runs.jsonl` (Nov 12–21, analyzed 2026-11-21): `verify-aliases` failed 16 merge runs = 183.4 m; `input-manifest-vocabulary` failed 9 times; `blueprint-output-declarations` failed in core; by contrast, all 9 defects caught in `cheap` cost 3.4 m total (0.38 m each).
- `[better-than-training]` Green verify log `finding-producer/implementation/check-verify-1795232235591-1968259.log` (2026-11-21): `verify-aliases.test.ts` = 33 tests / **0.48 s**, `validate-handoff-schema.test.ts` = 292 tests / **0.97 s**, `blueprint-resolution.test.ts` = 9 tests / **0.03 s**; `cheap` stage wall = **22.6 s**.
- `[better-than-training]` `package.json:8,188,203` and `.claude/hooks/tests/verify-aliases.test.ts:193-200,618-635,744-753` (2026-11-21).
- `[practitioner]` `issues/chart/verify-load-flakes/CHART.md` (`## Off route`, 2026-11-18): all slots previously noted `verify-aliases` burning ~11 min/run in core and flagged moving it to `cheap`.

### 4. Pitfalls & mitigations
- **`hooks:verify` (`package.json:203`) losing coverage** if excluded from `hooks:selftest` without adding the new script to `hooks:verify:core`. *Removed by*: adding the new cheap wiring script to `hooks:verify:core` too.
- **Duplicate execution failing `verify-aliases.test.ts:618`** or a typo in `--path-ignore-patterns` silently dropping a file from both `cheap` and `core`. *Removed by*: running `verify-aliases.test.ts` itself (which checks exact base-closure preservation and zero overlap) plus a leaf done-criterion showing a deliberate unwired-script mutation fails `framework:verify:cheap` before `core` starts.
- **Scope creep into `cheap`**: moving slow tests into `cheap` would lengthen every leaf check. *Removed by*: restricting Q4 strictly to sub-2 s static files with recorded merge-failure history (`verify-aliases.test.ts`, `validate-handoff-schema.test.ts`, `blueprint-resolution.test.ts`).

### 5. Unasked question
- Does `verify-aliases.test.ts`'s `effectiveSteps` / base-closure check complain if `hooks:selftest`'s command string changes its `--path-ignore-patterns` flags? (It inspects expanded file sets per `:632`, so moving a file from `hooks:selftest` into a new `cheap` script keeps the union identical — worth confirming `:627`'s test name/assertion during implementation.)

---

## Q5 — Who guards against the next regrowth?

### 1. Pick, reason, and cost
- **Pick: (a) Framework gives each cut script a measured ~3× timeout ceiling (the 2026-10-28 chain-test pattern), AND the cross-run sensor (fixing `akrogon/src/verify.ts:353-426` `decideSlow` absorbing steps after a premature `close: 'recovered'`) is handed to akrogon `merge-lanes` as a carried finding.**
- **Reason**:
  1. **Single-leaf blowups vs gradual multi-leaf creep require two different guards**:
     - A ~3× timeout per cut script catches a sudden blowup (like +488 s in `project-wrangler` or +128 s in `deploy-core.test.ts:8674`) **inside the offending leaf's own verify** before it can merge to `main`.
     - A cross-run ledger sensor in akrogon catches gradual multi-leaf creep (e.g., 15 leaves each adding +15 s) that stays below any individual script's 3× ceiling — `akrogon`'s current `decideSlow` (`akrogon/src/verify.ts:353-426`) fired on 11-12, closed `recovered` 21 min later on a single 1.46× run (`status-facts`, 8.38 m vs 5.75 m), and then slid its rolling 20-run median from 5.75 → 13.57 m with zero alerts for 9 days.
  2. **3× loaded headroom stays clear of host load variance**: M4 records ~30–40% host load swings (1.4×), so a ~3× ceiling measured under full-suite load avoids turning ambient load into flaky reds while still catching 3–5× regressions.
  3. **Matches prior settled design**: `merge-verify-time/forks/lanes-and-loop.md` (`## Taken`, 2026-10-28) established ~3× measured timeouts in framework and cross-run duration sensing in akrogon.
- **Cost**: A few timeout flags/wrappers in `package.json` and test files (same as `timeout --signal=KILL 75s` on `test:satellite-fixture-network` at `package.json:215`), plus one carried finding to `merge-lanes`.

### 2. Rejected options
- **(b) Framework timeouts only**: Rejected. Without fixing akrogon's rolling-median alarm in `merge-lanes`, gradual drift across 20 leaves (+10–15 s each) will boil the suite back up to 10+ min without tripping any single 3× timeout.
- **(c) Nothing in framework, all to merge-lanes**: Rejected. Akrogon only sees merge runs *after* a slow leaf reaches the merge line (and notices don't block the merge), so single-leaf +488 s regressions land on `main` before anyone reacts.
- **(d) Framework time-budget check over run log**: Rejected. `issues/verify-runs.jsonl` is akrogon-owned generated state (rejected in `merge-verify-time/forks/lanes-and-loop.md`, `## Findings`), and a hard suite wall cap turns ambient PC load into flaky red merges.

### 3. Evidence
- `[better-than-training]` `/home/ivan/Work/infra/akrogon/src/verify.ts:353-426` + `issues/verify-runs.jsonl` trace (2026-11-21): `project-wrangler` 9.90 m vs 5.75 m fired notice 11-12T12:57Z → `status-facts` 8.38 m (1.46×) closed `recovered` 11-12T13:18Z → `normal_ms` slid to 7.10 → 8.99 → 10.74 → 12.93 → 13.57 m with zero alarms 11-13..11-21.
- `[better-than-training]` `package.json:215` (`timeout --signal=KILL 75s` on `test:satellite-fixture-network`) and `slots/map-merged.md` (`## Causes`, M4–M5, 2026-11-21).
- `[practitioner]` `merge-verify-time/forks/lanes-and-loop.md` (`## Findings`, `## Taken`, 2026-10-28).

### 4. Pitfalls & mitigations
- **Setting 3× from *solo* duration instead of *loaded* duration** causes load flakes (e.g., `capture-review.test.ts` is 10.6 s solo vs 69–144 s under load — 3× solo = 32 s would fail every merge!). *Removed by*: setting each script's ~3× ceiling from its post-cut duration **measured inside full `framework:verify:core` load** (in the rebalance leaf, after Leaves 1–4 land).
- **`bun test --timeout=N` only bounds individual tests, not whole-script growth** (adding 20 new 15 s tests passes `--timeout=30000` while adding +300 s). *Removed by*: applying whole-script `timeout` wrappers (or a process-group timeout) to script-level runners (`test:factory-update`, `test:sb-hero-first-paint`, `test:audit-satellite-network:fixtures`) and verifying `timeout --signal=TERM -k 10s` (rather than immediate `KILL`) so children like Chromium can clean up.
- **Orphaned browsers on `SIGKILL` timeout**: `timeout --signal=KILL` skips cleanup handlers. *Removed by*: using `SIGTERM` with a `-k 10s` grace window (`timeout -k 10s <T>s ...`) so `browser-owner` / `run-fixtures.ts` cleanup traps fire.

### 5. Unasked question
- Should `run-verify-stages.ts` also print a non-gating summary of the top-5 slowest core lanes/scripts (parsed from existing output) at the end of every run, so agents reviewing verify logs immediately see what set the wall without writing ad-hoc log parsers?

---

## Q6 — How is the work cut into leaves and how does each prove its saving?

### 1. Pick, reason, and cost
- **Pick: (a) Independent cut leaves per script group (1. `factory-update` history walk; 2. `emdash-kit` & `cf-workers-deploy` waits/parallel; 3. `audit-satellite-network`, `satellite-network` & `hero-first-paint` cuts/split/parallel; 4. sub-second wiring checks to `cheap`), each proving the structural work removed and its script's `Done in` below a same-host before-baseline with before/after recorded; then 5. one rebalance + timeout-guard leaf `blocked-by` leaves 1–4 proving full `framework:verify` on this host below today's recorded green median (no guessed fixed second caps, no suite-total criterion on the cut leaves).**
- **Reason**:
  1. **Matches `shapes.md` (`## Preflight and validation`)**: cost criteria must name structural work removed or beat a same-host measured baseline with before/after recorded; guessed wall-second caps are refused; cut leaves must not cite `merge_checks` commands.
  2. **Immediate merge-line relief**: Leaf 1 (`factory-update`) has no prerequisite and cuts `rest-b` by ~488 s as soon as it lands — dropping the live merge suite from ~13 min to ~8 min while Leaves 2–4 are still in flight, which directly accelerates the rest of the chart and the 8 leaves currently in framework's merge queue (`akrogon status`, 2026-11-21).
  3. **Disjoint ownership & clean keep-rule attribution**: each cut leaf owns separate skill/test directories, avoiding rebase friction and isolating any parallelism-induced flake to the exact leaf that introduced it (2026-10-19 keep-rule).
  4. **Honest final rebalance**: Leaf 5 measures the real post-cut loaded `Done in` times of every script once Leaves 1–4 have merged, packs `rest-a..d` by LPT, sets the loaded ~3× timeout ceilings (Q5), and records full `cheap` + `core` before/after on this host.
- **Cost**: 5 leaves (4 parallelizable + 1 final) instead of 1, with minor surgical `package.json` touches in Leaves 2–4 and full lane ownership in Leaf 5.

### 2. Rejected options
- **(b) One leaf for all of it**: Rejected. Bundles a production updater algorithm change (`run-factory-update.ts`) with 6 unrelated test suites and `package.json` lane tuning — delays the ~488 s Q1 relief behind all other work, risks merge conflicts with the 8 queued merge leaves, complicates review, and makes it impossible to attribute a parallelism-induced flake to a single change.
- **(c) Fixed second targets per script**: Rejected. Explicitly refused by `shapes.md` (`## Preflight and validation`: guessed wall-second caps refused) and vulnerable to the 30–40% host load variance observed in M4.

### 3. Evidence
- `[practitioner]` `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` (`## Preflight and validation`, 2026-11-21): exact cost-criterion rule and `merge_checks` refusal.
- `[better-than-training]` `issues/closed/merge-verify-time/verify-lane-balance/implementation/report.md` (2026-10-28): `akrogon run-check` refuses `merge_checks` commands directly, so the rebalance leaf measures `bun run framework:verify:cheap` + `bun run framework:verify:core` with identical script closure and records `wall_time=` + `Done in` before/after.
- `[better-than-training]` `akrogon status` (2026-11-21): 8 leaves currently queued in framework's `merge` phase; landing Leaf 1 first yields immediate ~5 min/run savings across the queue.

### 4. Pitfalls & mitigations
- **`package.json` merge conflicts across Leaves 2, 3, and 4**: each touches distinct script keys (`test:emdash-kit`/`test:cf-workers-deploy`; `test:audit-satellite-network*`/`test:satellite-network`; `framework:verify:cheap`/`hooks:selftest`/`hooks:verify:core`). *Removed by*: forbidding Leaves 1–4 from editing `rest-a..d` (owned exclusively by Leaf 5), keeping each leaf's `package.json` diff to its own script definitions.
- **Cut leaf passing solo but inflating under full-suite load**: *Removed by*: having Leaf 5 run the loaded `cheap` + `core` before/after measurement (checking the 2026-10-19 keep-rule on every `--parallel` move made by Leaves 2–3, dropping or tuning any move that causes a parallelism-only red or contention blowup).
- **Rebalance leaf's "before" baseline shifting after Leaves 1–4 merge**: if Leaf 5 only compares to its immediate base (which already has Leaves 1–4!), the net chart gain vs today's 12.9 min median could be obscured. *Removed by*: recording Leaf 5's criterion against **both** its immediate base (proving the rebalance + timeouts improve on Leaves 1–4) **and** today's recorded 2026-11-21 green median (~12.9 min in `issues/verify-runs.jsonl`), with the expectation of landing back near ~5 min (reporting the measured floor and blocking script if unreachable, per `verify-lane-balance/plan.md` D6).

### 5. Unasked question
- Where does `capture-review.test.ts` (the #1 remaining load flake: 8 reds Nov 12–21, 10.6 s solo vs 120 s timeout hit under today's 3,918 lane-s load) get verified? In Leaf 5's full loaded verify run, check `capture-review.test.ts`'s measured time — if dropping core load from ~3,920 → ~2,000 lane-s brings it comfortably back under ~60 s, no edit is needed; if it still sits near 100 s+, flag or fix its replay-consumer install cost so it doesn't stay the #1 red cause.
