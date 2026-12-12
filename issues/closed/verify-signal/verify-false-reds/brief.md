# Brief: verify-false-reds

## What

Two false reds and one lost log stop:

- the rerun probes in the test-isolation tests pass inside an agent's shell;
- the stillness test in `stop-excluded-worker.test.ts` no longer races its own start;
- a failed capture keeps its evidence when `akrogon run-check` launched it.

## Why

`runPlainBunTest` hands its child the agent's `CLAUDECODE` variable, under which Bun prints less, so three tests fail in every agent shell. The stillness test writes once after 0.4 s, and a slow start makes that write land before the window it must land in (#1029). The capture drivers keep failure evidence under a temp folder that run-check deletes at exit, which lost the evidence of paid sessions twice (#1032).

## Done-criteria

1. With `CLAUDECODE=1` set, `bun test --isolate ./.claude/hooks/tests/test-run-isolation.test.ts ./.claude/hooks/tests/test-run-isolation-git-ceiling.test.ts` passes. On the base it fails three cases.
2. The stillness test still requires `STOP_EXCLUDED_STILL_WRITING`, and passes when the stop command starts a second late. On the base that delay turns it red.
3. Under `akrogon run-check`, with no `--evidence-root`, a capture that fails inside a case leaves its failure folder readable after the run ends, at the path it printed. The failure is made free of charge, with no model session. Outside run-check it behaves as it does today. All seven capture drivers take that default from one place.
