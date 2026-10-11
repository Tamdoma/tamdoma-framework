# Gate speed notes, slot C, 2026-10-11

Blind. Read: INTAKE, gate-speed.md Question and Carries, sandbox and flake Taken, cited plan sections, package.json, issues/config.yaml, run-test-changed.ts, logs under /tmp/akrogon-1000/recording-consumers-ae8dc99fbced (read-only). Nothing run.

## Measured (T1, logs of attempts 36ba8b51 to 8eed6f81, 2026-10-10/11)

| what | time | source |
| --- | --- | --- |
| framework:verify:fast wall | 180.4, 188.6, 197.1, 228.6, 249.7 s | `verify-stage` lines, 5 runs |
| of which framework:verify:cheap (12 members) | about 8.5 s total; largest hooks:typecheck 2.2 s, skills:typecheck 2.0 s | solo-7a18301d-verify.log `Done in` lines |
| of which hooks:selftest | 172.2, 179.1, 180.8, 187.3, 196.4, 197.4, 220.8, 235.1 s; 3527 tests, 235 files | `Ran ... across 235 files` lines, 8 runs |
| framework:verify:core wall | 295.7, 303.6, 307.0, 327.0 s | `verify-stage` lines, 4 runs |
| core long pole test:cf-workers-deploy | 295.7, 303.6, 307.0, 313.4 s; 355 tests in 3 files, longest test 40.3 s | member `Ran` lines |
| other core members | render-satellite 88-157 s, variant-review 81 s, audit-satellite-network 68 s, rest-b version-migration 24 s, variant-parity 52 s | member lines, merge-base-verify.log |
| leaf checks | parity 1.2 s, contracts under 1 s, test 1.2 s, test_changed 1.2 s, typecheck about 2 s, selftest 180.8-197.4 s | repair-*.log, selftest*.log |
| selftest per-file hot spots | subagent-stop-completion 32.6 s, phase-advance-replays 22.2 s, playback-probe 15.6 s; 19 tests over 1 s; no other file over 8 s | per-test ms summed per file, repair-selftest.log |
| browser abort | attempt 7d0af76f: fast exit 3 at 101.5 s (top) and 101.6 s (base), `BROWSER_UNAVAILABLE` from playback-probe.test.ts, 99 of 235 files never ran | solo-7d0af76f-*.log |

So a merge verify is fast plus core, 8 to 9.5 min, and the fast stage is hooks:selftest. A leaf check round is hooks:selftest plus about 6 s. Core is test:cf-workers-deploy; nothing else in core is within 150 s of it.

## Q1 Cutting the cost of one red

Pick: `--parallel` on hooks:selftest, after check-scratch merges, and nothing else in this fork. Number it moves: hooks:selftest wall, 172-235 s today, toward the per-file floor of 33 s (subagent-stop-completion), so every leaf selftest check and every fast stage drops by roughly two to three minutes. It does not move core (296-327 s), so merge verify falls from 8-9.5 min to about 6. Cost: one flag in package.json:8 (`bun test --timeout=30000 --parallel ./.claude/hooks/tests`, `--parallel` implies `--isolate`), one `--timings` run to seed slow-first ordering, and the check-scratch wait (its D3 moves every fixed `.temp` name to mkdtemp; parallel workers collide on fixed names today).

Rejected:
- Wire test_changed to the selector for speed. test and test_changed are both `hooks:parity && contracts:verify` (issues/config.yaml:12-13), 1.2 s each. Replacing test_changed with `bun run test:changed` (package.json:11, run-test-changed.ts selects framework:verify leaf scripts by folder ownership) adds time to a leaf check, it does not remove any. B's reason for it is coverage (plan-B D3, O1), which is a different fork. Do not sell it as speed.
- Both now. The selector wiring is not a speed change, see above.
- Measure first (plan-A C4). The measurements exist, above; the only number still missing is the parallel wall, which only a run gives. One `--timings` run in a worktree is the measurement and also the seed file.
- Shrinking the two slow files (subagent-stop-completion, phase-advance-replays, 55 s together). Under `--parallel` they stop being the sum and become the floor; under sequential they are 30% of the wall. Worth it only if the floor matters after `--parallel` lands.
- Touching core now. cf-workers-deploy is 3 files, so `--parallel` there has a floor of its largest file, unmeasured; the 40 s single test and 355 tests at 313 s point at the tests themselves. Separate fork, with its own measurement.

Evidence: table above; package.json:8, :163-168; bun 1.4.2 `bun test --help` lists `--parallel=<val>` (implies `--isolate`), `--parallel-delay`, `--timings`, `--update-timings`; check-scratch state.yaml phase merge; check-scratch plan D1 wraps hooks:selftest in the guard with `--check-scratch`, so the flag goes inside that wrapper.

Pitfalls:
- Fixed temp names and shared ports collide across workers. Removal: land after check-scratch (D3 mkdtemp, D4 scratch repos); serveStatic already binds port 0 (static-http.mjs:79).
- LESSONS 2026-10-08: a nested `bun test --isolate` can stall on an unreaped zombie from a subprocess-spawning test. Workers multiply that exposure. Removal: keep `--timeout=30000`, and the attempt record's wall time is the sensor; a stalled worker shows as a wall that grows instead of shrinking.
- 32 workers each spawning hook processes is a load spike that other seats' browser tests feel (flake fork). Removal: `--parallel=N` with N below core count, chosen from the `--timings` run, not the default.
- Per-file ordering assumptions. `--isolate` is already on, so file order cannot leak state (LESSONS 2026-09-26 covered the non-isolate case).
- Sensor: the `Ran 3527 tests across 235 files [X s]` line in every selftest log and the fast `verify-stage` wall. Target: under 60 s.

## Q2 Move playback-probe.test.ts to core

Pick: yes. Move the test file next to its lib (`.claude/skills/test-audit-design-impeccable/test/`), give it a `test:playback-probe` script, add it to the core `--parallel` list (package.json:164). Numbers it moves: fast lane minus 15.6 s (small); leaf checks lose their only browser dependency; the browser-abort class leaves the fast lane entirely: attempt 7d0af76f spent two 101 s runs on `BROWSER_UNAVAILABLE` and 99 files of selftest never ran. Core does not grow: 15.6 s beside a 300 s long pole, and test:variant-review already launches the same browser through the same lib in core. Cost: one file move, the fixture reference (`fixtures/mockup-video`, 5 MB, also read by record-mockup-video.ts and mockup-video-playback.spec.mjs, so it stays where it is and the test points at it), one script line.

Rejected:
- Keep it in hooks:selftest and only fix the flake (flake Taken 1a). The flake fix removes `unknown`; it does not remove the browser as a dependency of every leaf check, nor `process.exit(3)` inside the suite (page-measure.mjs:346-349, :351-355), which ends the whole bun test process when the binary is missing or Chromium misses the 15 s launch deadline (page-measure.mjs:18, :297-300). The log prints the same bare line for both, so the record cannot tell missing from slow.
- Drop the test. Foreclosed by flake Taken (only proof of the visitor-pause property).
- Skip when the browser is missing. A silent pass; silent-pass fork.

Evidence: solo-7d0af76f-verify.log line 3412 (`BROWSER_UNAVAILABLE`, `Exited with code 3`, fast exit_code=3 at 101.6 s), base log same at 101.5 s; one `launchIsolatedBrowser` caller under `.claude/hooks/tests` (grep); core list package.json:164; variant-review 81.3 s `Done in`.

Pitfalls:
- In core the test runs beside cf-workers-deploy and render-satellite under `--parallel`, the load the flake fork is fixing for. Removal: flake Taken 1a lands first (bounded wait, reason field).
- Moving the file out of `.claude/hooks/tests` removes it from hooks:typecheck's exclusion and tsconfig.tests.json; it needs a typecheck home or the `.mjs` import style the lib uses. Removal: name the tsconfig in the leaf.
- `process.exit(3)` stays a suite-killer wherever the test lives. Removal: the test (not the lib) resolves the browser and fails that one test with the reason, so the other files in its process keep running. One function call before `launchIsolatedBrowser`.

## Questions the fork does not ask

- Why did the check env of attempt 7d0af76f have no browser when the same box ran it for 36ba8b51? issues/config.yaml `env:` passes only DISPLAY, WAYLAND_DISPLAY, XDG_RUNTIME_DIR; CHROME_PATH and CDP_BROWSER_BINARY are not declared, so the binary comes from PATH. If akrogon's check env narrows PATH, every browser test in core fails the same way. One line for akrogon.
- Should the attempt record carry each member's wall (the `Ran ... [X s]` and `Done in` lines already exist in the logs) so this table does not need a grep next time?
- Is test:cf-workers-deploy's 313 s a test-design cost (40 s single test, 355 tests in 3 files) that a separate leaf should look at, since it alone sets the core wall?
