# Fork notes: merge-suite-truth / verify-load (slot C)

Verified at `HEAD` `cd021adb3d` and `akrogon` `ddff2ddccc8d` on `2026-11-23`.

---

## Q1. Proving history-freedom once nested `test:satellite-content` and checkout copies go (`#849`)

- **Pick:** Delete the nested `test:satellite-content exits 0` test and both full-checkout `materializeFramework` copies in `.claude/hooks/tests/verify-history-free.test.ts:63-82,152-161`. Prove the two properties directly:
  1. Run `test:satellite-content` in its one direct `framework:verify:rest-b` slot (`package.json:198`) with `GIT_DIR=/dev/null` (or `GIT_CEILING_DIRECTORIES=$PWD`) so any test reading framework git objects fails immediately at runtime with zero second run and zero repo copy.
  2. Keep `schema-producer-gate.ts` coverage (`verify-history-free.test.ts:163-178`) on a minimal 3-file scratch git repo (1 dummy consumer commit + `.claude/installed-release`, no checkout copy; <200 ms).
  3. Extend `.claude/workspaces/seo/satellite-network/test/no-test-respawn.test.ts:15-18` `TEST_DIRS` to include `.claude/hooks/tests` (excluding only locked meta-tests) so no future leaf evades the respawn guard as `verify-history-free.test.ts:10-13` did.
  - *Reason:* Removes a duplicate whole-suite rerun and two full repo copies (Signpost 5a) while preserving live runtime enforcement of the exact consumer history-free property.
  - *Cost:* Any legitimate git call added later to `test:satellite-content` must create its own temp repo with explicit `cwd` + unset `GIT_DIR`.
- **Rejected:**
  - *Single-file consumer scratch copy:* Still copies the repo tree and runs a duplicate subprocess.
  - *Static grep for `git` in `test:satellite-content` only:* Misses transitive helper imports that shell out to `git`.
  - *Keeping nested rerun after `akrogon#148` tmpfs:* Violates Signpost 5a ("A nested whole-suite rerun is removed").
- **Evidence:**
  - `practitioner` | `.claude/hooks/tests/verify-history-free.test.ts:10-13,63-82,152-161` | 2026-11-23: explicitly placed under `hooks/tests` to bypass `no-test-respawn.test.ts`; copies checkout twice and reruns `test:satellite-content`.
  - `practitioner` | `issues/closed/verify-history-free/verify-history-free/brief.md` | 2026-11-23: `baseKinds()` git reader in `finding-records.test.ts` is already deleted; grep of `test:satellite-content` files shows 0 remaining git calls.
  - `practitioner` | `package.json:198` | 2026-11-23: `framework:verify:rest-b` already executes `test:satellite-content`.
  - `practitioner` | `issues/verify-runs.jsonl` (Nov 21–23) | 2026-11-23: 25 merge reds on `test:satellite-content exits 0`; 0 in 3 post-`18669087e4` merges.
- **Pitfalls:**
  - *Setting `GIT_DIR=/dev/null` globally could break a test that creates its own temp git repo:* Removed by using `GIT_CEILING_DIRECTORIES` (blocks discovery of the framework checkout while allowing temp repos under `TMPDIR`) or verifying with a charting probe on `bun run test:satellite-content`.
  - *Adding `.claude/hooks/tests` to `no-test-respawn.test.ts` may trip existing nested hook tests (`context-acceptance-consumer-lock.test.ts`, `satellite record`, `run-effort-guard-live`):* Removed by a charting probe listing all `hooks/tests` respawn hits and deciding per-file deletion vs. narrow exclusion.
- **Unasked question:** Why did `satellite record keeps the prior fixture` (23 merge reds) and `run-effort-guard-live` (12 merge reds) fail alongside `#849` in `hooks:selftest` — are they also hidden nested reruns that should be audited in this same chart?

---

## Q2. Connecting `TAMDOMA_VERIFY_JOBS` on merge verify & HEAD measurement (Signpost 6a)

- **Pick:** Measure `HEAD` first (after `#849` removal): run controlled merge-verify benchmarks on this 32-thread / 123 GB host at `unset` (13 lanes), `6`, and `4`, recording wall time and `/proc/pressure/cpu`. Then wire the measured optimal value (candidate **`6`**) directly in **`issues/config.yaml` `merge_checks.verify`** (e.g., `TAMDOMA_VERIFY_JOBS=6 bun run framework:verify`) AND add `TAMDOMA_VERIFY_JOBS` to `issues/config.yaml` `pass_env` only as an override; also replace bare `'bun'` with `process.execPath` in `.claude/hooks/scripts/run-verify-stages.ts:77`.
  - *Reason:* `akrogon/src/verify.ts:926` only forwards `pass_env` from the caller's environment — adding `TAMDOMA_VERIFY_JOBS` to `pass_env` alone leaves it `undefined` in headless daemons and fresh shells, launching all 13 `framework:verify:core` lanes (plus `--parallel=8`/`4` inner workers) simultaneously. Putting the value in `merge_checks.verify` makes repo config the one home (Signpost 1a). At `6`, the 4 `rest-*` buckets + `hooks:selftest` + `core-lane-*` still overlap without serializing long buckets.
  - *Cost:* One benchmark probe before locking the integer; slight wall-time increase on a completely idle host in exchange for capping peak CPU pressure (`site-review-rerecord-by-unit` hit `cpu: 187,022,588` at 773 s on Nov 23).
- **Rejected:**
  - *`pass_env` alone without repo default:* Silent fallback to uncapped 13 lanes whenever the caller shell does not export it.
  - *Low cap (`2`–`3`) without HEAD measurement:* Serializes the 4 sequential `rest-*` buckets (`package.json:197-200`), lengthening merge wall time and violating Signpost 6a.
  - *Leaving `TAMDOMA_VERIFY_JOBS` unwired:* Preserves dead code (`run-verify-stages.ts:144`) and uncapped 25+-worker spikes during active-leaf contention.
- **Evidence:**
  - `practitioner` | `.claude/hooks/scripts/run-verify-stages.ts:41-66,77,144` | 2026-11-23: parses `TAMDOMA_VERIFY_JOBS`; unset delegates whole stage to `bun run --parallel`.
  - `practitioner` | `issues/config.yaml:7,11` & `akrogon/src/verify.ts:926` | 2026-11-23: `pass_env` lists only `[DISPLAY, WAYLAND_DISPLAY, XDG_RUNTIME_DIR]`; `merge_checks.verify` sets no cap.
  - `practitioner` | `issues/merge-attempts.jsonl` (Nov 23, last 10 rows) | 2026-11-23: post-`akrogon#148` IO pressure dropped 100x (~70M -> ~0.5M) and wall time dropped to 436–486 s, while `site-review-rerecord-by-unit` spiked to 773 s / `cpu: 187M`.
  - `practitioner` | `nproc` / `free -h` | 2026-11-23: host has 32 threads, 123 GB RAM (73 GB available).
- **Pitfalls:**
  - *`run-verify-stages.ts` caps top-level lanes only, while `hooks:selftest` spawns `--parallel=8` inside one lane:* Removed by measuring peak CPU pressure in the charting probe and checking if `--parallel=8` needs alignment with the lane cap.
  - *`run-verify-stages.ts:57` regex only matches `bun run --parallel`:* Removed by a leaf done-criterion proving `verify-stage` launches at most `<N>` simultaneous children on real `framework:verify:core`.
- **Unasked question:** Does `issues/config.yaml` `checks.cheap` (which runs on up to 3 repo / 9 global active leaves simultaneously) also need a lane cap, since competing leaves generate the host CPU load?

---

## Q3. Where the `#851` fix lands

- **Pick:** Land `#851` at the **shared consumer-script spawn helper** in `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (export `spawnConsumerBun` / `BUN_BIN = process.execPath` using `scriptEnv(consumer)` and surfacing `result.error?.message` when `stderr` is undefined), route all 3 bun spawns in `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts:196,313,593` and other `scriptEnv`/stripped-`env` callers through it, and fix `run-verify-stages.ts:77` + `verify-history-free.test.ts:33`.
  - *Reason:* On a `mise`-bun consumer (`MDConsultingNY/doctor-lanna`), 5,699 of 5,700 `hooks:selftest` tests passed because they inherit `process.env.PATH`; only stripped-`env` (`env: {}`) spawns fail `ENOENT` on bare `'bun'`. Fixing the shared replay helper eliminates the entire stripped-`env` class (8 tests construct `env: {}` `ReplayConsumer`s) without a 437-site churn diff (Signpost 3a).
  - *Cost:* Leaves ~430 inherited-`PATH` bare `'bun'` test spawns untouched (they continue working under any `PATH`-installed bun including `mise`).
- **Rejected:**
  - *Only `capture-audit.ts:196` (`seedTechPack`):* Leaves `capture-audit.ts:313` (identical `env: scriptEnv(consumer)` + bare `"bun"`) and sibling stripped-`env` tests broken (past merge mistake #3: fixing one instance of a class).
  - *Bulk-rewriting all 437 bare `'bun'` spawns across `.claude/`:* Huge conflict surface with zero functional gain for spawns that inherit `PATH`.
- **Evidence:**
  - `practitioner` | `.claude/hooks/tests/backlink-capture-seeds.test.ts:24`, `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts:196-206,313,593` | 2026-11-23: `env: {}` strips `PATH`; bare `"bun"` returns `stderr: undefined` on `ENOENT`, crashing `build.stderr.trim()`.
  - `practitioner` | `git grep` on `.claude/` | 2026-11-23: 437 bare `'bun'` spawns vs. 226 files using `process.execPath`; 8 test files construct `env: {}` consumers; `satellite-replay-consumer.ts:42-44` (`scriptEnv`) is the shared env builder.
  - `practitioner` | `bun test ./.claude/hooks/tests/backlink-capture-seeds.test.ts` on `HEAD` | 2026-11-23: passes in 39 ms on this host (where `bun` is in default PATH).
- **Pitfalls:**
  - *A test run on a host with `/usr/bin/bun` passes even if bare `'bun'` leaks back:* Removed by a leaf done-criterion running `backlink-capture-seeds.test.ts` with `PATH=/nonexistent` (or an empty-`PATH` env assertion).
- **Unasked question:** Should `capture-audit.ts:619` (`claude`) and `:755` (`jq`) also guard `result.stderr`/`result.stdout` against `ENOENT` so missing tools report their binary name instead of `TypeError`?

---

## Q4. What changes for `#850` after measuring on HEAD

- **Pick:** **Measure under loaded `HEAD` merge conditions first (Signpost 6a)**; structurally, **lazy-import `@playwright/test` and `fontkitten`** inside live capture in `.claude/workflow/scripts/capture-chain-evidence.ts:28-29` (zero behavior change, removes ~529 ms cold import on every child launch, especially the no-op matching-capture replay test `chain-evidence.test.ts:243` which currently takes 1,566 ms). Keep the `15_000` ms limit untouched (Signpost 5a). Only if post-Q1/Q2 loaded runs still threaten `15_000` ms, split the live-tool-invocation check (`L219`) from the redundant full `chainRunBuild` + `launchIsolatedBrowser` font gate (already proven in `chain-recorded-audit.test.ts`).
  - *Reason:* On quiet `HEAD` (32 cores), `chain-evidence.test.ts:219` takes **2,654 ms** (whole file 4.61 s) — comfortable at idle, but only ~5.6x headroom under CPU contention (`187M` spikes) because `L219` pays 529 ms import + full `chainRunBuild` (`L385`) + Chromium font gate (`L189/284`) just to verify a missing recording invokes the `lighthouse` stub. Lazy-importing removes wasted work on the replay path immediately; deferring any deeper refactor until after Q1/Q2 honors Signpost 6a.
  - *Cost:* Minor refactor moving two static imports to dynamic `await import(...)` in `capture-chain-evidence.ts`.
- **Rejected:**
  - *Raising `15_000` ms:* Prohibited by Signpost 5a.
  - *Dropping `#850` without loaded measurement:* Only 3 merges ran since `18669087e4`; `2,654 ms` quiet still risks tripping at 6x CPU pressure.
  - *Replacing the CLI subprocess test with unit-only `planChainCapture` calls:* Loses proof that the CLI entrypoint wires `planChainCapture` to live tool invocation.
- **Evidence:**
  - `practitioner` | `bun test ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` on `HEAD` | 2026-11-23: `capture starts live collection` 2,653.64 ms; `matching capture` 1,566.00 ms; `only the changed state` 11.64 ms; total 4.61 s.
  - `practitioner` | `bun -e "await import('.../capture-chain-evidence.ts')"` | 2026-11-23: 529 ms top-level import cost (`@playwright/test`, `fontkitten`, `run-fixture-network`).
  - `practitioner` | `.claude/workflow/scripts/capture-chain-evidence.ts:28-29,189,284,385` | 2026-11-23: live path executes `chainRunBuild` + `launchIsolatedBrowser` before reaching stubbed `lighthouse`.
- **Pitfalls:**
  - *Type-only imports (`Browser`, `Page`, `Font`) stay `import type` while runtime imports become dynamic:* Removed by running `hooks:typecheck` / `skills:typecheck` in leaf verify.
- **Unasked question:** Does `chain-recorded-audit.test.ts` (13+13+8 merge reds Nov 21–23) share the same `chainRunBuild` + Chromium cold-start bottleneck under loaded `HEAD`?

---

## Q5. Akrogon-owned gaps to file as seeds & leaf dependencies

- **Pick:** File **all three** as separate `akrogon` seeds via `seed-issue`, with **zero `blocked-by` dependency** from any `merge-suite-truth` leaf:
  1. **Red verify logs lost on leaf close/retry** (`akrogon/src/AREA.md:5`, `reconcile.ts:655,872` — causes 35 `"(log gone)"` rows in `akrogon flaky`): preserve a red-run log or failure-tail artifact indexed by `run` id outside the ephemeral leaf tree.
  2. **`tested_top` absent on red `merge-attempts.jsonl` rows** (`akrogon/src/attempts.ts:83`, `phase.ts:761,834,870`, `land.ts:214,244` — verified on Nov 23 `10:40:57Z` red row `tested_top=None`): record the tested commit SHA (`top`) on red attempts, not only green ones.
  3. **Load-blind admission** (`akrogon/src/next.ts:411-418`, `admission.ts:1-60`, `attempts.ts:13` — gates only on static `max_active`, reads `/proc/pressure` post-hoc only, 0 `loadavg` checks): gate/defer new leaf launches when host CPU pressure is high or while a `land: true` merge verify holds admission.
  - *Reason:* Every gap lives strictly in `/home/ivan/.akrogon/releases/.../src/`; every `merge-suite-truth` leaf (`#849`, `TAMDOMA_VERIFY_JOBS`, `#851`, `#850`) is 100% framework-owned and works on shipped `akrogon`.
  - *Cost:* Until `akrogon` ships load-aware admission, framework merge runs rely on `TAMDOMA_VERIFY_JOBS` (Q2) to bound self-inflicted load.
- **Rejected:**
  - *Blocking `merge-suite-truth` leaves on `akrogon` seeds:* Stalls immediate framework throughput fixes for cross-repo work that is strictly additive.
  - *Omitting `tested_top` or red-log seeds:* Preserves loop L-lostlog (future diagnoses blind to exact tested SHA and failure tail).
- **Evidence:**
  - `practitioner` | `akrogon/src/attempts.ts:83`, `land.ts:214,244`, `phase.ts:761,834,870` | 2026-11-23: `land.ts` holds `top`, but `appendAttempt` logs `batch.tested_top` which is unset on red runs (`merge-attempts.jsonl` `2026-11-23T10:40:57Z` `tested_top=None`).
  - `practitioner` | `akrogon/src/next.ts:411-418`, `admission.ts:1-60`, `AREA.md:5`, `reconcile.ts:655,872` | 2026-11-23: count-only `max_active` admission; run roots removed at end and leaf worktrees deleted on close/fail.
- **Pitfalls:**
  - *Filing seeds against `framework` instead of `akrogon`:* Removed by `seed-issue` routing rule for akrogon-owned paths (`src/attempts.ts`, `src/admission.ts`, `src/reconcile.ts`).
- **Unasked question:** Should `akrogon`'s `verify` keep a bounded summary (failing command + failing test names + last 50 stderr lines) directly inside `verify-runs.jsonl` so `akrogon flaky` never depends on mutable leaf log paths at all?
