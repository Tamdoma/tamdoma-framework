# Selftest hang investigation

Commit: `50a0f06451ff1bd911997083dea288ed24b83bce`. Bun: `1.4.2 (744846f84)`. No code changes or push.

## Results

- Visible rerun in the original worktree: `bun test --isolate --timeout 60000 ./.claude/hooks/tests 2>&1 | tee /tmp/sor-selftest.log`. Exit 0, 2012 pass, 0 fail, 90.74 seconds.
- Original runner reproduced with Python `subprocess.run`, separate captured stdout/stderr, `/bin/bash`, `bun run hooks:selftest`, and `AKROGON_BASE=1d690f22e6fbbeecd74e9703f8b0b41524370a5a`. Exit 0, 2012 pass, 0 fail, 90.48 seconds. Log: `/tmp/sor-original-runner.log`.
- Isolated `declared-output-window.test.ts` test `Skill PreToolUse opens a window only after validated enforcement allows` passed in 80.96 milliseconds with the original capture setup and base environment.

## Stalled tests and evidence

No single permanently hanging test was reproduced. The previous run degraded across subprocess adapter tests. Its retained output includes `write-lane-reachability.test.ts` tests `enforcement PreToolUse entrypoints block malformed JSON and protocol shapes` and `hook stdin aliases preserve precedence and observational readers stay fail-open`, each failing at approximately 5001 milliseconds.

In that same run, `declared-output-window.test.ts` test `Skill PreToolUse opens a window only after validated enforcement allows` took 10001.63 milliseconds. Other adapter tests took multiples of their 10000-millisecond subprocess timeout. Process observations showed the parent Bun test runner at 85–95% CPU while hook children were already zombies. The suite continued spawning hooks rather than remaining in one test. It was terminated after more than 25 minutes, with no complete test summary.

## Cause and confidence

Most likely cause: an intermittent stall in Bun's synchronous subprocess completion/reaping path. This is an inference from the busy parent, exited child processes, and durations matching subprocess timeout boundaries. It is not a confirmed Bun defect or a demonstrated repository bug. Confidence in this explanation is low to moderate.

The successful original-setup rerun rules out the worktree location, `AKROGON_BASE`, Python capture, and default test timeout as consistently sufficient causes. No nested-worktree scan or application retry loop was found explaining the slowdown. A timing-dependent interaction remains possible.

The approximately five-second effort-evidence tests are expected: `waitForForkComplete` has a bounded 5000-millisecond poll. Their replay tests already declare longer individual timeouts and pass alone. Increasing the suite's per-test timeout is therefore not an established fix.

## Recommended guard

Keep visible output and a complete log. Add an external whole-run deadline so synchronous stalls cannot consume another 25 minutes. For this approximately 90-second suite, a 180-second diagnostic limit is reasonable:

```bash
set -o pipefail
timeout --signal=TERM --kill-after=5s 180s bun run hooks:selftest 2>&1 | tee /tmp/sor-selftest.log
```

Retain existing individual subprocess timeouts. If the stall returns, capture the first slow test and parent/child process state immediately, before terminating the run. No source fix is justified by the current evidence. Merge remains unpushed pending operator confirmation.
