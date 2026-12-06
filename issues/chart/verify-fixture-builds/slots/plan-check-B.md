# Plan check, slot B

Paths: `fw/` = /home/ivan/Work/infra/tamdoma/framework, `ak/` = /home/ivan/Work/infra/akrogon, `E/` = fw/.claude/skills/dev-build-emdash, `A/` = fw/.claude/skills/dev-build-astro. Checked 2026-12-05 22:14 to 22:25Z. The fixture inventory came from one Haiku search. I re-read the lines marked ✓. Nothing was started or changed.

## P1 V1 as a machine setting: agree

- Confirmed: the drop-in exists, `cpu.max` reads `1600000 100000`, `user@1000.service` delegates `cpu memory pids`, and the land verify units sit inside `akrogon-land.slice`. `ak/src/install.ts` links only the slice file, so an akrogon release does not remove the drop-in.
- **F1 The cap has not been tested yet.** `cpu.stat` on the slice at 22:14Z: `nr_throttled 0` of 3,141 periods. No full verify has started under it.
- **F2 The quota limits CPU time, not cores.** All 33 workers still start at once, spend the 1.6 s budget in about 50 ms, then all stop until the next 100 ms period. Tests with timeouts feel that. Not setting `TAMDOMA_VERIFY_JOBS` is right for the reason A gives, so the trial is the only guard.
- Add to the record: the cap covers every repo's lands, reruns and base compares, since they share the slice.

## P2 V1 trial: baseline agreed, pass line disagreed

- Baseline recomputed from `fw/issues/merge-attempts.jsonl`: n 10, median 11.53 min, 1 red, median CPU pressure 98 s. Matches.
- **F3 "At most 2 red of 10" fails by chance about half the time.** Of 57 blocks of 10 framework attempts since 11-14, 44% had 2 reds or fewer with no cap. Since 12-01 the red rate is 18 of 72 (25%), which gives about a 53% chance of 2 or fewer in 10. The baseline's 1 of 10 is a good stretch, not the norm. Change: count only reds the cap can cause (a red that goes green on rerun at the same sha, or a red whose failing names are timeouts), and compare against the 72 attempts since 12-01.
- **F4 Wall time will move for other reasons.** 14 lean-tests leaves sit at plan.synthesis, including `verify-lane-split` and `verify-collapse`, and merge-gate L1 adds its own cap. Each changes what verify runs inside the window. Change: record per attempt the slice `throttled_usec` delta and the run scope's CPU from the journal. Those do not depend on test content.
- **F5 The pass line measures harm only.** A cap that never binds passes it. Add one benefit number: `throttled_usec` above zero during lands, and CPU pressure on the leaf slices during a land against the baseline.
- **F6 The trial cannot start now.** Land attempt `9f130608` (`satellite-content-test-audit`) has been live since 20:50:39Z. At 22:15Z it was 85 minutes in, 3.16 CPU-hours used, about 0.15 CPU-seconds a second, one lane left (`bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`) with 4 headless Chromes still opening tabs. The same leaf's last attempt ran 07:41 to 19:30Z and ended red. It started before the cap, so the cap did not cause it. It holds the framework land. At about 10 attempts a day the 10 trial attempts take a day or more, not a night.

## P3 Two charts, V3 waits: agree

- The rule holds: `chart-issues/assets/questions.md` says a conflict between operator answers waits in every mode.
- **F7 One finding in `merge-run-shape.md` is wrong.** It says option (c) "adds the cache where full runs are already rare". 150 of 398 merged lands since 11-14 (38%) touch 1d's shared-wiring list (`package.json` 55, `_shared` 118). Method: `git diff --name-only built_on tested_top` per merged attempt. Under 1d about 4 in 10 merges still run the full suite, plus the nightly. Fix the finding before the operator reads it. The same number means V2 keeps most of its value whatever the answer.
- **F8 1d is not final.** `lean-tests/slots/merge-gate-final-C.md` and `-D.md` both say a merge command that switches by diff breaks akrogon's `greenRun`, `resolvedOnMain` and `decideSlow`, and both ask for a fixed light set. The fork should say the 1d side may still change.

## P4 V2 chart tonight: disagree with the scope as written

- **F9 The emdash lane does not build the same site many times.** Every emdash test builds a temp copy it has first converted with write-profile, build-seed and fill-local (`E/test/crawl-compare.test.ts:75-91` ✓). Many change the copy again before the build. The build bakes the origin with its port into the output (`A/kit/emdash/local-dev.ts:301,320` ✓ `SITE: origin`). Static builds drop `NODE_ENV`, production builds set it. No emdash test builds an untouched fixture. Only four calls look identical (`crawl-compare.test.ts:101,252,399,463`, not confirmed).
- **F10 The repeated work sits before the build.** `copyFixture` has 115 call sites, 61 of them in `write-profile.test.ts`, and every conversion runs `bun install --backend=copyfile` (`E/scripts/write-profile.ts:689` ✓). The unit worth sharing is the installed `node_modules`, or the converted project per set of convert inputs. Two helpers already share `node_modules` (`E/test/helpers/offer-hub-publish.ts:132` symlink, `E/scripts/gate-script-execution.ts:133` hardlink).
- **F11 Builds are spread over four lanes.** `hooks:selftest` has 12 build sites, `test:cf-workers-deploy` 6, `test:thin-build` 1, and six runner scripts under `A/test`. Several already build once per file. No reuse across files exists. Reuse across files must cross processes (15 lanes, `--parallel=4`), so it needs a stage before the lanes or a lock.
- **F12 The build function is product code.** `startProductionEmDash` is copied into client sites (`A/kit/README.md:528`, `write-profile.ts:412`). The reuse belongs in test helpers.
- **Change:** make the first map step a measurement from one existing log: time per phase in `test:emdash-conversion` (copy, install, convert, build, server) and the count of builds with identical inputs. Then rewrite the INTAKE scope line. If identical builds are few, V2 is "share the install and the converted base", a different leaf from "build once".
- **Correction to my own `verify-load-B.md` F6:** the build is in `startProductionEmDash` (`local-dev.ts:310` ✓). `startLocalEmDash` runs `astro dev`. `copyFixture` is at `E/test/helpers/index.ts:24` ✓ and the install at `write-profile.ts:689`, not in `dev-boot.ts`. My "29 call sites" count is not re-verified.
- Ordering after the trim leaves and the lane split: agree. With those 14 leaves at plan.synthesis, `site-build-trim-1` and `-2` at implement and the land held (F6), no V2 leaf starts tonight. Tonight's output is the chart and the leaf drafts. The V2 baseline must be taken after the trim leaves land, or it counts tests that no longer exist.

## P5 "Tests like today": agree with the rule, change the instrument

- **F13 Repeated full runs are the load the operator complained about.** One full verify is 2.7 CPU-hours. A leaf's own runs go in its leaf slice (`akrogon-l*.slice` in `~/.akrogon/runs/*.yaml`), and `akrogon.slice` has no quota, so V1 does not cap them. Three before and three after is 16 CPU-hours uncapped. Change: measure the changed lanes only, three or more runs each side, each in its own `systemd-run --user --scope` so the cgroup gives CPU-seconds per lane, and never while a land is live. Take the full-run figure from land records before and after the leaf merges, which costs nothing.
- **F14 "Same tests, same pass/fail" has no recorded source.** `fw/issues/verify-runs.jsonl` keeps the slowest tests, not the full list. Name the source in the pass line: the per-lane test output, names and outcomes, compared before and after.
- **F15 Add one negative case to the pass line.** Change a build input and show the shared copy is not reused, and that a broken build still turns its tests red. A stale reuse is the only new failure this work can add.

## P6 Watcher: agree

- Add to the message: the stuck land (F6) now, and the exact reads for the trial (duration and outcome from `merge-attempts.jsonl`, `throttled_usec` from the slice `cpu.stat`).

## What to change, most important first

1. F9 and F10: measure the emdash lane's phases before charting V2. "Build once" as written does not match the tests.
2. F6: a land stuck for 85 minutes blocks every framework land tonight, including the V1 trial.
3. F3 to F5: the V1 pass line fails by chance half the time and cannot show the cap helped.
4. F13: measure V2 per lane, not with repeated full verifies.
5. F7: correct the 38% figure in the V3 fork before the operator answers it.
