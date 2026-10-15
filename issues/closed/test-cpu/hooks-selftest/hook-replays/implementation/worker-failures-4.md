# Historical worker failure outputs 4

Source: `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-hook-replays-u4--/2026-10-14T20-20-20-336Z_01a13c12-b0f0-7012-b87e-5f5e4d2419f9.jsonl`. These include implementation iterations as well as planted breaks. Match each result with the worker return and mutation trace. Commands with reporting pipelines did not preserve the test exit status. Current repair receipts are recorded separately.

## Result db5ffad6

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u4 && bun test ./.claude/hooks/tests/session-lease-replay.test.ts 2>&1 | tail -35", timeout: 120 });
text(r.stdout ?? r);

```

Observed output:

```text
Script completed
(pass) r5-c4i: foreign lease refuses admission; take, re-take and per-checkout leases [0.60ms]
[tamdoma][INFO][session-lease-takeover] Session lease taken over from previous owner previous_owner=sess-lease-b previous_last_seen=1792010450870 new_owner=sess-lease-c
767 |     expect(leaseAt()?.last_seen, 'throttled refresh held last_seen').toBe(event);
768 | 
769 |     // C is still refused at event+30m and at the event+31m boundary.
770 |     for (const at of [event + 30 * MIN, event + 31 * MIN]) {
771 |       const held = await withLeaseAdmission(SESSION_C, at, async () => ({ decision: 'allow' } as const));
772 |       expect(held.status, 'held at +' + (at - event) / MIN + 'm').toBe('refused');
                                                                        ^
error: held at +30m

Expected: "refused"
Received: "owner"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:772:67)
      at async inTempRoot (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:504:11)
      at async <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:754:9)
(fail) r5-c5i: delayed refresh is inert; throttled last_seen holds 30m and frees past 31m [0.43ms]
(pass) r5-c6a: release races admission, binding and hook completion without deadlock [399.99ms]
(pass) r5-c6b: release races advance-phase and checkpoint approval [264.68ms]
[tamdoma][NOTICE][pending-log] Read execution log before invoking next Skill path=/.spec/testing/logs/test-live-batch/h-rec.md
[tamdoma][INFO][deliverable-verification-passed] Deliverable verification passed (2 checks)
[step-commit] dispatch:.spec/orchestrator/handoffs/h-rec.json:1792010446536 nothing changed, skipping
[tamdoma][INFO][phase-auto-advanced] Phase p1 completed, advanced to p2
(pass) r5-c6di: dispatch completion under the admission lease lock drains pending and advances [5.92ms]
[tamdoma][NOTICE][pending-log] Read execution log before invoking next Skill path=/.spec/testing/logs/test-live-batch/h-a7.md
[tamdoma][INFO][deliverable-verification-passed] Deliverable verification passed (2 checks)
[step-commit] dispatch:.spec/orchestrator/handoffs/h-a7.json:1792010451542 nothing changed, skipping
[tamdoma][INFO][session-lease-refused] Skipping phase progression: session does not hold the lease session_id=sess-lease-a reason=unowned
(pass) r5-c7i: pre-take late ops are unowned; expired file runs zero callbacks [4.92ms]

 6 pass
 3 fail
 96 expect() calls
Ran 9 tests across 1 file. [923.00ms]

```

## Result d1d56586

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u4 && bun test ./.claude/hooks/tests/session-lease-replay.test.ts 2>&1 | grep -B4 'fail)' | head -30", timeout: 120 });
text(r.stdout ?? r);

```

Observed output:

```text
Script completed
Expected: 2
Received: 0

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:600:65)
(fail) r5-c1: spawned refusal under a held lease leaves state untouched [137.21ms]
--

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:701:55)
      at async inTempRoot (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:504:11)
      at async <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:667:9)
(fail) r5-c3i: after release and B take, A late bind/stop/admission do not bind or advance [11.27ms]
--

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:772:67)
      at async inTempRoot (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:504:11)
      at async <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u4/.claude/hooks/tests/session-lease-replay.test.ts:754:9)
(fail) r5-c5i: delayed refresh is inert; throttled last_seen holds 30m and frees past 31m [0.52ms]

```
