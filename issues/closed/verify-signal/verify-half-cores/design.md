# Design: verify-half-cores

## Binding decisions, verbatim

From issues/chart/verify-signal/forks/verify-load.md `## Taken`. Read the dated correction as the answer wherever it differs from the list before it.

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

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.

The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Standing design: /home/ivan/.akrogon/releases/fdd4bc4dddcc77491e8312a003b1ee9ecae6b791/skills/chart-issues/assets/standing-design.md. Here: the runner is the product. Criteria 1, 3 and 4 are recorded runs, red on the base or under one deliberate break; criteria 2 and 5 use kept tests. No new kept test.

## Leaf architecture

- Owned: `.claude/hooks/scripts/run-verify-stages.ts`; `.claude/hooks/scripts/check-verify-wiring.ts`; `.claude/hooks/scripts/verify-lanes.ts` (B,C); in `package.json` the scripts `framework:verify` and `framework:verify:core`; in `.claude/hooks/tests/verify-aliases.test.ts` the K1 case and the case "attribution works without TAMDOMA_VERIFY_JOBS for a failing title and an exit-only failure"; in `.claude/hooks/tests/run-with-root-state-guard.test.ts` the case "without TAMDOMA_VERIFY_JOBS every parallel lane starts without waiting". Any other test whose expectation changes because stages now always expand or because of the three-stage shape (C).
- `parseLaneLimit` returns half of `os.availableParallelism()`, at least 1, when the variable is unset or empty. `runStages` then always asks `lanePlanFor`, which still returns null for a stage that is one plain script, such as the walk; that stage runs as one child. A stage named core that does not match also runs as one child, untapped, and its scope-gate record reads not attributable (B,C).
- With core always expanded, `runStageTapped` and `teeStream` have no caller left. Confirm and delete them.
- K1 case: a lane run directly echoes its own command line, so `resolved=(\S+)` can match the echo. It matches the probe's real output instead.
- The wiring refusal and `lanePlanFor` share one pattern, which moves to `verify-lanes.ts`, since `run-verify-stages.ts` runs on import (B,C).
- Consumers of the changed state: `computeGateDecision` and `parseLaneUnits` in `verify-scope-gate.ts` read the core script's tokens, and `gateActive` in `runStages` names cheap and core, both still present. `rerun-named-failures.ts` `reachable` walks every script from `framework:verify`, so the walk stays reachable. `verify-lanes.ts` `effectiveSteps` reads (B) the closure of `framework:verify`. Akrogon reads failing test names from the run's output; observed 2026-12-10 that it names the same failing test from an expanded run's log. Use the helpers `lanePeak` and `laneTimelineScripts` already in `run-with-root-state-guard.test.ts` (C).
- Open for the plan: expanded lanes print their stderr on stdout. Confirm no reader of the verify log depends on the stream.
- Open for the plan: which tests pin the present stage list.
- Not here: the log-only scope gate (lean-tests forks/scoped-verify.md) stays. No timeout changes. No test is sped up. One verify per machine is akrogon's. Workers inside a lane (`hooks:selftest --parallel=8`) stay.
