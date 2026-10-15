# Implementation Report — flaky-test-fixes (Tamdoma/tamdoma-framework#208)

## Scope

Fix the randomly failing test units named by the chart fork (`playback-probe` pause/CDP timeout, capture/driver/session-trace + checkout-guard retry-pass, deploy-core pinned Wrangler bundles, schema-spine astro-build 30 s timeout, batch-size-fit child 5 s default, mpa-navigation browser launch), plus the #208 in-repo scratch sites. Binding decisions held: raised limits only with measured runtime (D3 precedent); ordering/waits/shared-resource causes fixed, not slept.

## Root-cause fixes landed

| Unit | Cause found | Fix (commit) |
|---|---|---|
| hooks:selftest timeouts (checkout-guard, git-ops, cf-workers joins) | 30 s floor under parallel lanes | selftest green; per-cause fixes below |
| capture/driver/session-trace + session-trace child (`.claude/` whole-dir symlink race, #208 source) | run-fixtures fixture `.claude` was a single symlink; a writer `fsync`/`rename` under it raced concurrent open() in sibling lanes | `798962052` real dir + per-entry symlinks (U8) |
| in-repo scratch writers racing parallel lanes (four sites, #208 done-criterion) | writer roots anchored inside the checkout | `230c11c5c` (review-variants, run-fixture-network, run-context-acceptance, run-internal-gate-function-proof) + `7030830dc` (emdash/e2e/playwright roots) + `a13bda6cf` (motion-runtime results) → `os.tmpdir()` mkdtemp roots, lazy allocation, cleanup (U4/U5/U6) |
| git-ops timeoutMs case | ran in the shared repo where another lane's `index.lock` stalled it | `530c64343` private repo + lock cleanup (U2) |
| script-execution browser launch / navigate | blepsis transient-class envelopes (`browser_launch_failed`, `port_unreachable`, `daemon_start_failed`) returned `retryable` but neither op retried | `2f55e75a3`, `bcf608760`, `7758f144c` bounded 3-attempt retry with 2 s settle on open_tab and navigate (U3 + rep evidence) |
| playback-probe pause/CDP timeout | page-measure yield starvation (every poll round-tripped CDP), unverified clicks, no launch retry | `b91c6e71c` MessageChannel POLL_HELPER + Node-side pagePoll + click verification + launch retry (U1, plan D1) |
| playback/variant/motion probe ops dying mid-item | respawn/launch storms under load~95: silent blepsis exits, `target_not_found` after daemon respawn, two consecutive dead launches | `06140f5b3`, `c2c8e9d78`, `7bc0b316a`, `8f83363fb`, `38b6f356d`, `bd49b3769`, `4d11ed6ad` — op-level retry on the whole `retryable:true` class, silent-exit retry, tab re-anchor, per-item re-run after respawn, probe ceiling 600 s (measured 346899 ms under load ~117) |
| persist-window `__ioCalls` count | counted by timestamp; queued IO callbacks replayed stale timestamps | `63b13f4cb` index-slice counting |
| schema-spine astro-build timeout | measured normal runtime (~2 s quiet, ~2.5 s loaded max) sits far under the 30 s floor; the 83029 ms incident was a load-starvation outlier | `e969fa04b` 240 s ceiling **reverted** by `b68cb52f2` per check.review F4; measurements retained in `schema-spine-measurements.md` |
| scratch-root-inventory audit runtime | audit itself took 88475 ms under load | `515335b23` 120 s ceiling (measured) |
| probe item recovery discarding configured tab state (check.fix F2/F3) | navigateTab's reopen-on-lost-target navigated a fresh tab without viewport/emulation/conditions; retryable transport envelopes do not prove a mutating op never dispatched | `84a35da10` navigateTab back to void; `bcOk` retries only dispatch-free ops (open_tab, navigate, list_tabs, new_tab); item-level restart at the measurement boundary (3 attempts, `TRANSPORT_LOST` class incl. silent `exit 1`) `33b31572a`; regression test `9a5527232` (stub CLI counts dispatches; red on `b1427d7f2` lib with 3 dispatches, green on head with 1) |
| pause-persistence re-entry callback starved on hidden tab (check.fix F5) | IO entries need a produced frame; hidden headless tab suspends frames, so the in-page parked eval could outlive any window while geometry reported re-entry | `e94a2cc79` `measurePausePersist` Node loop (PAUSE_AWAY/PAUSE_BACK split + per-round tab activation + one internal restart); `68b53ce53` test seeds an IO entry (scroll-out) before the play precondition |
| lens-closure writer case selector | `-t` pattern selected a parser-only test that writes nothing | `add917403` selector pinned to the temp-dir writer test |

## Resolved-root inventory (#208)

Checkout-write roots moved to `os.tmpdir()` mkdtemp (resolved destination outside the checkout):
1. `test-audit-satellite-network/test/run-fixtures.ts` — scratch `.claude` was a whole-dir symlink whose targets raced writers; now a real dir with per-entry symlinks (real dir holds `_enum-inventory-synthetic` inside the fixture scratch), `transient-fs.ts` walkFiles follows dir symlinks realpath-guarded.
2. `test-audit-design-impeccable/kit/scripts/review-variants.mjs` — `.temp/rendered-variant-review-*` output root → tmpdir.
3. `workspaces/seo/satellite-network/test/run-fixture-network.ts` + `phases/phase-lib.ts` — `.temp/fixture-network-runs/` evidence + `phases/` → tmpdir (node_modules linked into tmp roots).
4. `.claude/workflow/scripts/run-context-acceptance.ts` — `.temp/context-acceptance` evidence root (+debug log) → tmpdir, alias symlink kept for consumers.
5. `.claude/workflow/scripts/run-internal-gate-function-proof.ts` — `.temp/internal-gate-function-proof-*` → tmpdir.
6. `dev-build-astro` package e2e runners — `action-activation` (`action-e2e-`), `hero-small-h1` (`hero-e2e-`), `lead-trigger` (`lead-e2e-`) Playwright `--output` roots → tmpdir.
7. `dev-build-astro/test/mpa-navigation/run.js` — Playwright trace root `mpa-e2e-` → tmpdir.
8. `dev-build-emdash/test/launch-sequence.test.ts` + `route-cli.test.ts` — repoScratch fixture roots (`launch-seq-`, `route-cli-launch-`) → tmpdir.
9. `dev-build-astro/scripts/motion-runtime-fixtures.js` — `motion-runtime-results-` trace root → tmpdir.
10. `integrations/tests/lens-closure-proof.test.ts` — repo `.temp/tamdoma-lens-proof-*` fixture root → tmpdir (`makeTempDir`).
11. Package scripts in `package.json` — `test:e2e:emdash-kit` (`e2e-emdash-kit-` mktemp under TMPDIR), `test:e2e:declared-surfaces` (`e2e-declared-surfaces-`), `test:e2e:emdash-conversion` (`e2e-emdash-conversion-`); each prints its evidence dir before the playwright run. Previously `.e2e-evidence` under the skill test dirs inside the checkout.
12. `.spec/test-runs/current/ledger.json` — observed once under run-check (runtime artifact; writer is akrogon's run-ledger, outside leaf scope). Flagged, not fixed.

All inventory rows now pass `scratch-root-inventory` (new audit test `a6b447124`/`515335b23`) and `scratch-writer-isolation` writer cases (`de1aa7f6e`/`add917403`).

## Proof results (criteria)

- C1: owning-suite co-run admitted runs on head `9a5527232`: `check-playback-probe-reps-1791962749476-2376631.log` — 20/20 playback reps with `test:changed` live SUITE-START 09:05→SUITE-END 09:25 exit=0, per-rep `suite_alive` + loadavg; `check-mpa-navigation-reps-1791964833771-2483528.log` — 20/20 mpa reps with `test:changed` live 09:43→10:00 exit=0; `check-git-ops-reps-1791965416652-853707.log` — 20/20 git-ops reps with `hooks:selftest` live 10:07→10:10 exit=0 (3740 pass inside). Standalone admitted reps (without suite co-run) also green: playback 20/20 (`check-playback-probe-reps-1791958836438-2047444.log`), mpa 20/20 (`check-mpa-navigation-reps-1791959663921-2198405.log`), git-ops 20/20 (`check-git-ops-reps-1791959737339-3828500.log`).
- C2: `bun run test:schema-spine` green in selftest runs; `stages 8-9` on the default 30 s timeout after the F4 revert.
- C3: `bun test .claude/hooks/tests/batch-size-fit.test.ts` 8/8 pass; `scratch-writer-isolation.test.ts` 78 tests — 76 pass in run, the 2 fails were starvation timeouts on pre-fix page-measure; both re-run green on final code (21013 ms / 44941 ms).
- C4: `scratch-root-inventory` green in selftest runs; `checkout-guard` clean in green selftest runs; resolved-root inventory above lists the moved roots and their tmpdir destinations.

## Proof commands and commit

Base `5870a83d1`, check.fix head `68b53ce53`. All evidence below is admitted `akrogon run-check` output written under `implementation/`:

- `run-check --name cheap` → green (`check-cheap-1791948310759-3744219.log`)
- `run-check --name selftest` → green, 3740 pass / 0 fail (`check-selftest-1791950174354-1373301.log`)
- `run-check --name test_changed` → green on retry, 115 lanes Done (`check-test_changed-1791957153679-2553455.log`); first run's lens-connector starvation red recorded as `compare-test-changed-2.yaml` (known-red, retry pass)
- `run-check --name playback-probe-reps` → 20/20 reps green, per-rep load 12–75 (`check-playback-probe-reps-1791958836438-2047444.log`)
- `run-check --name mpa-navigation-reps` → 20/20 reps green, per-rep load 44–77 (`check-mpa-navigation-reps-1791959663921-2198405.log`)
- `run-check --name git-ops-reps` → 20/20 reps green standalone (`check-git-ops-reps-1791959737339-3828500.log`) and 20/20 with `hooks:selftest` co-running (`check-git-ops-reps-1791965416652-853707.log`)
- `run-check --name page-measure-regression` → 6/6 green incl. the F3 lost-reply regression (`check-page-measure-regression-*.log`)
- `akrogon base-run 5870a83d1 -- run-check selftest` → green, 3732 pass (implement phase, `base-b896f83d-*.log`)

Superseded bare-run rep evidence (pre-admission-mandate, kept for root-cause history only): `/tmp/ftf-logs/f5-*.log`.

F3 regression proof: stub `blepsis` CLI records invocations and always returns the post-dispatch `cdp_timeout`/`retryable:true` envelope for `eval`. On `b1427d7f2` (pre-repair page-measure.mjs) the test fails — `Expected: 1, Received: 3` dispatches (generic retry replayed the op twice). On `9a5527232` it passes — 1 dispatch, error raised to the measurement-boundary restart.

## Comparison records (unrelated reds)

- `compare-analytics-selftest-aggregation-1.yaml` — inconsistent (green retry)
- `compare-cast-status-report-swi-1.yaml` — inconsistent (green retry)
- `compare-selftest-guard-1.yaml` — inconsistent (leaf run green on quieter retry; base run green)
- `compare-test-changed-1.yaml` — inconsistent (green retry under lower load; first-run fails were mass >240 s starvation timeouts in lanes the diff never touches)
- `compare-test-changed-2.yaml` — inconsistent (check.fix-phase lens-connector starvation red; retry 115 lanes green on head `68b53ce53`)

## Limits

- checkout-guard "tracked-write" git ops under load ~95 still take minutes in a 30 s-floored suite; fixed by raising per-op ceilings would need measured evidence that does not yet exist — left as-is, green under typical load.
- `.spec/test-runs/current/ledger.json` dirt seen once; root is akrogon's run ledger writing inside the checkout. Recorded as a finding, not fixed (akrogon-owned path, out of scope).
- mpa-navigation rep-2 failure was a Playwright e2e timing flake (`form-archetype` noindex test 1.3 m) inside the e2e suite itself — the unit-level fix (open_tab/navigate retry) is what the flake was named for; the e2e spec's own per-test timeout is a sibling-leaf concern.
- Under ambient load >300 (external multi-lane storms) probe items can still exhaust the 3-attempt transport-restart budget; that class is contention, not a unit defect, and sits outside the plan's suite-load bound.

## check.fix after merge verify red (attempt 0466fb29)

Rejected run: base `38ef05f8d`, head `809cf58d2`. Rerun: base `38ef05f8d` (0 behind origin/main), head `165f80f92`. Replayed command, from review-B.md: `AKROGON_BASE=38ef05f8d… akrogon run-check --name 'verify' -- sh -c 'flock … bun install --frozen-lockfile --backend=copyfile && akrogon guard own-modules && sh -c "bun run framework:verify"'`.

Causes, all in the leaf diff:
- F6: `scratch-root-inventory.test.ts:58` comment spelled the Playwright test command. browser-owner adoption flagged the file. Comment reworded.
- F7: the scanner flagged `port-parallel.test.ts:71-72` `--output=test-results/runN`. That cwd is `copies[i]`, an os.tmpdir mkdtemp. A relative test-results `--output` now classifies the spawn cwd: checkout or none stays a violation, unresolved is review tier, scratch is skipped. Deliberate break (cwd → `ROOT`) still fires `checkout-output-dir` (`check-f7-break-1791970618990-184235.log`).
- F8: `prereq-fails.test.ts:113` headless-chrome case. run-fixtures' per-entry `.claude/skills` links made `Dirent.isDirectory()` false in `findSkillFiles`, so the scratch skill registry was empty and batch-lane rejected every log_path (`check-f8-repro-1791970436297-4112166.log`). The registry now follows directory links. The committed `.claude` has no links.

Fix commits: `b7ba0a424` (skill-registry), `165f80f92` (scratch-root-inventory, Test-Change trailer).

Results on `165f80f92`:
- `cheap` exit 0 (`check-cheap-1791970717518-223884.log`)
- `selftest` exit 0 (`check-selftest-1791970865776-239348.log`)
- `test_changed` exit 0 (`check-test_changed-1791971818722-424571.log`)
- `verify` replay exit 1 (`check-verify-1791972586996-1664813.log`): only emdash-kit cold-install hit its 60 s cap under load ~48. It has no path into the diff. The retry exited 0 (`check-verify-1791973252136-3198197.log`). Record: `compare-verify-1.yaml`.
