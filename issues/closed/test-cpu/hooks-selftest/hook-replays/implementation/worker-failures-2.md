# Historical worker failure outputs 2

Source: `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-hook-replays-u2--/2026-10-14T19-07-13-311Z_01a13bcf-c01f-7012-b87e-5f52d4411b03.jsonl`. These include implementation iterations as well as planted breaks. Match each result with the worker return and mutation trace. Commands with reporting pipelines did not preserve the test exit status. Current repair receipts are recorded separately.

## Result 0f8bb177

Invocation:

```text
const r = await tools.bash({ command: 'cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u2 && timeout 300 bun test ./.claude/hooks/tests/subagent-stop-handler.test.ts 2>&1 | tail -40', timeout: 320 });
text(r.stdout ?? r);
```

Observed output:

```text
Script completed
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:740:62)
      at async inTempRoot (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:104:11)
      at async <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:680:9)
(fail) delivery-checkpoint: forked completion with the recorded host reminder arms the checkpoint gate [9.06ms]
[tamdoma][NOTICE][pending-log] Read execution log before invoking next Skill path=/.spec/testing/logs/test-effort-worker/effort-verified.md
[tamdoma][WARN][deliverable-verification-failed] Deliverable verification failed: output.deliverable_dir: Output not found: /.spec/orchestrator/deliverables/effort-verified
(pass) effort-a: verified fork records verified evidence and releases the slot [6.60ms]
[tamdoma][NOTICE][pending-log] Read execution log before invoking next Skill path=/.spec/testing/logs/test-effort-worker/effort-multiblock.md
[tamdoma][WARN][deliverable-verification-failed] Deliverable verification failed: output.deliverable_dir: Output not found: /.spec/orchestrator/deliverables/effort-multiblock
(pass) effort-b: multi-block verified fork records one verified record [5.91ms]
[tamdoma][NOTICE][pending-log] Read execution log before invoking next Skill path=/.spec/testing/logs/test-effort-worker/effort-mismatch.md
(pass) effort-c: effort mismatch records mismatch, writes failure and releases the slot [5.45ms]
[tamdoma][NOTICE][pending-log] Read execution log before invoking next Skill path=/.spec/testing/logs/test-effort-worker/effort-missing.md
(pass) effort-d: missing fork transcript records unverified without deferred progression [8.20ms]
[tamdoma][NOTICE][pending-log] Read execution log before invoking next Skill path=/.spec/testing/logs/test-effort-worker/effort-lagging.md
(pass) effort-e: lagging fork transcript records unverified after the wait [5046.84ms]
[tamdoma][INFO][pending-log-cleared-missing] Skill returned without writing its log; treating the run as killed resolvedPath=/.spec/testing/logs/test-effort-worker/effort-killed.md declaredPath=/.spec/testing/logs/test-effort-worker/effort-killed.md
(pass) effort-f: killed worker with no log still records evidence and releases the slot [42.40ms]
[tamdoma][INFO][pending-log-cleared-missing] Skill returned without writing its log; treating the run as killed resolvedPath=/.spec/testing/logs/test-effort-worker/effort-killedunv.md declaredPath=/.spec/testing/logs/test-effort-worker/effort-killedunv.md
(pass) effort-o: killed unverified fork with no log leaves only the evidence record [17.09ms]
[tamdoma][WARN][missing-log] Skill output did not include a log path; universal logs expected skill=test-positional-pin
(pass) effort-k: forked positional dispatch records guarded verified evidence [7.37ms]
[tamdoma][WARN][missing-log] Skill output did not include a log path; universal logs expected skill=test-positional-pin
(pass) effort-l: forked positional dispatch with wrong effort records mismatch and a failure [8.79ms]
[tamdoma][WARN][missing-log] Skill output did not include a log path; universal logs expected skill=test-positional-pin
(pass) effort-m: sequential forked positional dispatches with identical args each record evidence [29.42ms]
[tamdoma][WARN][missing-log] Skill output did not include a log path; universal logs expected skill=test-positional-pin
(pass) effort-n: positional fork mismatch records the skill name and a re-run is allowed [35.09ms]
(pass) ack-same: identical bytes suppress pending registration [5.22ms]
(pass) ack-changed: changed bytes register a pending entry [9.44ms]
(pass) ack-none: no acknowledgment registers a pending entry [4.26ms]
(pass) ack-single-mutation: helper does one state write [7.10ms]

1 tests failed:
(fail) delivery-checkpoint: forked completion with the recorded host reminder arms the checkpoint gate [9.06ms]

 27 pass
 1 fail
 240 expect() calls
Ran 28 tests across 1 file. [15.83s]

```

## Result 30830b60

Invocation:

```text
const r = await tools.bash({ command: 'cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u2 && timeout 300 bun test ./.claude/hooks/tests/subagent-stop-handler.test.ts -t "delivery-checkpoint" 2>&1 | head -60', timeout: 320 });
text(r.stdout ?? r);
```

Observed output:

```text
Script completed
bun test v1.4.3 (c6da4a4d3)

.claude/hooks/tests/subagent-stop-handler.test.ts:
Subagent Stop Handler Tests
==================================================

[tamdoma][NOTICE][pending-log] Read execution log before invoking next Skill path=/.spec/testing/logs/test-stop-worker/stop-checkpoint.md
[tamdoma][INFO][deliverable-verification-passed] Deliverable verification passed (2 checks)
[step-commit] dispatch:.spec/orchestrator/handoffs/stop-checkpoint.json:1792006400524 nothing changed, skipping
[tamdoma][INFO][session-lease-refused] Skipping phase progression: session does not hold the lease session_id=sess-checkpoint reason=unowned
735 | 
736 |     const outcome = await handleSubagentStop({ session_id: sessionId, agent_id: 'a1', last_assistant_message: 'DONE', agent_transcript_path: forkTranscript });
737 |     expect(outcome, 'stop outcome').toBe('completed');
738 | 
739 |     const gate = readState().checkpoint_gate;
740 |     expect(gate?.phase, 'checkpoint gate armed for phase-a').toBe('phase-a');
                                                                   ^
error: checkpoint gate armed for phase-a

Expected: "phase-a"
Received: undefined

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:740:62)
      at async inTempRoot (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:104:11)
      at async <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:680:9)
(fail) delivery-checkpoint: forked completion with the recorded host reminder arms the checkpoint gate [19.06ms]

 0 pass
 27 filtered out
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [60.00ms]

```

## Result bb9683ef

Invocation:

```text
const r = await tools.bash({ command: 'cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u2 && timeout 120 bun test ./.claude/hooks/tests/subagent-stop-handler.test.ts -t "2e" 2>&1 | tail -25', timeout: 140 });
text(r.stdout ?? r);
```

Observed output:

```text
Script completed
Subagent Stop Handler Tests
==================================================

501 | 
502 |     const foreign = await handleSubagentStop({ session_id: run.sessionId, agent_id: 'ghost', last_assistant_message: 'DONE' });
503 |     expect(foreign, 'foreign stop outcome').toBe('held');
504 |     expect(windowOpen(run.handoff), 'no window closed for unknown agent').toBe(true);
505 |     expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.claimed_at, 'no dispatch claimed').toBe(undefined);
506 |     expect(getPendingStops()[run.sessionId + ':ghost'] !== undefined, 'foreign stop held').toBe(true);
                                                                                                 ^
error: foreign stop held

Expected: true
Received: false

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:506:92)
      at async inTempRoot (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:109:11)
      at async <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-handler.test.ts:499:9)
(fail) 2e: unknown agent stop held and prunes after TTL [4.43ms]

 0 pass
 27 filtered out
 1 fail
 4 expect() calls
Ran 1 test across 1 file. [43.00ms]

```

## Result ad434e89

Invocation:

```text
const r = await tools.bash({ command: 'cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u2 && timeout 120 bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t "effort-g" 2>&1 | tail -25', timeout: 140 });
text(r.stdout ?? r);
```

Observed output:

```text
Script completed

.claude/hooks/tests/subagent-stop-completion.test.ts:
Subagent Stop Completion Tests
==================================================

629 |     last_assistant_message: 'DONE\nLog: ' + run.log + '\nCoverage: complete',
630 |     agent_transcript_path: run.forkTranscript,
631 |     effort: { level: 'medium' }
632 |   });
633 |   expect(stop.status, 'stop exit: ' + stop.stderr).toBe(0);
634 |   expect(String(stop.stdout).includes('verification-gate-pass'), 'ordinary gate passed: ' + stop.stdout).toBe(true);
                                                                                                               ^
error: ordinary gate passed: 

Expected: true
Received: false

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u2/.claude/hooks/tests/subagent-stop-completion.test.ts:634:106)
(fail) effort-g: mismatch with passing ordinary gates still blocks progression [169.99ms]

 0 pass
 7 filtered out
 1 fail
 5 expect() calls
Ran 1 test across 1 file. [186.00ms]

```
