# Gate speed

## Question
Q1 How do we cut the time one red costs: run hooks:selftest with --parallel (after check-scratch removes fixed temp names), wire test_changed to the existing changed-test selector, both, or measure first?
Q2 Should playback-probe.test.ts, the only real-browser test in hooks:selftest, move to framework:verify:core?

Q3 Core long poles (rest-a 327 s, test:cf-workers-deploy 313 s): chart now or after these fixes land?

### Carries
- slots/plan-merged.md F4, C4. plan-B.md D3 and O1, plan-C.md C4 and Q4, plan-A.md C4.
- issues/config.yaml checks and merge_checks. .claude/workflow/scripts/run-test-changed.ts. package.json:8, :163-168.
- Locks: forks/sandbox.md Taken, forks/flake.md Taken.

## Findings
Notes: slots/gate-speed-A.md, -B.md, -C.md, merged slots/gate-speed-merged.md, rebuttals slots/gate-rebuttal-B.md, -C.md.
- Measured (B,C): hooks:selftest 172-235 s, about all of fast. Core 296-327 s, set by two lanes: rest-a 327 s and test:cf-workers-deploy 313 s (B rebuttal F1). Leaf checks parity/contracts/test/test_changed about 1.2 s each, so A's duplicate-check pick is worth about 3 s, withdrawn.
- Q1: --parallel=N on hooks:selftest after check-scratch, N from one --timings run, kept only if full verify gets faster without shared-state failures (B,C). Selector wiring adds time, rejected for speed (B,C).
- Q2: move playback-probe.test.ts to core (A,B,C). Moving does not stop page-measure.mjs:346-355 process.exit(3) (B rebuttal F3), the launcher boundary must fail the one test with its reason for that (C). Attempt 7d0af76f lost two 101 s runs to that exit (C).
- Raised: core long poles, per-check wall and counts in attempt records, CHROME_PATH as a declared input (akrogon line). (C)

## Taken
Operator 2026-10-11: `1a | 2a | 3b`
- Q1 1a: hooks:selftest runs with --parallel=N after check-scratch merges, N below core count from one --timings run. Kept only if full framework:verify gets faster with no shared-state failures, measured in the leaf. Foreclosed: selector wiring for speed, leaving it sequential.
- Q2 2a: playback-probe.test.ts moves to framework:verify:core with its own script and a typecheck home. A browser that does not launch fails that one test with its reason instead of page-measure.mjs process.exit(3), and the other tests keep running. Foreclosed: move only, keep in fast.
- Q3 3b: chart core speed now. Opened as fork core-speed.
