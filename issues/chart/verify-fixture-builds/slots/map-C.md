# Opening Map: verify-input-cache (V3) & verify-fixture-builds (V2) (slot C)

**Evidence tiers:** `T1` direct code/command check · `T2` git/ledger/log data · `T3` primary practitioner docs/papers · `T4` engineering inference/estimate.

---

## 1. V3 (`verify-input-cache`): Forks That Change the Outcome

### F1. Lane topology & declared inputs (and who keeps the list true)
- **Empirical touch rates** (`git diff --name-only built_on tested_top` over last 150 merged leaves in `issues/merge-attempts.jsonl`, excluding `issues/`/`learnings/`) `[T2]`:
  - Root wiring (`package.json`, `bun.lock`, `bunfig.toml`, `tsconfig*`, `run-verify-stages.ts`): **23/150 (15.3%)**
  - `.claude/skills/_shared/`: **51/150 (34.0%)**
  - `emdash` (`dev-build-emdash/`, `dev-build-astro/kit/emdash/`, `dev-build-astro/test/emdash-kit/`): **20/150 (13.3%)**
  - `satellite` (`satellite-network/`, `dev-render-satellite`, `audit-satellite-network`, `renderers/`): **29/150 (19.3%)**
  - `.claude/hooks/`: **84/150 (56.0%)**
- **Three topology traps that make or break V3 hit rate:**
  1. **Blanket `_shared/` & raw `package.json`:** Putting all of `_shared/` (34%) + raw `package.json` (89 edits in 30 days, `verify-collapse/brief.md`) into every lane's key invalidates ~45% of merges `[T2]`. **Fork:** hash per-lane `_shared/libraries/<used>/` subdirs + the lane's **resolved script body** + `package.json` dependency fields (`dependencies`/`devDependencies`/`overrides`) + `bun.lock`/`bunfig.toml`/`tsconfig*`, not the whole `package.json` scripts map `[T4]`.
  2. **Monolithic `hooks:selftest`:** Out of 412 files in `.claude/hooks/tests/*.test.ts`, **171** reference `.claude/skills/`, **77** `.claude/workflow/`, **45** `.claude/workspaces/`, **36** `package.json`, **17** `integrations/`, **6** `docs/` (`grep` across `.claude/hooks/tests/`) `[T1]`. Kept monolithic, its honest input closure is almost the whole repo (~0–10% hit rate). **Fork:** split pure `.claude/hooks/` unit tests from cross-repo hook scanners (always-run), or mark `hooks:selftest` uncached `[T4]`.
  3. **`verify-collapse` single serial group:** `issues/open/lean-tests/test-trim/verify-collapse/brief.md` groups every surviving browser/server/build test into **one serial group** `[T1]`. One cross-area serial lane lets any single-area edit bust all heavy tests. **Fork:** keep area-partitioned serial lanes (matching `verify-lane-split` for `emdash`/`satellite-network`) or cache at per-area sub-group level inside the runner `[T4]`.
- **Keeping the input list true (fail-closed):** A declarative manifest (e.g. `.claude/hooks/scripts/verify-lane-inputs.json`) enforced by a cheap static guard in `framework:verify:cheap`: (a) every verify lane is either mapped or explicitly `uncached: true` (unmapped lanes default to **never cached**); (b) static TS/JS relative imports + `_shared/libraries/<lib>` references from files in a cached lane must lie inside its declared closure; (c) unknown dynamic cross-repo scanners (`contracts:verify`, `skills:scan`, `verify-aliases`/wiring check) stay `uncached: true` `[T4]`.

### F2. Where the green record lives & what keys it
- **Store location:** Must live **outside** both the git worktree (`akrogon/src/verify.ts:887,1047` creates & removes a fresh detached `verify-<id>` worktree every run) and `$TMPDIR` (`akrogon/src/run-check.ts:107-109,508-514` + `scope.ts:104-111` gives every run a fresh `$TMPDIR` deleted on exit) `[T1]`. Use `${XDG_CACHE_HOME:-$HOME/.cache}/tamdoma-framework/verify-input-cache/v1/` — both `HOME` and `XDG_CACHE_HOME` are explicitly forwarded by `akrogon/src/run-check.ts:58,60` and `verify.ts:1072,1084` `[T1]`.
- **Key:** SHA-256 over: `schema_version` + `lane_name` + resolved script command(s) + `git ls-tree` content hashes of declared repo paths (or working-tree file bytes if dirty, though dirty trees never write) + `package.json` dependency fields + `bun.lock` + `bunfig.toml` + `tsconfig*` + `bun --version` + `node --version` + Chromium/Playwright binary version + declared env allowlist (`NODE_ENV`, `TEST_*`, etc., excluding secrets/ephemeral `TMPDIR`/`AKROGON_RUN`) `[T1/T4]`.
- **Write rule (pre-push reality under signpost 4a):** `akrogon` runs `framework:verify` pre-push during `land`, never post-push on `main` (`verify.ts`, `land.ts`) `[T1]`. So write on clean, non-retried lane `exit === 0` inside a clean git worktree (`git status --porcelain` empty, not base-compare), atomically (`tmp` + `rename`), with bounded LRU/TTL prune (small JSON metadata records, <1 KB each) `[T4]`.

### F3. Shadow (log-only) window (signpost 2a)
- **Mechanism:** `run-verify-stages.ts:240` currently expands `lanePlanFor` **only** when `TAMDOMA_VERIFY_JOBS` is set `[T1]`. Always expand `lanePlanFor` so every lane is individually keyed and observed `[T1]`.
- **Judgment & length:** In shadow mode, every lane executes normally and logs `verify-lane <lane> shadow=hit|miss key=<12hex>` plus appends `{ts, sha, base, lane, key, shadow, exit}` to a shadow JSONL under the cache dir. A **miss** (false green) is any `shadow=hit` lane that exits non-zero **and** stays red after `framework:rerun` (separating known flakes via `verify-runs.jsonl` `rerun`). Switch skipping on only after **0 false-green misses** across a fixed window (proposed: **25–30 merged lands spanning ≥3 days**, with every enabled lane recording ≥3 shadow hits, plus planted-defect invalidation checks) `[T4]`.

### F4. Interaction with log format, `framework:rerun`, `decideSlow`, `base-compare`, and `resolvedOnMain`
- **Verify log & `scanBunOutput` (`akrogon/src/flaky.ts:50-139`):** Printing `verify-lane <lane> cached key=<hash>` (no `| (fail)` or `| Exited with code`) does not trigger failure/timeout parsing `[T1]`. `scanSuiteFacts` (`verify.ts:744-774`) sums `Ran N tests` and `Done in` lines, so `tests_run` and `script_count` drop on cached runs (informational only; nothing in `verify.ts` gates on them) `[T1]`.
- **`framework:rerun` (`rerun-named-failures.ts`):** Walks `package.json` `reachable('framework:verify')` and invokes failing `bun test` scripts directly — bypasses `run-verify-stages.ts` and cache completely; unaffected as long as `package.json` lane structure stays parseable `[T1]`.
- **`base-compare` (`verify.ts:1354`) & `resolvedOnMain` (`verify.ts:380-401`) — CRITICAL:** On a base compare (`passOnce(..., baseSha, scope, baseSha, headId)`), `AKROGON_BASE === git rev-parse HEAD` `[T1]`. If V3 skipped a lane on a base compare due to an older green entry, `knownRedReceipt` would falsely fail (`greenBase` / base `exit 0`), and a stale green hit on `main` would make `resolvedOnMain` falsely clear open `main-red` marks `[T1]`. **Fix (no akrogon change):** when `git rev-parse HEAD === process.env.AKROGON_BASE` (or `TAMDOMA_VERIFY_NO_CACHE=1`), **force uncached execution and evict any cached key that fails** `[T1/T4]`.
- **`decideSlow` (`verify.ts:275-287, 578-670`) — KNOWN 4a COLLISION:** Because V3 skips inside `framework:verify` (`item.reused === undefined`), cached runs stay `slowEligible`. After 5+ fast cached merges (~2–3 min), `normal_ms` drops via `Math.min(latest, rolling)` (`verify.ts:599`); subsequent legitimate cache-miss full runs (~11 min) exceed `1.5 * normal && ms - normal >= 120s` and fire false `merge slow` notices `[T1]`. **Fork:** accept noisy `merge-slow` alerts under 4a, or seed a follow-up akrogon leaf to exclude partially-cached runs from `slowEligible` `[T4]`.

### F5. What happens on `main` for a skipped lane
- Skipped lanes carry proof from the last uncached green run of the exact same input hash. Freshness & drift guard: **TTL expiry** (e.g. 7 days) or **every Nth land (e.g. N=20) forced uncached** catches external/OS/browser drift not in the key; any red on a base compare evicts the entry immediately `[T4]`.

### F6. Practitioners at scale (where they agree & what flips here)
- **Agree** (Bazel remote caching, Turborepo caching, Nx `namedInputs`, Gradle Build Cache, Google TAP) `[T3]`: (1) content-hash complete transitive inputs including toolchain & env — *"Missing task inputs can cause incorrect cache hits"* (Gradle); (2) never cache failing, retried, or nondeterministic runs; (3) atomic writes + explicit `--no-cache` bypass + periodic uncached audit; (4) split repo-wide tasks from area-local targets so cache granularity matches change locality.
- **What flips under signpost 4a (framework-only, plain `bun test`, pre-push land):**
  1. *No Bazel sandbox* to fail loudly on undeclared reads → compensate with shadow window (2a) + static import/manifest guard + unmapped-lane default-uncached `[T3/T4]`.
  2. *Dynamic `Bun.spawn` / YAML / fixture reads defeat pure import-graph tracing* (Turbo/Nx style) → declare coarse directory + per-library `_shared` closures, validated by static guard + shadow run `[T1/T4]`.
  3. *No post-merge CI writer* (Bazel/Turbo write-only-on-`main`) → allow writes from clean, non-retried candidate runs because keys are strictly content-addressed; block writes on dirty worktrees or reruns `[T1/T4]`.

---

## 2. V2 (`verify-fixture-builds`): Actual Repeated Setup, Safe Reuse & Post-V3 Value

### Where repeated setup actually sits (code + green log `walk-replay-fixture-trim/implementation/check-verify-1796503828136-2717368.log`)
1. **`test:emdash-conversion` — 670.8 s wall / 2,016.1 s case-time across 58 files** (`crawl-compare` 278.6 s, `static-parity` 266.5 s, `import` 222.4 s, `fill-local` 200.5 s, `add-offer` 133.1 s, `spine` 124.8 s = 61% of lane) `[T2]`:
   - `copyFixture` called **115× across 25 files** (`dev-build-emdash/test/helpers/index.ts`), copying 3 fixtures (`fixture`, `fixture-root-routes`, `fixture-simple-banner` — none has a `bun.lock`) `[T1]`.
   - `write-profile.ts:689` runs fresh `bun install --backend=copyfile` (**17 files**), followed by `build-seed.ts` (**17 files**), followed by `fill-local.ts` (**13 files** — boots a full `startLocalEmDash` `astro dev` server solely to seed `.wrangler/state` & mint `dev-token`, e.g. `helpers/content-fixture.ts:51-87`, `helpers/offer-hub.ts:74-96,147-163`), then tests boot `startLocalEmDash` (**16 calls / 11 files**) or `startProductionEmDash` (**4 calls / 3 files**, `bunx astro build` + `wrangler dev`) `[T1]`.
2. **`_shared/libraries/fixture-install/index.mjs` (`createFixtureRoot`) — 34 files repo-wide (28 calls / 22 files in `dev-build-astro/test`)** `[T1]`:
   - Copies source dir and runs fresh `bun install --backend=copyfile` every call (`fixture-install/index.mjs:28-56`). Major sink: `test:emdash-kit` (**274.3 s**) + `test:e2e:emdash-kit` (**52.9 s**) invoke `createFixtureRoot` across 8 test files on the exact same `emdash-kit/site` `package.json`/`bun.lock` `[T1/T2]`.
3. **Non-targets (already single-build or small):**
   - `test:sb-hero-first-paint` (**203.1 s**) already runs `astro build` **once** (`dev-build-astro/test/hero-first-paint/run.js:113`) and slices `dist` per case; its time is Playwright browser cases `[T1/T2]`.
   - `test:lead-trigger` (13.3 s), `test:mpa-navigation` (21.4 s), `test:remote-image` (3.0 s), `test:thin-build` (6.9 s) total only **44.6 s** `[T2]`.
   - `hooks:selftest` astro builds (`page-data-build-entry`, `build-routes`, `composition-spine`, `csp-spine`, `schema-spine`, `media-intake-spine`) and `test:cf-workers-deploy` (104.3 s) build distinct scenario fixtures (don't merge distinct scenarios) `[T1/T2]`.

### What can vs. cannot be shared safely (under signpost 4a: no shipped kit change)
- **Can share safely (per-run under `$TMPDIR`, auto-removed by akrogon's `startRunGuard` `ExecStopPost=rm -rf ${tmp}`, `akrogon/src/scope.ts:104-111`):** `[T1]`
  1. **`createFixtureRoot` installed `node_modules` tree:** Key on `(package.json + bun.lock + bun --version)` in `$TMPDIR/v2-install-cache/<hash>/` (flock + atomic rename); clone into each test's scratch dir with `cp --reflink=auto` (never hardlink — respects `fixture-install/index.mjs:7` hardlink-poisoning comment) `[T1/T4]`.
  2. **`dev-build-emdash/test/helpers/` pre-converted / pre-filled base snapshots:** Key on `treeHash(fixture + dev-build-emdash/scripts + dev-build-astro/kit/emdash + root bun.lock + env)` in `$TMPDIR/v2-emdash-cache/<hash>/` for immutable base states (`fixture` post-`write-profile`+`build-seed`, `fixture` post-`fill-local`, `fixture-root-routes`, `offer-hub` `prepareHub`). Each test clones to its own private scratch dir and boots its own server on its own `freePort()` with private `.wrangler/state` & `.emdash/` `[T1/T4]`.
- **Cannot safely share:**
  - **`startProductionEmDash` `dist/` across different ports:** `dev-build-astro/kit/emdash/local-dev.ts:320,350-352` bakes `SITE=http://127.0.0.1:<port>` into canonicals and asset URLs at `astro build` time `[T1]`. Sharing pre-build converted+installed+filled trees avoids `bun install` + `fill-local` dev-boot while leaving `local-dev.ts` product code untouched (signpost 4a) `[T1/T4]`.

### Worth doing after V3 and the trims?
- **Conditional yes — decide strictly from the post-trim measurement (signpost 5a):** V3 skips `emdash` on ~85% of merges (`emdash` touched 13.3% + root wiring 15.3%, `T2`). On the ~25–30% of merges where `emdash` *does* run (emdash/kit/root-wiring misses) plus developer leaf loops, `emdash` still binds wall time (~5–11 min) and burns ~2,000 CPU-s `[T2/T4]`. If `emdash-trim-area` leaves ≥5–8 slow `write-profile`/`fill-local` files or ≥3 `emdash-kit` `createFixtureRoot` callers, a small helper-only V2 cache pays off quickly; if trims collapse them to 1–2 spines, skip V2 `[T4]`.

---

## 3. Lifetime Pitfalls & Removals

| Pitfall | Evidence | Removal |
|---|---|---|
| Undeclared input causes silent false cache hit in V3 | Dynamic `Bun.spawn` & 171 cross-tree hook tests `[T1]` | Conservative closures + static guard in `cheap` + unmapped-lane default-uncached + shadow 0-miss window (2a) + TTL/periodic uncached sweep |
| Base-compare (`HEAD === AKROGON_BASE`) hits stale V3 cache, breaking `knownRedReceipt` / `resolvedOnMain` | `akrogon/src/verify.ts:380-401,1354` `[T1]` | Detect `HEAD === AKROGON_BASE` (and `TAMDOMA_VERIFY_NO_CACHE=1`), bypass cache, evict key on failure |
| `verify-collapse` lumps all browser/server/build tests into 1 serial lane, wrecking V3 hit rate | `verify-collapse/brief.md` `[T1]` | Partition serial lanes by area (or cache per-area sub-groups inside runner) |
| `decideSlow` fires false `merge slow` alerts on cache-miss runs once cached runs lower rolling median | `akrogon/src/verify.ts:281-287,592-605` `[T1]` | Explicit fork: accept under 4a, or follow-up akrogon leaf marking cached runs non-`slowEligible` |
| Dirty tree or `framework:rerun` poisons V3 cache | `rerun-named-failures.ts` runs 1–3 tests, not whole lane `[T1]` | Write V3 only on clean `git status --porcelain` + first-run lane `exit 0` inside `run-verify-stages.ts` |
| Concurrent lane/worker cache races (torn reads) | Parallel `--parallel=4/8` workers & parallel lanes `[T1]` | Per-key `flock` + build into sibling temp dir + atomic `rename` |
| Shared `dist/` port-bake or `.wrangler/state` cross-test leak | `local-dev.ts:350`, `offer-hub.ts:58-61` `[T1]` | Cache pre-build/pre-server snapshots only; clone mutable copy + fresh `freePort()` per test |
| Hardlink cache poisons Bun global cache on cleanup | `fixture-install/index.mjs:7` `[T1]` | Use `cp --reflink=auto` / `--backend=copyfile`, never hardlinks |
| Tmpfs / worktree bloat (`62 GiB` `/tmp`, `61.7 GiB` `akrogon.slice` `MemoryHigh`, root-state guard) | `run-with-root-state-guard.ts`, `scope.ts:104-111` `[T1]` | V2 in akrogon-guarded `$TMPDIR` (auto-deleted; explicit exit trap for non-akrogon runs); V3 metadata-only JSON under `~/.cache` with LRU/TTL prune |

---

## 4. Proposed Split Into Leaves (Real Dependencies Only, Signpost 3a Criteria)

All V3/V2 leaves wait behind `verify-lane-split` + `verify-collapse` (which rewrite `package.json` lanes); V2 also waits behind its owning `*-trim-area` leaves and V3 (signpost 5a).

1. **V3-1 `verify-lane-cache-shadow` (`verify-input-cache`)**
   - **Scope:** Unconditional `lanePlanFor` expansion in `run-verify-stages.ts`; lane-input manifest (per-library `_shared`, resolved script body + deps + lockfile + runtime versions + env; cross-repo scanners marked `uncached: true`); static closure/mapping guard in `framework:verify:cheap`; external cache dir under `${XDG_CACHE_HOME:-$HOME/.cache}/tamdoma-framework/verify-input-cache/v1/` with atomic writes, TTL/LRU, dirty-tree no-write, `HEAD === AKROGON_BASE` & `TAMDOMA_VERIFY_NO_CACHE=1` bypass; **log-only shadow mode** logging `shadow=hit|miss` and writing shadow JSONL.
   - **Blocked by:** `verify-lane-split`, `verify-collapse` (plus area-split alignment if `verify-collapse` hasn't landed yet).
   - **Done-criteria (3a):** Static guard rejects planted unmapped lane and out-of-closure import; unit tests prove key changes on source/`_shared` lib/`bun.lock`/env edits and stays stable on unrelated-area edit; `HEAD === AKROGON_BASE` & `NO_CACHE=1` bypass proven; ≥3 interleaved paired runs on 1–2 lanes in `systemd-run --user --scope --slice=akrogon.slice` (reading `cpu.stat` `usage_usec` before exit) prove shadow overhead ≤2 s and identical first-run & final test names/outcomes.

2. **V3-2 `verify-lane-cache-enable` (`verify-input-cache`)**
   - **Scope:** Enable lane skipping for shadow-proven lanes (behind recorded shadow report: 0 non-flake false-greens over 25–30 merged lands / ≥3 days, ≥3 shadow hits per enabled lane); add TTL/periodic uncached refresh and red-on-base-compare eviction.
   - **Blocked by:** `verify-lane-cache-shadow` (+ shadow window completion).
   - **Done-criteria (3a):** Fixed pass line before running; ≥3 interleaved paired runs (`cache warm` vs `TAMDOMA_VERIFY_NO_CACHE=1`) on one pinned base in `systemd-run --user --scope --slice=akrogon.slice` (`cpu.stat` `usage_usec` before exit) on representative hit & miss lanes; negative cases prove (a) editing a declared input rebuilds/reruns and catches a planted defect, (b) `HEAD === AKROGON_BASE` runs fresh and evicts on red, (c) `framework:rerun` reruns a named failure from an uncached lane; quality first (identical names/outcomes on miss, 0 shadow misses), then fixed minimum median CPU-s cut on hit lane, then wall time.

3. **V2-1 `fixture-install-run-cache` (`verify-fixture-builds`, conditional on post-trim probe)**
   - **Scope:** First measure surviving `createFixtureRoot` duplicate installs after trims; if duplicates survive (e.g. `emdash-kit` ≥3 installs), add per-run `$TMPDIR` `node_modules` cache keyed by `(package.json + bun.lock + bun --version)` inside `_shared/libraries/fixture-install/index.mjs` (flock + atomic rename + `cp --reflink=auto`, exit cleanup for non-akrogon runs). If none survive, report and change nothing.
   - **Blocked by:** `emdash-trim-area`, `site-build-trim-area`, `satellite-render-trim-area`, `hook-cli-trim-area`, `hook-lane-trim-area`, `deploy-trim-area`, `verify-collapse`, `verify-lane-cache-enable` (signpost 5a).
   - **Done-criteria (3a):** Fixed minimum median CPU-s cut set after post-trim measurement; ≥3 interleaved before/after runs of the affected lane (`test:emdash-kit` / surviving lane) in `systemd-run --user --scope --slice=akrogon.slice` (`cpu.stat` `usage_usec` before exit); identical first-run & final test names/outcomes; negative cases prove changed `package.json`/`bun.lock` reinstalls and planted defect turns red; concurrent tests have isolated dirs; cache lives under `$TMPDIR` with zero worktree writes (`run-with-root-state-guard.ts` green).

4. **V2-2 `emdash-fixture-prep-cache` (`verify-fixture-builds`, conditional on post-trim probe; merge into V2-1 if post-trim scope is tiny)**
   - **Scope:** Measure surviving `dev-build-emdash` `write-profile`/`build-seed`/`fill-local` repetitions after `emdash-trim-area`; if duplicates survive, add per-run `$TMPDIR` snapshot caching inside `dev-build-emdash/test/helpers/` keyed by `treeHash(fixture + scripts + kit/emdash + root bun.lock + env)` — zero changes to shipped `kit/emdash/local-dev.ts` (signpost 4a).
   - **Blocked by:** `emdash-trim-area`, `verify-lane-split`, `verify-collapse`, `verify-lane-cache-enable`.
   - **Done-criteria (3a):** Fixed minimum median CPU-s cut set after post-trim measurement; ≥3 interleaved before/after runs of surviving `emdash` lane(s) in `systemd-run --user --scope --slice=akrogon.slice` (`cpu.stat` `usage_usec` before exit); identical first-run & final names/outcomes; negative cases prove fixture/script/kit edits bust cache and catch a planted defect; parallel tests keep private `.wrangler/state`, `.emdash/`, `freePort()`; zero diff under `kit/emdash/`; cache under `$TMPDIR`.

---

## 5. Questions This Brief Did Not Ask (To Settle in Forks)

1. **`verify-collapse` serial lane partitioning:** Should we amend `verify-collapse` (still in `plan.synthesis`) now to emit per-area serial lanes instead of one monolithic serial group, so V3 doesn't have to immediately re-split what `verify-collapse` just collapsed?
2. **Splitting `hooks:selftest`:** Is splitting pure `.claude/hooks/` unit tests from the ~171+ cross-repo hook tests (`skills/`, `workflow/`, `workspaces/`, `package.json`) in scope for V3-1, or do we accept `hooks:selftest` (~24% of `bun test` time) staying uncached?
3. **`decideSlow` false `merge slow` alerts under 4a:** Accept bogus `merge slow` notices on cache-miss full runs after V3-2 lowers `normal_ms`, or file a tiny akrogon issue (outside 4a) to exclude partially-cached runs from `slowEligible`?
4. **Candidate-write trust model:** Confirm writing content-addressed V3 entries from clean, non-retried candidate `akrogon verify` runs (since akrogon has no post-push verify hook on `main`), vs restricting writes to `AKROGON_RUN`-present runs only.
5. **Standalone (non-akrogon) developer runs:** Should manual `bun run framework:verify` outside `akrogon` bypass V3 by default (opt-in via env) and clean its own per-process V2 temp dir on `run-verify-stages.ts` exit?
