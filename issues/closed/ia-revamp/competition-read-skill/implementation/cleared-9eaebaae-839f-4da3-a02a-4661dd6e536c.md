# Cleared: run 9eaebaae-839f-4da3-a02a-4661dd6e536c (Buffalo attempt 8)

Recovered by slot A on 2026-11-16T09:35Z.

## Found

- Capture pair: `-out.log` has 3 lines (evidence root `/var/tmp/.../run-MLUQ7F/ia-spine-reads-207rtw`, handoff VALID, no session lease). `-err.log` is empty. No `check capture-reads-buffalo:` line was printed.
- Cause: the host rebooted at 2026-11-16T09:28:42Z (`uptime -s`). The reader's last Bash call returned exit 137 at 09:28:11Z. The run started at 09:24:35Z.
- Consumer transcript: `~/.claude/projects/-var-tmp-akr-1000-6855-f3f7123b-run-MLUQ7F-ia-spine-reads-207rtw-reads-buffalo-consumer/2165e0df-....jsonl` and subagent `agent-a3bff6000f400b9df.jsonl`. The reader was `arch-competition-reader` on `claude-haiku-5-5`. It made 5 Google loads, one browser_batch per load, 30 s apart: pest control p1 and p2, bed bug exterminator p1 and p2, cockroach exterminator p1. All used the Buffalo place-name `uule` and `pws=0`. No CAPTCHA or `/sorry` page appeared.
- Grant use: grants[0] 1 run (a paid session ran), grants[1] 5 page loads.

## Cleaned

- Process: no capture, run-check or reader process is left after the reboot (`ps`). `akrogon stop-run 9eaebaae-...` answers "No run ... owned by scope", so no run is registered.
- Evidence root: `/var/tmp/akr-1000/6855/f3f7123b/run-MLUQ7F` no longer exists.
- Chrome: "Browser 1" (device `933f4a5c-...`) reconnected at 1794821419514 ms, after the reboot. The reader's tab group belonged to the dead session, and this session cannot see or close it (`tabs_context_mcp`: no group of its own). Any tab Chrome restored from it is an idle Google results page.

## Absence read

- Worktree `git status --short`: clean at `fbb9743a0c`. No file under `.claude/hooks/tests/fixtures/ia-spine/` changed after 09:20Z. Only `.spec/orchestrator/.hook-state.json{,.bak}` changed, and that is this session's hook state.
- Nothing was recorded into the fixture tree, so there is nothing to move to `implementation/evidence/`.
