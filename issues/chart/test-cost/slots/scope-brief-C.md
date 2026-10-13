# Brief for slot C: framework test cost (blind, write before reading other slots)
Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-cost/slots/scope-C.md, under 60 lines, file:line or source per claim. Read-only: no test runs (a concurrency sweep is running in ~/.cache/akrogon-sweep, do not touch it).

## Operator, verbatim, 2026-10-13
"what about making the actual tests shorter and not running all of them all the time? that just doesn't make sense for the framework."
Earlier: "we need to make sure there's no clogging and everything's going fast, and the tests don't take up so much time." Challenge the operator where needed, keep the intent.

## Context
- test-cost CHART.md and forks subset-speed, always-floor (this folder). akrogon chart /home/ivan/Work/infra/akrogon/issues/chart/framework-test-scope (destination: leaves run only affected tests, full suite once on main before release; open forks leaf-gate, test-selection, release-gate) overlaps; say whether to fold it in here.
- Lock: framework issues/chart/leaf-speed/forks/test-changed-breadth.md Taken (file-level maps, reference check, "cannot silently hide a test", merge keeps one full framework:verify).
- Today: 100 of 139 scripts selected for a one-line skill edit, 97 always, sequential, 12-14 min (issues/timings.jsonl). verify:core all scripts 4-4.7 min.

## Your job
1. Why are 97 scripts "always"? Group them by cause (unresolvable reads, repo-wide scanners, browser e2e, typecheck...) with counts and file:line.
2. Which scripts cost the most time? Use kept check logs or timings (bun run prints per-script timing?) and name the top 10 with seconds if you can find them.
3. Options to (a) run fewer scripts per leaf and (b) make the slow ones shorter. For each: gain, what it could hide or break later, and whether it reopens the breadth lock.
4. Your pick and the order of work.
