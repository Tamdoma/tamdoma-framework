# Merged map: full-suite-load-flakes

A, 2026-11-19, from map-A.md, map-B.md, map-C.md. Tags name the slots that wrote the line.

## Mechanisms

- M1 step-commit cascade (5 tests, hooks:selftest). `forced git failure` restore `renameSync(.git.bak, .git)` throws `ENOTEMPTY` because a detached git child (auto maintenance / gc / cruft repack, started by the fixture's commits over ~5,400 copied files) recreates `.git` while it is renamed away; the next four tests then run without a repo. Not load-bound; load only widens the window. Evidence: underscore-deliverable-names evidence log :11086-11149 (A,B,C); B reproduced with GIT_TRACE2; C counted 28 loose objects in one fan-out dir (gc.auto heuristic). Fix site: the fixture. (A,B,C)
- M2 bun's 5000 ms default deadline on subprocess-chaining tests with no `--timeout` in the script: ingest-spider-findings c1 (6 sequential CLI spawns, 2.6 s idle, 5,652/5,629 ms red), site-design-chain tests 1-3 (bare `test`, test 4 already uses `chainTest` 12 s), design-prep `design-phase close` (17 spawns, 2.8 s idle; also red on main 7556d9d9b) and sibling `design-prep home rebind` (A,B,C). Scripts test:technical-page-inventory, test:satellite-network, test:homepage-design carry no `--timeout` (A,B,C).
- M3 route-buckets `afterEach` removes a copied fixture with `node_modules` under the 5 s hook default (`a beforeEach/afterEach hook timed out`); same pattern in served-rest-routes `afterAll` (B,C). kit-fixture-dispose solved the same class in emdash-kit by disposal in each test's `finally` (B,C).
- M4 `startLocalEmDash` runs `bunx astro dev --background --force`; Astro 7.3.3 `background()` (node_modules/astro/dist/cli/server.js:148) waits at most `3e4` ms for the child's lock file, then SIGTERMs and exits 1 (`Dev server failed to start within 30s.`) (B,C; A confirmed the code). Not a port clash (B). Earlier chart server-wait (A's autopilot pick 2026-10-27) recorded that 30 s path as a stated limit. Astro's own readiness signal is the child started with `ASTRO_DEV_BACKGROUND=1` writing `.astro/dev.lock` with its pid (server.js:27,140,155) (A).
- M5 foundation-split `each split check`: not a timeout; coarse-clock file mtime earlier than `Date.now()` stamp makes `validate-phase-sequence.ts` refuse a fresh handoff (B,C). Already owned by open leaf issues/open/phase-stamp-race/phase-stamp-fixtures (#740, fixture-side, validator unchanged) (A). Off route here.

## Standing rules from earlier operator answers

- merge-gate fork load-flakes, Taken 2026-10-10 operator: per-suite `bun test --timeout` floors sized from measured valid runs; foreclosed retries, capacity limits, a global timeout raise, a file-level deadline text check; proof is failure reproduced then passing, or failing path removed plus equivalence test (B; A read issues/chart/merge-gate/forks/load-flakes.md Taken). This removes A's map O2 (all 65 scripts). (B,C)
- bunfig `[test] timeout` not honored (A measured on 1.4.4; merge-gate C probe on 1.4.2).

## Options

- K1 M1: (a) temp repo disables auto maintenance (`gc.auto=0`, `maintenance.auto=false`) and the forced-failure case no longer moves the shared `.git` (own throwaway dir) (A,C); (b) disable maintenance only (B); (c) also shrink the initial commit (C); retry the rename (rejected by all).
- K2 M2: (a) per-suite `--timeout` floor sized from a throttled measured run on the three scripts (A,B,C); C adds: site-design-chain tests 1-3 use the existing `chainTest` (kills dangling children, sized like test 4) and an O(N) `diff()` in the ingest test. (b) in-process CLI calls (rejected: drops the CLI boundary) (A,B,C).
- K3 M3: (a) disposal moves into each test's `finally` in route-buckets and served-rest-routes (kit-fixture-dispose shape) (B,C); (b) a `--timeout` on test:emdash-routes, only if it bounds hooks (B Q2, unproven).
- K4 M4: (a) launcher spawns the Astro dev child itself and waits for the same readiness signal Astro uses (lock with the child's pid) or child exit, with no 30 s cap; `astro dev stop/status/logs` keep working because the lock exists (A); (b) launcher runs `astro dev` without `--background` and polls listen, owning stop and log (C 1a); (c) drop `--force` so starts are warm (B O2; fb4406ee0 made `--force` replace an existing server, needs checking); (d) retry once (C 1b, rejected by 3a).

## Pitfalls

- P1 Raising a deadline over a non-timeout bug hides it (M1, M5): each fix names its mechanism (B R1).
- P2 Green isolated reruns prove nothing about load; throttled proof `systemd-run --user --scope -p CPUQuota=15%` (precedent verify-load-flakes DC5; A ran it on this host 2026-11-19, exit 0) (B,C).
- P3 Child `bun test` under agent env hides `(pass)` lines; read junit (LESSONS:273) (B).
- P4 Kit launcher has a byte-identical site copy and source guards (`local-dev.test.ts` copy check, `fixture-dispose.test.ts` scan) (C).
- P5 Bare `test()` timeouts leave dangling children (`killed 1 dangling process`) (C).
- P6 K4(a) depends on Astro internals (`ASTRO_DEV_BACKGROUND`, lock shape); a version bump can change them (A).
- P7 Several leaves edit package.json lines: rebase only, no blocked-by (C).

## Split

All leaves independent. A: step-commit fixture (M1), suite floors (M2), emdash-routes teardown (M3), emdash dev readiness (M4). B: five leaves incl. M5 and one floors leaf for three scripts. C: seven leaves incl. M5 and one leaf per timeout suite.

## Differ

- One floors leaf for three scripts (A,B) vs one per suite (C).
- M4 readiness via Astro's lock (A) vs own listen poll (C) vs warm start (B).
- M5 fix site: fixture (B) vs validator (C); moot here, owned by phase-stamp-fixtures, which chose the fixture.
- C's O(N) diff and minimal initial commit vs not needed (A).
