# Refusal cap: blind notes, slot B

2026-12-03, main 7277b65be1. Own position.

## Q1. What caps the refusal?

### Pick: 1b, one refusal per dispatch, recorded on the dispatch record

Reason. `stop_hook_active` is not ours alone. The host sets it for its own stop block, the `[handback-send-enforce]` nudge, so a worker that first replied in text reaches its handed-back, terminal stop with `stop_hook_active: true` and no framework refusal behind it (E1). Under 1a that stop is never refused. That is the #848 shape: the worker "returned 10 findings in its reply". 1a would ship a refusal that skips the case it exists for, and nothing would show the skip.

1b also makes the loop bound a framework fact. With 1a the bound is a host field that the docs describe but whose block cap is not stated for SubagentStop (E3).

Shape.
- One test-and-set in `mutateHookStateStrict` on the bound dispatch: set `stop_refused_at` if absent, and return whether this call set it. Refuse only when this call set it.
- Order: resolve the dispatch, pre-judge with `evaluateAgentStop`, test-and-set, then print the block. A failed write means no refusal and the stop takes today's path.
- A refused stop writes no ledger event, as in the base shape. The second stop finds the field set and runs today's path unchanged, including `queueShellStallNotice`.
- A retry is a new record, so it gets its own refusal.

Cost. One optional field on `SkillDispatch`, one state write per refused stop, and the pre-judge has to resolve the dispatch before `recordAgentStop` (today it resolves after). A worker resumed later on the same dispatch gets no second refusal.

### Rejected

- 1a. Skips handed-back stops that follow the host's own nudge (E1). Loop bound rests on a host contract proven once, on one version, for our block only (E2). An absent field on an older host needs a third rule.
- 1c. Adding the 1a gate to 1b brings E1's skip back. 1b alone already bounds the loop, so the gate removes no failure. Blocks in a row stay at two at most (host nudge, then ours).

### Evidence

- E1, practitioner, 2026-12-03, `.claude/hooks/tests/fixtures/fork-terminal-stop/events-p6.jsonl` and `transcript-p6-fork.jsonl` (recorded 2026-10-17, auto mode, Haiku). Worker a4d074602992e0d9f: two text stops with `stop_hook_active: false`, then the host message "[handback-send-enforce] Your report has not been delivered. Call SubagentHandback(...) now; the call ends your run.", then `SubagentHandback`, then SubagentStop with `stop_hook_active: true` and an empty message. `fork-terminal-stop.test.ts` ("the stop after handback completes DONE") treats that stop as the terminal one. No framework hook blocked in that recording.
- E2, practitioner, 2026-12-03, the fork's stop-refusal probe (run ec6c3928): after our block, stop 2 had `stop_hook_active: true`. n=1, Haiku, Claude Code 2.1.334, scratch project. The proof text names no handback.
- E3, better-than-training, 2026-12-03, the fork's docs read: the eight-block override is stated for Stop, not for SubagentStop.
- E4, practitioner, 2026-12-03, all recorded SubagentStop fixtures under `.claude/hooks/tests/fixtures`: `stop_hook_active` is `true` in 1 stop (E1) and `false` in the rest, including the handed-back stops of p10 and p12. So the `true` follows the host nudge, not the handback itself.
- E5, practitioner, 2026-12-03, `subagentstop-skill.ts`: no code reads `stop_hook_active` today. `recordAgentStop` runs before `resolveDispatchByAgent`. An unbound stop goes to `holdPendingStop`.

### Pitfalls

- P1. Double refusal from two stops racing. Removed by the test-and-set inside one state mutation.
- P2. Refusal printed but not recorded, which loops. Removed by recording first and refusing only when the write returned "set".
- P3. Unbound (held) stop has no declared log to check. No refusal there, today's path. The leaf should state how often a fork's stop arrives unbound, from the recordings, because that is the share of runs the refusal cannot reach.
- P4. The refusal's log check disagrees with completion's. A log that predates the run passes a bare existence check and then fails NO_LOG. Removed by using the same resolution as completion: `resolveExistingSkillLogPath` plus `isStaleLog` against `opened_at`.
- P5. The hook has an 8 second timeout and already waits on the transcript before judging. A timeout prints no block, so the stop ends as today. Acceptable, but the proof should cover a refusal after a full fork wait.
- P6. A new field on the record. Check every reader that copies or rebuilds dispatch records (`preserveAttemptRecord`, replay, prune) so the field neither leaks into a retry nor is dropped mid-attempt.

## Questions the fork does not ask

- Q2. Does a refused worker still run after `SubagentHandback`? The host text says the call "ends your run" (E1). Both refusal conditions fire at handed-back stops in auto mode, and the probe shows no handback (E2). If a block after handback does not continue the worker, the refusal does nothing for #848 and #858 in auto mode. This needs one probe run with handback offered before the leaf is cut.
- Q3. Where does the refused worker's second output go? The handback already delivered the report to the caller. `completeDispatch` reads `recorded.handback` first, so the late log is seen by completion, but the caller may already have acted on a DONE that had no log.
- Q4. Should a `shell-running` refusal also name a missing log? The base says one refusal names every unmet obligation, but its log check sits only on the `terminal` branch. With one refusal per dispatch, a handed-back stop with a running shell and no log must name both, or the log is never asked for.
- Q5. Does a HALT reply without a log get refused? Completion ranks HALT above NO_LOG for the notice. Refusing asks a halted worker to write a log it may not be able to write. My answer: refuse, since the record keeps NO_LOG either way and the cap ends it after one try.

## Bottom line

Pick 1b. 1a fails on recorded evidence: the host sets `stop_hook_active: true` on its own handback nudge, so 1a skips the #848 case. Q2 (does a block after handback continue the worker) must be probed before the leaf.
