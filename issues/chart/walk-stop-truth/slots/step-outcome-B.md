# step-outcome notes, slot B

All sources read 2026-11-23. Tiers: `btt` = better-than-training (source, commit or transcript read now), `prac` = practitioner (intake report), `mk` = model-knowledge. Paths are under `.claude/` unless absolute.

One stock runs through all five questions: obligations a step leaves open (a record, a finding, a shell, a file). Each has an inflow and no automatic outflow, and an observer later guesses the state.

## Q1 Outcome record

Pick. The step writes its own record on every exit, in two parts.
- P1 scripts: one wrapper beside `writeLogFacts` runs the step and writes the log on return (`DONE`) and on a thrown halt (`FAILED` plus a new frontmatter fact `halt: <CODE>`). The two hand-written log blocks are deleted. Completion reads the halt code from the log.
- P2 model workers: `subagentstop-skill.ts` refuses the stop once when the bound dispatch's declared log is absent, naming the path. The worker still holds its findings in context.
- With no record after that, completion says what it saw: `NO_LOG: worker returned without its log`. The words "killed run" go, because they state a cause the hook never observed.
- Cost: one contract key, one extra worker turn in the failing case, and the hook header rule "a stop hook never blocks" changes. Under 4a this is a spend guard: it replaces a paid rerun.

Rejected.
- Prose "write the log before replying" per skill or handoff: #731 fixed one skill and #848 is the same defect in the next (past mistake 4).
- Completion writes the log from `last_assistant_message`: the observer writes the step's truth (against 1a) and the QA report is still missing.
- Classify from the reply's `HALT:` line when the log is absent: keeps the reply as a second home for the halt.

Evidence.
- `btt` `posttool/skill-completion.ts:291-309`: missing log is judged before the halt signal at `:355`, so a relayed `HALT:` never outranks `NO_LOG`.
- `btt` `skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:1327-1350, 1370-1375`: log written by `writeFile` on success only. `prepare-rendered-review.ts:788-790` says "written only on a successful run". `hooks/infrastructure/log-facts.ts:482` is "the one writer" and neither script uses it.
- `btt` Buffalo worker transcript `.../3b1c7061-.../subagents/agent-a23035b7bcd8a3646.jsonl`: 54 calls, all Bash, no write attempted, no refusal, `end_turn`, final text "I repaired nothing, and no QA report file is written". Line 238: the stop hook printed `killed-run-no-log` and exited 0, so the hook knew at the cheapest moment and let the worker go.
- `btt` same transcript line 1: log instructions sit at 94% and 96.5% of a 66,383-character prompt; "Report, Don't Fix" at 8% and the objective's "Repair nothing" pull the other way. The sibling wrote its log "because the handoff's output contract requires them".
- `mk` SubagentStop accepts a block decision with a reason.

Pitfalls.
- The harness may ignore a block for a forked skill worker. Removed by a paid charting probe: one forked dummy skill that returns with no log.
- Block loop. Removed by a part of the option: block only when the payload's `stop_hook_active` is false.
- `completeDispatch` claims the record inside the stop hook. Done-criterion: the refusal runs before the claim, and a suspended stop is never refused.
- `result: FAILED` reports `LOG_RESULT_FAILED` and hides the code. Done-criterion: a `PHOTO_REPAIR_REQUIRED` halt completes as `HALT` with that code and no worker relay.

Question I would ask: `rg 'class \w*Halt extends Error'` finds 48 halt classes. Which of those steps have a script that owns the log, beyond the nine that write one today?

Leaves: P1 in `script-outcome-record`. P2 in `worker-stop-owes-nothing` with Q4. No dependency between them.

## Q2 Gate order

Pick. Two classes inside the gate. Evidence-validity halts (missing, stale, invalid) stay fail-fast. Repair-required findings (page content, entry photo, converged home photos) are collected, the design-request merge and writes run, then one halt lists every class with its route and the design requests written. No envelope on that halt, so the N3 rule holds. Cost: a design repair may run on a page whose photo changes in the same round.

Rejected.
- Today's order: four halts in a row, each costing photos, rebuild, review-prep and two review batches while known design defects waited (#862).
- Move the merge first and still throw at the first photo: the entry-photo halt still hides convergence.
- Photo findings as envelope `repairs` entries: one result path and the cleanest shape, but it changes the envelope `kind` contract for every consumer. Larger than this fork.

Evidence.
- `btt` `verify-rendered-review.ts:644-651` (throw at the first failed site with a photo), `:1006` (called before the variety block), `:1115-1119` (convergence throw), `:1140-1155` (design merge and write after both).
- `btt` commit 57872ac966 (2026-11-19) added the convergence halt "before any design write"; `rendered-review-verify.md` check 4 documents it.
- `prac` #862: header overflow found in round 1, routed after round 5.

Pitfalls.
- A photo-only failed site trips `REVIEW_FINDINGS_MISSING` once photo is no longer the first throw. Done-criterion: one fixture with a photo-only site, a design site and a converged group yields one halt, the design request on disk and no envelope.
- The orchestrator follows only the photo route. Part of the option: the halt text names each class and its route.

Question I would ask: rounds 3 and 4 converged on replacement photos chosen during repair. Should photo placement read sibling sites' home subjects, so the producing step catches it?

Leaf: `review-gate-routes-all`. No dependency.

## Q3 Admission fact

Pick. Delete the DONE-log admission: `currentPhaseDoneLogPath`, its branch and `hasDoneLog`. Admission then reads the saved phase, the fact advance writes. A next-phase dispatch while the phase is open is refused before any spend. No replay is added, because a completion that passed against a non-current phase can no longer come from a forward dispatch. Cost: the orchestrator waits for the close.

Reason. Every dispatch that branch admits is already unable to advance. `checkedProgression` refuses unless the phase is in the current slot and `opened_at > phase_entered_at`. A dispatch opened while the earlier phase was current always opened before its own phase was entered. The branch only buys wasted runs.

Rejected.
- Replay the passed completion after the close: needs `opened_at <= enteredAt` relaxed, the rule that stops a prior visit's dispatch from advancing.
- Keep both facts: #859.

Evidence.
- `btt` `hooks/validation/validate-phase-sequence.ts:304-345, 667-682`: any handoff of the current phase with a DONE or PARTIAL log admits the next slot, even when its gate failed or its stop is suspended.
- `btt` `hooks/posttool/posttool-core.ts:401-420`: the refusal rule.
- `btt` `hooks/scripts/recheck-completion.ts:699`: a phase mismatch prints "completion already passed", which is false for that branch.
- `btt` `rg done-log`: only `tests/validate-phase-sequence.test.ts:401` reads the branch. Added by 4910a88ad9 (2026-09-12).

Pitfalls.
- The refusal says "Skipped 1 phase(s)" and hides why the phase is open. Done-criterion: it names the open phase and its recheck command.
- A recorded-skip forward jump may rely on `hasDoneLog`. Charting probe: trace one skip walk through `validateSlotPosition` and `checkedProgression`.
- Under 5a the leaf deletes the `phase-sequence-done-log` test block.

Question I would ask: can a recorded-skip jump advance at all under the slot rule?

Leaf: `admission-reads-phase`. No dependency.

## Q4 Worker shells

Pick. A stop that already carries the worker's handback and lists an own shell running is refused once, naming the shell id. The worker ends it or waits, then stops again. A second such stop suspends as today and queues the suspension notice, which today covers only child conditions. A stop with no handback stays a silent suspension, since the harness re-invokes the worker when the shell exits. The hook kills nothing. Cost: one worker turn.

Rejected.
- A wait rule in `run.md`: per-skill prose, and any worker in any skill can leave a shell.
- Drop `shell-running` once a handback exists: a real server or deploy escapes phase close.
- The hook kills the shell: it holds a task id and no process handle. Killing by pattern is the `pgrep -f` mistake again.
- Operator TaskStop then recheck: today's manual outflow.

Evidence.
- `btt` `hooks/infrastructure/hook-state-tracking.ts:1918-1924`: a listed running own shell suspends the stop, and nothing re-judges when it exits.
- `btt` `hooks/posttool/subagentstop-skill.ts:142-154`: the notice is queued only when every condition is `child-not-terminal`, so a shell stall is silent.
- `btt` `skills/dev-render-satellite/subroutines/phases/run.md` Procedure step 2: "Shell the CLI", with no run shape.
- `prac` #858: handback 00:46:52Z, TaskStop 00:49:01Z, then the phase closed.

Pitfalls: the same block-support probe and once-only rule as Q1 P2. Done-criterion: a worker that hands back with a never-ending own shell closes its phase with no operator action.

Question I would ask: network-build runs one command and relays its exit code. Why does it need a model worker?

Leaf: `worker-stop-owes-nothing` (with Q1 P2). No dependency.

## Q5 Uncommitted files

Cause, three parts.
- C1 established. A step commit takes only the dispatch's declared outputs, and with `work.items` those are the item paths alone (`hooks/infrastructure/step-baseline.ts:64-87`). Side files the step's scripts write are never candidates and never held. `btt` hand commit `244e687741`: 410 files, 404 added. content-writing committed `pages/*.md` and never `bodies/`, `evidence/` or `weave-manifest.json` (211 files). homepage-design committed 6 files of about 190 (`manifest.json` only). The four `unit-outcomes.json` files were never committed.
- C2 established in code. A file uncommitted at a later step's admission is in that step's baseline: changed means hold, unchanged means dropped (`step-baseline.ts:310-335`). No later step can commit it. It matches the "95 paths changed since baseline: untracked (step content-review)" notice.
- C3 code-derived, not observed. A retry under a new handoff path has a new `window_key`, so `resolveRetryTransfers` (`step-commit.ts:109-112`) finds no predecessor and the retry's rewrites hold. At close the halted record's roots are staged as a root hold (`hook-state-checkpoint.ts:971-992`). `commitStepOutputs` never reads `held_files`, so the hold is a record only and the absorbing rule is C2.
- Not established: r2's real commit outcome, and how the 410 split between C1 and C2. `.hook-state.json` is untracked in that repo (404). Smallest probe: grep `[step-commit]` lines in that walk's session transcript on the operator's disk, and read one content-writing batch handoff's `outputs`.

Pick. Phase close commits every changed path under the closing phase's declared deliverable root, with no per-file ownership proof. The phase passed against the bytes on disk, so those bytes are the commit. Per-dispatch commits stay as progress commits. Deleted as redundant: `stageDeletedDispatchFiles`, root holds at close, then `resolveRetryTransfers` and attempt terminal snapshots. Cost: operator edits under a walk root are committed with the phase.

Rejected.
- Widen each handoff's declared outputs: a second list of what each script writes, patched per skill.
- Release the hold when a retry passes: fixes C3 only, not the 404 added files.
- A completion check that fails on a dirty tree: a late guard with no outflow.

Pitfalls.
- A batch handoff may carry no `deliverable_dir`. Removed by the handoff probe above.
- The sweep could miss a case C3 hides. Done-criterion: a walk with a halted first attempt, a new-id retry and an undeclared side file ends with `git status` clean under the walk root and empty `held_files`.
- Phase 15 of 17 has no commit either and its name was not found. Charting probe: name it and say whether it writes files.

Question I would ask: `git status` under the walk roots is the level of this stock. Does `held_files` need to exist as a second copy (1a)?

Leaf: `phase-close-commits-tree`. No dependency.
