# Opening Map: full-suite-load-flakes (Slot C)

## 1. Per-Test Mechanisms & Prior Flake Overlap

Evidence from `issues/verify-runs.jsonl` (2026-11-19 `scope: merge` logs/archives) and live probes on `main`. **Two `INTAKE.md` items are not 5 s timeouts**: `step-commit.test.ts` is a detached `git gc --auto` race; `foundation-split-acceptance.test.ts` is a Linux coarse-clock `mtimeMs < phase_entered_at` bug (2026-11-18).

| Named test | File & suite | Mechanism (code cited) | Prior leaves |
|---|---|---|---|
| `ingest-spider-findings CLI > criterion 1` | `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` (`criterion 1`, `runIngest`, `diff`) / `test:technical-page-inventory` (`package.json`) | **5 s default on heavy serial work**: no `--timeout` in `package.json` or `test(...)`. Copies 3 bundles, runs 6 sequential `Bun.spawnSync` CLIs, parses all CSVs, runs O(N^2) `diff()` (`indexOf` + `splice`). **2,621 ms idle**; timed out twice on 2026-11-19 (`resolver-keeps-output-path` 5,629 ms, `one-mockup-layout` 5,652 ms, `exitCode: null`). | None. |
| 5 git-commit tests (`forced git failure`, `index.lock`, `duplicate delivery`, `disabled config`, `literal pathspecs`) | `.claude/hooks/tests/step-commit.test.ts` (top-level setup + `forced git failure` + trailing 4 tests) / `hooks:selftest` | **Detached `git gc --auto` race + shared-repo cascade**: setup copies **5,457 files** from `.claude/` into one shared `tmpDir` and commits (`git add . && git commit`), creating **28 loose objects in `.git/objects/17/`** (probed live; exceeds Git's 27-object `gc.auto` heuristic). Without `gc.auto=0`, a prior commit (`batch isolation`) forks detached `git gc --auto`. While `forced git failure` renames `.git` -> `.git.bak`, the daemon writes relative `.git/...`; `finally { fs.renameSync('.git.bak', '.git') }` throws **`ENOTEMPTY`** (`underscore-deliverable-names` log), leaving `.git` broken and cascading `not a git repository` into all 4 remaining tests (3–6 ms each). | `flaky-tests/flaky-test-fixes` fixed other `gitCommitOnly` flakes; untouched here. |
| `startLocalEmDash resolves after listen` | `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` + `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (`startLocalEmDash`) / `test:emdash-kit` | **Hardcoded 30 s cap inside Astro CLI**: `startLocalEmDash` spawns `bunx astro dev --background --force`. Astro's `background()` (`node_modules/astro/dist/cli/server.js`) hardcodes `const timeout = 3e4` (no flag/env override). Under load avg 19–25, Astro + Vite + `workerd` + EmDash cold boot exceeds 30 s; Astro SIGTERMs its child, prints `Dev server failed to start within 30s.` (`impeccable-html-captures` log), and exits 1 (81,257 ms total: ~51 s `createFixtureRoot` install + 30 s cap). | **Yes (other cause)**: `verify-flake-repairs/kit-fixture-dispose` (`cc87dd610`, `6c5ef0fd9`) fixed `afterAll` disposal; untouched 30 s cap. |
| `site-design chain stages > broken fixture package` | `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` + `run-fixture-network.ts` (`execChainDesignCheck`) / `test:satellite-network` | **5 s default on multi-subprocess test**: no `--timeout` in `package.json`. Test 4 uses `chainTest(..., 12_000)`, while tests 1–3 use bare `test(...)` (5 s default) despite seeding, copying packages, and spawning `bun check-site-design.ts` per site + `--network`. **1,022 ms idle**; timed out at 5,253 ms (`impeccable-html-captures`, `killed 1 dangling process`). Sibling tests 1 & 3 also appear in `akrogon flaky` (2026-11-18). | **Partial**: `122d04758`, `2f9e0f0b7`, `3458957b9`, `107cf6250` calibrated test 4 only. |
| `route-buckets legacy fixture` hook timeout | `.claude/skills/dev-build-emdash/test/route-buckets.test.ts` (`afterEach`) / `test:emdash-routes` | **Untimed `afterEach` deleting `node_modules`**: tests set 60–300 s, but `afterEach` and `test:emdash-routes` set no timeout -> **5 s hook default**. `write-profile.ts` runs `bun install --backend=copyfile` into scratch; `afterEach`'s `rm` exceeded 5 s (`impeccable-html-captures`, 18,472 ms, `a beforeEach/afterEach hook timed out`). Same-suite `served-rest-routes.test.ts` has an identical untimed `afterAll` (`server.stop()` + `rm`). | None on `route-buckets.test.ts`; `kit-fixture-dispose` set the per-test `finally` precedent. |
| `design-phase close survives pruned handoffs` (+ sibling `design-prep home rebind`) | `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` / `test:homepage-design` | **5 s default on 8–17 sequential `bun` spawns**: no `--timeout` in `package.json` or tests. `criterion 1` runs **17 sequential `bun` spawns** (`prep` x4, `admit` x4, `evalAttempt` x4, `stampComplete` x4, `close` x1) — **2,840 ms idle**, timed out at 5,001 ms on `main` `7556d9d9b`. Same day (`9d3f2b801`), `design-prep home rebind > an operator redesign overrides...` (8 spawns, **2,677 ms idle**) timed out at 5,024 ms. | None. |
| `each split check is accepted only by its own empty-envelope run` | `.claude/hooks/tests/foundation-split-acceptance.test.ts` (`blueprintState`, `completeDispatch`) + `.claude/hooks/validation/validate-phase-sequence.ts` (`currentPhaseDoneLogPath`) / `hooks:selftest` | **NOT a timeout — `CLOCK_REALTIME` vs coarse-mtime skew**: `hooks:selftest` already sets `--timeout=30000`. Failed in **579.58 ms** (`impeccable-html-captures` log) with `[BLOCK][phase-sequence] Skipped 1 phase(s); expected development-foundation-data-verify` on `completeDispatch(COMPONENT)`. `blueprintState` stamps `phase_entered_at: Date.now()` and immediately writes the `DATA` handoff. Linux `mtime` uses `CLOCK_REALTIME_COARSE`, lagging `Date.now()` by up to one tick (probed on `/var/tmp` btrfs: **178/200 trials had `mtimeMs < Date.now()`**, min `-1.041 ms`). Commit `2ec4eb4fa` (`walk-rewind U2`, 2026-11-18) added `handoffMtime < state.phase_entered_at`, rejecting the fresh handoff. | None; regression from `2ec4eb4fa` (2026-11-18). |

## 2. Material Forks

1. **`startLocalEmDash` vs Astro's hardcoded 30 s `--background` cap** (Signpost 3a):
   - **1a (Recommended)**: Spawn `astro dev` directly in `kit/emdash/local-dev.ts` (plus mirrored `test/emdash-kit/site/src/emdash/local-dev.ts`) without `--background`; own readiness polling (e.g. 120 s default), `.astro/dev.log`, server replacement, and `stop()`. Fixes all ~15 callers and consumers. *Risk*: edits consumer kit code; must preserve replacement, `stop()`, and `fixture-dispose.test.ts` contracts.
   - **1b**: Keep `--background` and retry once on 30 s timeout. Keeps `.astro/dev.lock` CLI commands (`stop`/`status`/`logs`), *but* fails if two boots exceed 30 s and blurs criterion-2 errors.
   - **1c**: Test-only pre-warm/serialization. Leaves other callers and consumers exposed.

2. **`validate-phase-sequence.ts` coarse-mtime skew** (Signpost 3a):
   - **2a (Recommended)**: Fix in `validate-phase-sequence.ts` (`currentPhaseDoneLogPath`) using a tight coarse-clock bound (`<= 50 ms`, or `Math.min(state.phase_entered_at, stateFileStat.mtimeMs)` on live `state.md`). Removes the production race from `2ec4eb4fa` while blocking stale files. *Risk*: over-wide slack weakens rewind freshness.
   - **2b**: Backdate `phase_entered_at` only in `foundation-split-acceptance.test.ts`. Violates Signpost 3a; leaves live Linux callers vulnerable.

3. **`step-commit.test.ts` repair depth**:
   - **3a (Recommended)**: Set `gc.auto=0`, commit minimal files (exclude the 5,457 `.claude/` files from `git add .`), AND isolate `forced git failure` in its own temp repo.
   - **3b**: Only set `gc.auto=0`. Keeps committing 5,457 files and shared-repo cascade risk.

4. **Timeout-bound suites** (`verify-load-flakes` CHART.md Off route forecloses a global raise; per-suite floors stand):
   - **4a (Recommended)**: Fix structural causes first (per-test `finally` in `route-buckets.test.ts`, bounded teardown in `served-rest-routes.test.ts`; O(N) map `diff()` in `ingest-spider-findings.test.ts`; `chainTest` on `site-design-chain.test.ts` tests 1–3) plus `--timeout=30000` on `test:technical-page-inventory` and `test:homepage-design`.
   - **4b**: Raise timeouts only. Keeps flag-coupled hook teardown, O(N^2) diff, and dangling children.

## 3. Practitioner Questions

1. Do consumers rely on `astro dev status`/`logs`/`stop` reading `.astro/dev.lock` after `startLocalEmDash` (Fork 1a vs 1b)?
2. Are same-file/suite siblings (`served-rest-routes.test.ts` `afterAll`; `design-prep home rebind`; `site-design-chain` tests 1 & 3) in scope?
3. Should `held-files.test.ts` (also renames `.git` -> `.git.bak`) get `gc.auto=0` / isolated `.git` removal too?
4. Should `site-design-chain.test.ts` tests 1–3 use `chainTest` (kills dangling children) or plain `test(..., limitMs)`?

## 4. Pitfalls & Removals

- **Kit copy & source guards**: `local-dev.test.ts` enforces byte-identity with `test/emdash-kit/site/src/emdash/local-dev.ts`; `fixture-dispose.test.ts` scans `local-dev.test.ts` (no `afterAll`/`afterEach`, 3 `fixture()` tests with `dispose()` in `finally`, error naming `"bunx"` when `PATH="/nonexistent"`). *Removal*: sync both copies; run full `test:emdash-kit`.
- **Untimed sibling hook**: fixing only `route-buckets.test.ts` leaves `served-rest-routes.test.ts`'s untimed `afterAll`. *Removal*: cover both in one leaf.
- **Rewind-freshness regression**: loose slack weakens `validate-phase-sequence.test.ts` tests 15–17. *Removal*: cap `<= 50 ms`; pin `-2 ms` pass and `-60 s` block.
- **Dangling children**: bare `test()` timeouts in `site-design-chain.test.ts` left `killed 1 dangling process`. *Removal*: use `chainTest`; keep `chain-timeout.test.ts` green.
- **`package.json` conflicts**: adjacent script edits across leaves need rebase only (no `blocked-by`).

## 5. Leaf Split & Red-First Proofs (Signposts 4a, 5a)

Seven **independent leaves (no `blocked-by` edges)**; zero live model runs or outside calls (Needs N6: none). Timeout leaves prove red-first via `systemd-run --user --scope -p CPUQuota=15%`.

1. **`step-commit-gc-isolation`** (`.claude/hooks/tests/step-commit.test.ts`; audit `held-files.test.ts`): `gc.auto=0`, minimal initial commit, isolated `forced git failure`. *Proof*: reproduce `objects/17` >= 27 / concurrent `.git` write -> `ENOTEMPTY` cascade before; green after.
2. **`phase-sequence-mtime-skew`** (`.claude/hooks/validation/validate-phase-sequence.ts`, `validate-phase-sequence.test.ts`, `foundation-split-acceptance.test.ts`): tolerate coarse-clock skew. *Proof*: `handoffMtime = phase_entered_at - 2` fails before, passes after; `STALE_MTIME` (`-60_000`) stays blocked; `/var/tmp` loop + `foundation-split-acceptance.test.ts` green.
3. **`emdash-local-dev-startup`** (`.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`, `test/emdash-kit/site/src/emdash/local-dev.ts`, `test/emdash-kit/local-dev.test.ts`): lift Astro's 30 s cap. *Proof*: delayed-readiness shim (> 30 s) fails before, passes after; `test:emdash-kit` (incl. `fixture-dispose.test.ts`) + `test:e2e:emdash-kit` green.
4. **`emdash-routes-hook-disposal`** (`.claude/skills/dev-build-emdash/test/route-buckets.test.ts`, `served-rest-routes.test.ts`): bounded/per-test cleanup. *Proof*: slow-cleanup witness or `CPUQuota=15%` fails in hook before, passes after.
5. **`ingest-spider-load-budget`** (`.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`, `package.json`): O(N) `diff()` + `--timeout=30000`. *Proof*: `CPUQuota=15%` fails at 5 s on base, passes at head.
6. **`site-design-chain-bounds`** (`.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`): `chainTest` on tests 1–3. *Proof*: `CPUQuota=15%` fails at 5 s on base, passes at head; `test:satellite-network` green.
7. **`design-prep-load-budget`** (`.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, `package.json`): `--timeout=30000` covering `design-phase close` and `design-prep home rebind`. *Proof*: `CPUQuota=15%` fails at 5 s on base, passes at head.

## 6. External / Pre-Existing Dependencies

- `systemd-run --user --scope -p CPUQuota=...` (precedent: `issues/closed/verify-load-flakes/verify-load-flakes/brief.md` DC5).
- `node_modules/astro` (`astro@7.3.3`): external package owning the unconfigurable `3e4` ms `--background` timeout (`dist/cli/server.js`).
- Pre-existing guards: `fixture-dispose.test.ts`, `local-dev.test.ts` (`kit copy is byte-identical`), `chain-timeout.test.ts`, `validate-phase-sequence.test.ts` tests 15–17.
- Linux `/var/tmp` (`btrfs`) / `/tmp` (`tmpfs`) coarse-clock mtime (`akrogon` sets `TMPDIR=/var/tmp/akr-1000/...`).
