# Historical worker failure outputs 1

Source: `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-hook-replays-u1--/2026-10-14T19-07-13-290Z_01a13bcf-c009-7012-b87e-5f51a0a5b433.jsonl`. These include implementation iterations as well as planted breaks. Match each result with the worker return and mutation trace. Commands with reporting pipelines did not preserve the test exit status. Current repair receipts are recorded separately.

## Result aa61d18a

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts 2>&1 | tail -12", timeout: 120 });
text(r);
```

Observed output:

```text
Script completed
583 |     const outcome = fn(state, snapshot, content);
                          ^
TypeError: decide is not a function. (In 'decide({ from: "a1", manifest: null, gateHandoff: null }, state, snapshot, content)', 'decide' is undefined)
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/infrastructure/hook-state-checkpoint.ts:583:21)
      at mutateHookStateStrict (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/infrastructure/hook-state-core.ts:808:20)
      at runWithOwnedLock (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/infrastructure/session-lease.ts:219:12)
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts:42:21)
(fail) decide refuses a close when no current phase is recorded [2.09ms]

 0 pass
 1 fail
Ran 1 test across 1 file. [20.00ms]

```

## Result a85cb070

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts 2>&1 | tail -8", timeout: 120 });
text(r);
```

Observed output:

```text
Script completed

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts:46:29)
(fail) decide refuses a close when no current phase is recorded [2.29ms]

 0 pass
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [20.00ms]

```

## Result d9c8bff0

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts 2>&1 | head -25", timeout: 120 });
text(r);
```

Observed output:

```text
Script completed
bun test v1.4.3 (c6da4a4d3)

.claude/hooks/tests/phase-advance-decisions.test.ts:
41 |     writeState('mode: blueprint\nblueprint: test-adv-basic\nphase: a2\ncurrent_phase_index: 1\nphase_entered_at: ' + Date.now() + '\n');
42 |     const outcome = withLeaseLock(null, () =>
43 |       withProgression((state, snapshot, content) =>
44 |         decide({ from: 'a1', manifest: null, gateHandoff: null }, state, snapshot, content)));
45 |     expect(outcome.status).toBe('refused');
46 |     expect(outcome.message).toContain('a1');
                                 ^
error: expect(received).toContain(expected)

Expected to contain: "a1"
Received: "no active blueprint phase sequence (unreadable-blueprint)"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts:46:29)
(fail) decide refuses a close when no current phase is recorded [2.29ms]

 0 pass
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [18.00ms]

```

## Result 6c3b7ece

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && cat /home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/hooks-selftest/hook-replays/implementation/check-seed-decisions-*.log && grep -rn 'pretool\\|spawn' .claude/hooks/tests/hook-syntax.test.ts | grep -n 'advance\\|enter' | head" });
text(r);
```

Observed output:

```text
Script completed
bun test v1.4.3 (c6da4a4d3)

.claude/hooks/tests/phase-advance-decisions.test.ts:

# Unhandled error between tests
-------------------------------
error: Cannot find module '../skills/_shared/libraries/repo-paths' from '/home/ivan/.akrogon/worktrees/framework/hook-replays/.claude/hooks/tests/phase-advance-decisions.test.ts'
-------------------------------


 0 pass
 1 fail
 1 error
Ran 1 test across 1 file. [10.00ms]
bun test v1.4.3 (c6da4a4d3)

.claude/hooks/tests/phase-advance-decisions.test.ts:
578 |         currentPhaseIndex: null,
579 |         phaseEnteredAt: null,
580 |         blueprintBindings: {},
581 |         selectedExtensionIds: []
582 |       };
583 |     const outcome = fn(state, snapshot, content);
                          ^
TypeError: decide is not a function. (In 'decide({ from: "a1", manifest: null, gateHandoff: null }, state, snapshot, content)', 'decide' is undefined)
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays/.claude/hooks/infrastructure/hook-state-checkpoint.ts:583:21)
      at mutateHookStateStrict (/home/ivan/.akrogon/worktrees/framework/hook-replays/.claude/hooks/infrastructure/hook-state-core.ts:808:20)
      at runWithOwnedLock (/home/ivan/.akrogon/worktrees/framework/hook-replays/.claude/hooks/infrastructure/session-lease.ts:219:12)
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays/.claude/hooks/tests/phase-advance-decisions.test.ts:42:21)
(fail) decide refuses a close when no current phase is recorded [3.38ms]

 0 pass
 1 fail
Ran 1 test across 1 file. [24.00ms]

```

## Result f1f30343

Invocation:

```text
const r = await tools.bash({ command: "cat /tmp/decisions-part1.ts >> /home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts && cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts 2>&1 | tail -20", timeout: 180 });
text(r);
```

Observed output:

```text
Script completed
859 |   expect(outcome.message).toContain('triage');
                                ^
error: expect(received).toContain(expected)

Expected to contain: "triage"
Received: "failed record .spec/orchestrator/handoffs/h-21-units.json is not superseded for phase units: uncovered units: u1"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts:859:27)
(fail) decide refuses live triage problems for the phase (leftover, checker, hard-break) [1.74ms]
(pass) decide refuses a non-member close against a seeded cohort tracker [0.75ms]
(pass) decide refuses on an invalid extension selection [0.58ms]
(pass) decide refuses with no active sequence outside blueprint mode [0.20ms]

1 tests failed:
(fail) decide refuses live triage problems for the phase (leftover, checker, hard-break) [1.74ms]

 27 pass
 1 fail
 66 expect() calls
Ran 28 tests across 1 file. [71.00ms]

```

## Result c50dc3a4

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts 2>&1 | tail -15", timeout: 180 });
text(r);
```

Observed output:

```text
Script completed
Received: "failed record .spec/orchestrator/handoffs/h-21-units.json for phase units has no superseding completion"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts:861:27)
(fail) decide refuses live triage problems for the phase (leftover, checker, hard-break) [1.21ms]
(pass) decide refuses a non-member close against a seeded cohort tracker [0.69ms]
(pass) decide refuses on an invalid extension selection [0.54ms]
(pass) decide refuses with no active sequence outside blueprint mode [0.18ms]

1 tests failed:
(fail) decide refuses live triage problems for the phase (leftover, checker, hard-break) [1.21ms]

 27 pass
 1 fail
 66 expect() calls
Ran 28 tests across 1 file. [68.00ms]

```

## Result 8ef3da82

Invocation:

```text
const r = await tools.bash({ command: "cat /tmp/decisions-part5.ts >> /home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts && cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts 2>&1 | tail -25", timeout: 180 });
text(r);
```

Observed output:

```text
Script completed
(pass) admission: a second blueprint dispatch on an unfinished window key is refused [1.57ms]
1545 |     }
1546 |   });
1547 |   acceptProblem(problem.problem_id, 'units');
1548 | 
1549 |   const close = runDecide({ from: 'units', manifest: manifestRef });
1550 |   expect(close.status).toBe('advanced');
                              ^
error: expect(received).toBe(expected)

Expected: "advanced"
Received: "refused"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts:1550:24)
(fail) accept: failed manifest record closes after acceptance without a superseding dispatch [3.93ms]
(pass) accept: failed plain-phase record closes after acceptance [1.56ms]
(pass) accept: failed gate record closes after acceptance with a bound repairs.json [1.36ms]

1 tests failed:
(fail) accept: failed manifest record closes after acceptance without a superseding dispatch [3.93ms]

 52 pass
 1 fail
 256 expect() calls
Ran 53 tests across 1 file. [155.00ms]

```

## Result 66e0a631

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'accept: failed manifest' 2>&1 | tail -20", timeout: 120 });
text(r);
```

Observed output:

```text
Script completed
1545 |     }
1546 |   });
1547 |   acceptProblem(problem.problem_id, 'units');
1548 | 
1549 |   const close = runDecide({ from: 'units', manifest: manifestRef });
1550 |   expect(close.status).toBe('advanced');
                              ^
error: expect(received).toBe(expected)

Expected: "advanced"
Received: "refused"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-decisions.test.ts:1550:24)
(fail) accept: failed manifest record closes after acceptance without a superseding dispatch [13.50ms]

 0 pass
 52 filtered out
 1 fail
 3 expect() calls
Ran 1 test across 1 file. [51.00ms]

```

## Result 7c307822

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && cat /tmp/replays-head.ts /tmp/replays-tests.ts > .claude/hooks/tests/phase-advance-replays.test.ts && bun test ./.claude/hooks/tests/phase-advance-replays.test.ts 2>&1 | tail -20", timeout: 300 });
text(r);
```

Observed output:

```text
Script completed
348 | }
349 | 
350 | function admit(skill: string, handoffAbs: string, toolUseId: string, extra: Record<string, unknown> = {}) {
351 |   const r = pretool(skill, handoffAbs, toolUseId, extra);
352 |   if (r.status !== 0) {
353 |     throw new Error('pretool refused ' + skill + ' ' + handoffAbs + ': ' + r.stderr + r.stdout);
                                                                                                    ^
error: pretool refused test-pa-worker /var/tmp/akr-1000/6855/dcc65a03/phase-advance-replays-nxYWJQ/.spec/orchestrator/handoffs/h-3-a1.json: [tamdoma][BLOCK][effort-pin-missing] skill frontmatter has no model/effort pin — add model and effort frontmatter to the skill
[tamdoma][INFO][handoff-ownership-resolved] Resolved handoff output ownership as workspace from default handoff=/.spec/orchestrator/handoffs/h-3-a1.json ownership=workspace source=default

      at admit (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:353:95)
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:656:3)
(fail) wiring: forked receipt binds the record and the stop advances the phase once [25.05ms]
(pass) accept: failed gate record closes after CLI acceptance with bound repairs [248.24ms]
(pass) effort: forked pinned dispatch defers progression until evidence verifies, then closes [5267.96ms]

 4 pass
 3 fail
 30 expect() calls
Ran 7 tests across 1 file. [5.68s]

```

## Result 1105d6c6

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts 2>&1 | tail -6 && bun test ./.claude/hooks/tests/phase-advance-replays.test.ts 2>&1 | tail -12", timeout: 300 });
text(r);
```

Observed output:

```text
Script completed
(fail) mixed cohort slot: the parallelizable member hook completion writes no tracker [3.37ms]

 10 pass
 46 fail
 172 expect() calls
Ran 56 tests across 1 file. [178.00ms]
error: expect(received).toContain(expected)

Expected to contain: "deferred_progressions"
Received: "advance-phase: refused: deliberate break\n"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:756:26)
(fail) effort: forked pinned dispatch defers progression until evidence verifies, then closes [5237.12ms]

 3 pass
 4 fail
 33 expect() calls
Ran 7 tests across 1 file. [7.05s]

```

## Result 624dd1c0

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'approvals' 2>&1 | tail -12 && bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'checkpoint completion sets' 2>&1 | tail -12", timeout: 180 });
text(r);
```

Observed output:

```text
Script completed

Expected: "a4"
Received: "a3"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:605:20)
(fail) race: two concurrent checkpoint approvals advance once [57.93ms]

 0 pass
 6 filtered out
 1 fail
 3 expect() calls
Ran 1 test across 1 file. [78.00ms]

Expected: "a4"
Received: "a3"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:634:20)
(fail) gate: checkpoint completion sets the gate; CLI close is refused; APPROVE advances; a late reclose is already-left [640.20ms]

 0 pass
 6 filtered out
 1 fail
 8 expect() calls
Ran 1 test across 1 file. [662.00ms]

```

## Result 10eff5a1

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'wiring' 2>&1 | tail -14", timeout: 120 });
text(r);
```

Observed output:

```text
Script completed
                                  ^
error: expect(received).toBe(expected)

Expected: "a2"
Received: "a1"

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:671:29)
(fail) wiring: forked receipt binds the record and the stop advances the phase once [293.85ms]

 0 pass
 6 filtered out
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [310.00ms]

```

## Result 3aebbbdd

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'usage error' 2>&1 | tail -12", timeout: 120 });
text(r);
```

Observed output:

```text
Script completed

Expected: 2
Received: 1

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:551:20)
(fail) entry phases: --at with no value is a usage error [21.86ms]

 0 pass
 6 filtered out
 1 fail
 1 expect() calls
Ran 1 test across 1 file. [38.00ms]

```

## Result d07d4c89

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'accept' 2>&1 | tail -14", timeout: 120 });
text(r);
```

Observed output:

```text
Script completed
                             ^
error: expect(received).toBe(expected)

Expected: 0
Received: 1

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:717:24)
(fail) accept: failed gate record closes after CLI acceptance with bound repairs [255.64ms]

 0 pass
 6 filtered out
 1 fail
 7 expect() calls
Ran 1 test across 1 file. [274.00ms]

```

## Result 129f6878

Invocation:

```text
const r = await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u1 && bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'effort' 2>&1 | tail -14", timeout: 120 });
text(r);
```

Observed output:

```text
Script completed
                                                                            ^
error: expect(received).toBe(expected)

Expected: 0
Received: 1

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u1/.claude/hooks/tests/phase-advance-replays.test.ts:771:71)
(fail) effort: forked pinned dispatch defers progression until evidence verifies, then closes [5223.64ms]

 0 pass
 6 filtered out
 1 fail
 11 expect() calls
Ran 1 test across 1 file. [5.24s]

```
