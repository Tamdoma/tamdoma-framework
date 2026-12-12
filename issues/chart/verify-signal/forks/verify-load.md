# Verify load

## Question

How do we stop tests from failing only because the test run itself is too busy?

### Carries

- Signposts 1a (fix the maker, remove code that only guards), 2a, and the operator rules: remove before adding, few fast tests, no new permanent test per cut, keep today's parallelism.
- No timeout is raised (A,B,C).
- Covers #1039, #1046, #1047. #1029 is a clock race fixed on its own; #1036 and #1040 close, load does not explain them (0.01 s and 0.22 s).
- Operator, 2026-12-10, while A measured: "what's the problem? Why is my CPU burning?" No more full-suite runs this session.

### Facts measured by A (scratch clone of 73294f72b9, 32 cores, CLAUDECODE unset, 10 s test limit, one run each)

- Today's full core run: exit 0, 95 and 96 s. Slowest: #1039's test 8.5 to 9.8 s (1.76 s alone), #1047's 6.9 to 7.1 s (1.33 s alone).
- `TAMDOMA_VERIFY_JOBS` has no effect on `framework:verify:core`: `lanePlanFor` in .claude/hooks/scripts/run-verify-stages.ts only matches a script body starting `bun run --parallel`, and since debe754bb2 the body starts `bun run test:blueprint-walk &&`. Nothing sets the variable in package.json or akrogon config either. Runs at 32, 16, 12 and 8 therefore took the same 94 to 96 s.
- Parallel part alone, limit really applied (seconds in all, slowest test, #1039's test): none 86 s, 7.4, 7.4. 24: 87 s, 6.0, 5.1. 16: 86 s, 4.6, 3.9. 12: 94 s, 4.5, 3.2. 8: 106 s, 4.6, 4.3.
- With the variable set, one selftest goes red (`the staged runner sets the K1 refusal surface for its lanes`), because it inherits the variable. With no limit all pass.

## Findings

Merged notes: slots/verify-load-merged.md. Blind notes slots/verify-load-A.md, -B.md, -C.md. Rebuttals slots/verify-load-rebuttal-B.md, -C.md. Tier better-than-training: A's measurements above and code on main 73294f72b9, 2026-12-10. `bun run --help` (1.4.5) has no job limit for `--parallel` (A,B,C).

Options shown: 1a at most half the cores, always, and delete TAMDOMA_VERIFY_JOBS. 1b the same limit with the variable kept. 1c speed up slow tests one by one.

## Taken

A's pick under Full autopilot, 2026-12-10, not operator words: 1a, from signpost 1a.

- `run-verify-stages.ts` starts at most half the available cores' worth of lanes at once (16 on a 32-core host), with no environment variable. `TAMDOMA_VERIFY_JOBS`, its parser and the tests of its values go.
- `package.json` `framework:verify` runs `bun run test:blueprint-walk` as its own stage between cheap and core, and `framework:verify:core` is again one `bun run --parallel` list, so `lanePlanFor` matches it.
- The limit cannot die silently again: the existing `check-verify-wiring.ts` refuses a core script that is not one `bun run --parallel` list (C's place for D2, not a branch in the runner).
- Code this leaves unreachable goes: `runStageTapped`, `teeStream` and the test of attribution without the variable (B).
- The K1 case in verify-aliases.test.ts is made right for lanes that echo their command line (B).
- No timeout rises. #1047's third build stays (A,C, B accepts).

Rejected: 1b, the variable is a second home for one fact and already breaks a test that inherits it. 1c, the next slowest test takes its place. Dissent standing: B keeps the variable, because the limit is hard to prove without it; the leaf proves it with a recorded run that counts live lanes.

Trap avoided: the limit breaking silently, by the wiring check.

The log-only scope gate stays (lean-tests forks/scoped-verify.md, 50 lands, signpost 3a). B and C would delete it; recorded for the operator.

Correction 2026-12-10 (A, not operator words): 1b, not 1a. The corrected answer: the same default limit, and `TAMDOMA_VERIFY_JOBS` stays as an override. Reason: the variable is a settled answer to #633 (a consumer machine with 22 GB ran out of memory; issues/closed/verify-load/verify-lane-limit/brief.md), and nothing shows that need is gone, so signpost 3a keeps it. B's dissent is the pick; C's dissent stands (a second home for one fact). The test of "unset starts every lane at once" goes; the tests of a set value stay. The earlier foreclosure "no default below all, a number would have no named source" falls, since half the cores is now measured. Everything else in the list above stands.

## Charting proofs

- `bun test` on the two test-run-isolation files, CLAUDECODE=1 then unset, main 73294f72b9, Bun 1.4.5, 2026-12-10: 8 pass 3 fail, then 11 pass 0 fail. Free. Limits: shows the variable is the cause, not that clearing it in `runPlainBunTest` is enough.
- Full core runs with and without the limit, as in Facts. Free. Scratch clone deleted after. Limits: one run per setting, one host.

- `akrogon run-check --holder <chart>/direct` on 2026-12-10, akrogon fdd4bc4d: `AKROGON_EVIDENCE` is set and lies outside `TMPDIR`; the folder is not created until the command makes it. Free. Used by leaf verify-false-reds (#1032).
- akrogon's `failureNames` (installed fdd4bc4d, src/flaky.ts) over the kept logs of a 16-lane run and of an unlimited run, 2026-12-10: it returns the failing test title from both. Free. Limits: a lane that fails with no test title was not observed.
