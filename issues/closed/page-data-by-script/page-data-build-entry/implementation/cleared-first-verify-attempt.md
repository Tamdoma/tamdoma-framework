# Cleared: first akrogon verify attempt (killed, unknown run id)

## What happened

The first `akrogon verify` was started with output piped into a dead pipe
(operator error: backgrounded without redirection), so no `run` line or
`check <label>:` line was ever readable and its run id was never captured.
The process (host pid 2079729) was stopped with a direct `kill` of that pid
seconds after start, then `akrogon verify` was rerun in the foreground with
captured output.

## Discovery

- The killed run had progressed only through fresh-checkout `bun install`
  (setup); the partial checkout tooling wrote
  `implementation/check-setup-1795565251080-2079783.log` (ends at
  `804 packages installed`, no check lane output).
- No `capture-<name>-<run>-out.log` pair for the killed run exists under
  `implementation/`; the harness had not yet opened per-check captures.
- `ps` shows no surviving akrogon or framework-verify process from that run
  (checked after the kill; only unrelated watch-issues timers and the slot-B
  session exist).
- `/home/ivan/.akrogon/verify-passes/` holds receipt directories per run;
  nothing partial was committed to the leaf branch by the killed run.

## Cleanup and absence read

- The verify harness runs each check on a fresh temporary checkout; the
  killed run never reached a check lane, so no lane state could dangle.
  No temp checkout residue was found for it.
- The rerun `akrogon verify` completed green on the same committed head
  (run ids cd8be6e2, e660d66c, b435bff0; final line `verify leaf
  b4c3f4bdc5d0f851151a0a2e1a8f8a84fba672ff: green`), which confirms the
  environment the killed run used was clean; the green rerun is recorded as
  context, not as clearing the abandonment.
