# Historical worker failure outputs 3

Source: `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-hook-replays-u3--/2026-10-14T19-07-13-320Z_01a13bcf-c028-7012-b87e-5f55e7afb6a1.jsonl`. These include implementation iterations as well as planted breaks. Match each result with the worker return and mutation trace. Commands with reporting pipelines did not preserve the test exit status. Current repair receipts are recorded separately.

## Result c8f82987

Invocation:

```text
const r = await tools.bash({command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u3 && git update-index --assume-unchanged .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts && git status --porcelain | head -3 && echo '--- running caller test on break A ---' && bun test ./.claude/hooks/tests/capture-failure-mode.test.ts -t 'caller holder' 2>&1 | tail -20", timeout: 300}); text(r.stdout ?? r);
```

Observed output:

```text
Script completed
--- running caller test on break A ---
    at async launchSkillSession (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/workflow/scripts/lib/session-trace.ts:249:53)
    at async runSession (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:310:21)
    at async runRecord (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts:156:43)
    at async main (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts:200:20)
[capture-verify] absence check: case dir absent=true evidence root absent=false trust entries under root=0
[capture-verify] failure evidence kept at /var/tmp/akr-1000/6855/dcc65a03/cfm-OHn0kM/holder


Expected: > 0
Received: 0

      at expectKeptFailure (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/capture-failure-mode.test.ts:172:105)
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/capture-failure-mode.test.ts:208:9)
(fail) capture-verify.ts --case record keeps named failure evidence at the caller holder [6976.54ms]

 0 pass
 1 filtered out
 1 fail
 6 expect() calls
Ran 1 test across 1 file. [6.98s]

```

## Result ed3a0560

Invocation:

```text
const r = await tools.bash({command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u3 && git update-index --assume-unchanged .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts && bun test ./.claude/hooks/tests/capture-failure-mode.test.ts -t 'default evidence root' 2>&1 | tail -20", timeout: 300}); text(r.stdout ?? r);
```

Observed output:

```text
Script completed
Error: session-trace: claude exited 1: 
    at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/workflow/scripts/lib/session-trace.ts:188:15)
    at async launchSkillSession (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/workflow/scripts/lib/session-trace.ts:249:53)
    at async runSession (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:310:21)
    at async runRecord (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts:156:43)
    at async main (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts:200:20)


Expected: true
Received: false

      at expectKeptFailure (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/capture-failure-mode.test.ts:169:7)
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u3/.claude/hooks/tests/capture-failure-mode.test.ts:243:9)
(fail) capture-verify.ts --case record names the default evidence root as the failure holder [6519.73ms]

 0 pass
 1 filtered out
 1 fail
 9 expect() calls
Ran 1 test across 1 file. [6.53s]

```
