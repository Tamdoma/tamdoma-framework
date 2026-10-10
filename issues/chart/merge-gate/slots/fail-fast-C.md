# Fail fast: fork notes, slot C, 2026-10-10

Question: should the merge run of framework:verify stop at the first red stage, and where; how does a seat still get every failure. Repo at ee556c1c2. Blind: no other slot files read.

## 1. Pick, with reason and cost

P1. Stop between fast and core. Drop `--no-exit-on-error` from the top-level `framework:verify` only (package.json:165); fast (:166) and core (:162) keep theirs. Probe 2026-10-10 (Bun 1.4.3-canary.1+620b50f6a, scratch package): `bun run --sequential a b` with a failing `a` exits 1 after `a` and never runs `b`. So the change is one flag, no runner code. Every failure inside the red stage is still listed, and the exit stays non-zero through the root-state guard (run-with-root-state-guard.ts, child exit code propagated).

Reason from records (142 merge logs under issues/closed, 46 red, 96 green; counted 2026-10-10): 28 of 46 red runs failed first in fast, and core ran anyway in all 28. Of the 16 runs red in both stages, 14 were one cause showing twice: `skills:typecheck` TS2307 `Cannot find module 'markdown-it'` in fast and `Cannot find package 'markdown-it'` in render-satellite in core (component-build-split/merge/verify.log:3735, :6497), a worktree with no install, dated 10-03 to 10-05, before `setup: bun install --frozen-lockfile` entered issues/config.yaml:4 (b2a54c474, 2026-10-08). Only 2 of 28 fast-red runs carried an independent core failure (#17 csp-effective-policy-check merge-2cfd7643/verify.log:5101 lint then :8208 test:mpa-navigation; #31 gate-run-receipts d1bef288/verify.log:4119 lint plus 2 core members). Both were lint-first, and cheap-checks Taken moves lint before merge. So a stage stop loses a core result in about 2 of 46 red runs, and both of those classes are leaving the merge turn anyway.

Cost saved per fast-red run: core wall. Recorded lanes (hot-suite-concurrency report.md:25, 2026-10-08, load 2.54 to 7.81): fast 171 s, core longest lane cf-deploy 445 s, total 616 s. A fast-red run drops from about 616 s to about 171 s of merge-turn time, 72 percent. With cheap-checks landed, fast-red at merge should become rare (seats run cheap plus selftest, the same commands), so this is mostly protection against seats skipping checks and base drift. It still costs nothing.

P2. No first-failure cancellation inside core. Bun has none: probe `bun run --parallel a b c` without `--no-exit-on-error`, `a` fails at 1 s, `b` and `c` run to 6 s and the run exits 1 at 6 s. A cancelling runner would be new code in the merge path, and it discards results: of 16 core-first red runs, at least one failed in three lanes (#5 agent-content-extraction merge-df030461/verify.log:5269 rest-b, :8343, :11486 rest-a). Lanes are parallel, so after the first core failure the remaining wait is bounded by the longest lane, 445 s, minus the failure time, and the two forks already taken (cheap-checks, load-flakes) remove the causes of most core-first reds (lint, schema, flakes). Cancelling optimizes a run the system is eliminating.

P3. How a seat gets every failure. Fast red: the merge log under the leaf folder lists every fast failure (fast keeps `--no-exit-on-error`), and the seat's own `test_changed` plus `selftest` are the same commands, so the seat reproduces the whole list locally. Core was not run, and that is correct: on a head that fails typecheck, core output is noise (14 of 16 both-red runs). Core red: unchanged, every lane and every member listed in one log. No new reporting path.

P4. Lock. verify-gate reporting-main-run 1a foreclosed "stop at first failure" because #115 hid 9 failures behind each other inside one sequential list. P1 does not reopen that: no list is truncated, one stage is skipped when the stage before it is red. The Taken should say the lock's "one run shows every failing step" applies within a stage, and a red fast skips core.

## 2. Rejected options

- Status quo (2 of 46 red runs would be unaffected, 28 keep running 445 s of core after a known red). The operator priority is merge-turn time.
- First-failure cancellation inside core. No Bun support, new runner, loses failures from other lanes (P2), conflicts with the verify-speed round 3 "every failure listed" lock with no offsetting gain once cheap-checks and load-flakes land.
- Fail-fast inside fast (drop the flag at :166). Reopens #115 exactly: lint, typecheck and selftest failures would hide each other.
- Run core only when fast is green but in a second merge command (`merge_checks: fast, core`). Same effect as P1 with two config entries to keep in step, and the base-rerun rule (merge-issue/SKILL.md:65) would rerun one of them by name, which is a point in its favour, but P1 reaches the same result with the existing single entry. Keep as a fallback if akrogon needs stage names.
- Report red early and let verify finish in the background while the next leaf merges. Two verifies on one host doubles load, the exact condition load-flakes is removing.

## 3. Evidence

- Practitioner, 2026-10-10, closed merge logs (142 runs): 46 red (28 fast-first: 12 fast-only, 16 both; 16 core-first; 2 killed with no stage). 96 green. Spot-checked: local-area-facts/merge-B-verify.log:6036 `lint | Exited with code 1`; component-build-split/merge/verify.log:3735 `skills:typecheck | Exited with code 2`; csp-effective-policy-check merge-2cfd7643/verify.log:5101 and :8208; agent-content-extraction merge-df030461/verify.log:5269, :8343, :11486. Dates are log.jsonl merge events per leaf, low confidence per run. Time to first fast failure from summed `Done in` lines: 1 s (hooks:selftest timeouts, apply-change-routes) to 174 s (lint after selftest), lower bounds. Core time to first failure is not recoverable: parallel lines carry no timestamps, and a red stage prints no `Done in` line, so no red run has a recorded total.
- Practitioner, repo: package.json:162 core (`--parallel --no-exit-on-error`), :165 verify (`--sequential --no-exit-on-error fast core` under the guard), :166 fast; issues/config.yaml:4 setup, :14-16 merge_checks and merge_covers; run-with-root-state-guard.ts child exit propagation.
- Practitioner, probe 2026-10-10, Bun 1.4.3-canary.1+620b50f6a, host load 5.6 on 32 cores: `--sequential` without `--no-exit-on-error` stops after the first failing script; `--parallel` without it lets siblings finish and exits 1 at the end. `bun run --help` lists only `--parallel`, `--sequential`, `--no-exit-on-error`; no cancel flag.
- Practitioner, lane times: hot-suite-concurrency report.md:24-27 record run 2026-10-08T18:22:55Z, wall 616 s, fast 170.98, variant 136.02, audit 145.51, rest-b 254.10, rest-a 264.40, render 376.79, cf-deploy 444.69; verify-lanes per-script-times.md hooks:selftest 148.79 s.
- Practitioner, akrogon merge-issue/SKILL.md:41 (refresh AKROGON_BASE, run uncovered checks then merge_checks), :63 (red runs reuse the same set), :65 (base-red reruns the same command once in a detached worktree at AKROGON_BASE), :82 (repair move to check.fix).
- Operator, intake #209: 18 red runs at a median about 12 min against 37 green at about 12 min, 2026-10-08 16:14 UTC onward. Consistent with the log count: red stages run to the end.
- Practitioner, log.jsonl: 344 merged and 100 bounced merge events; bounce rows carry empty `failure` and `verdict {}`, so the log cannot attribute a bounce to a stage. Only the closed logs can.

## 4. Pitfalls, and what removes each

- A red stage prints no duration, so the saving cannot be measured after the change. Remove: the guard or the verify script prints wall time per stage on exit, red or green, under round 4 2a (per-run time recorded, no ceiling).
- Six of 46 red logs end in exit 143 or SIGTERM with no stage line (#11, #28, #30, #38, #39, #45). A stage stop does nothing for them. Remove: the bun-spawnsync-stall pin and load-flakes 2a deadlines; record which they were after those land.
- The base-rerun rule reruns the whole verify for a flake red (SKILL.md:65), a second 616 s. P1 does not touch this. Remove: let the rerun name the red stage or lane; needs the stage names visible to akrogon (the rejected two-entry form, or lane exit records).
- Seats could read "core skipped" as "core green". Remove: the top-level run prints that core did not run when fast is red (Bun's Foreman output already omits the core label, the Taken should say the log must state it).
- verify-aliases.test.ts asserts the exact script bodies (:246 fast; closure :253-281). Remove: update the assertion for :165 in the same leaf.

## 5. Questions the fork does not ask

- Should the merge log record lane exit codes in a machine-readable line so the base rerun and the seat's repair run only the red lanes?
- Should the merge turn be released on a red fast before the seat reads the log, i.e. is the bounce latency the `akrogon phase check.fix` call or the verify itself?
- 16 of 46 red runs were a missing worktree install, fixed by config.yaml:4 on 2026-10-08. Is there a check that the worktree's node_modules matches the lockfile before verify starts, so the class cannot return (load-flakes 4a covers the Bun binary, not the dependency tree)?
- Why do 6 of 46 red runs end in 143 or SIGTERM with no stage line, and who sends the signal?
