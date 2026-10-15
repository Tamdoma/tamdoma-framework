# Brief 3 — W1-U3 mpa browser-launch retry (plan D7)

Worktree: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes-u3`

## 1. Goal

`test:mpa-navigation` failed once on `SCRIPT_EXECUTION_ADAPTER_FAILED: browser_launch_failed` — Chrome exited code=1 before DevToolsActivePort under parallel lanes (blepsis itself marks it `retryable: true`). Add one bounded retry on that transient class in `verify-script-execution.js`. Plan decision **D7**.

## 2. Acceptance criteria

1. A launch/open failure matching blepsis's retryable launch class (`browser_launch_failed`, daemon-start/timeout-class adapter errors) is retried exactly once before the run reports `SCRIPT_EXECUTION_ADAPTER_FAILED`.
2. Non-launch adapter failures (script verdicts, element checks, non-retryable errors) are never retried.
3. `bun .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` passes (its adapter stub path must still exercise the same contract; if the retry needs a stub hook to prove, keep it behind the existing stub seam).
4. `bun run test:mpa-navigation` passes (requires the fixture stack the script spawns; if the lane is environment-blocked locally, report it unverified with the exact error, do not stub it green).

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (`open_tab` call site, `runAdapter`, `--self-test` adapter stub)
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` (invocation path of verify-script-execution)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Precedent for retry-on-launch-failure inside this suite: `.claude/hooks/tests/spine.test.ts` retries `browser_launch_failed`.
- Failing evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/closed/formspark-api/formspark-build-wiring/implementation/check-verify-1791712283317-2285694.log` (`browser_launch_failed ... exited with code 1`)

## 4. Change list and interfaces

Files this unit owns:
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` — wrap the `open_tab`/adapter-start step so a retryable launch-class failure retries once (small `attempt` loop or `tryOnce` helper at that call site only). Output contract `SCRIPT_EXECUTION_ADAPTER_FAILED` unchanged on final failure; include `attempt` count in the diagnostic so future flakes are attributable.

Interfaces kept: CLI flags, `--self-test` behavior contract, emitted verdict JSON. The blepsis CLI surface is out of repo scope.

## 5. Do-not

- Do not retry non-transient failures (a bad selector or failed assertion must not double the suite time).
- Do not raise blepsis CDP timeouts — the framework side only retries the launch boundary (timeout-raise is plan D3's measured path, not needed here).
- Do not modify `run.js` or the playwright config.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. Locate the `open_tab`/adapter-launch call in `verify-script-execution.js`; classify its thrown/reported failure shape (message/retryable flag).
2. Add the one-shot retry on the launch-failure class only.
3. Exercise `--self-test` to confirm the stub path is unaffected.
4. Run `bun run test:mpa-navigation`; if it cannot run in this environment, capture the blocking error verbatim for the report.

Advisory size: 1 file, under ~25 turns.

## 7. Commands

Resolved changed-test command (from the worktree root, `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`):

```bash
AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

## 8. Done-when / report

Retry in place, self-test green, lane run or blocking-error captured; commit message names the transient class. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
