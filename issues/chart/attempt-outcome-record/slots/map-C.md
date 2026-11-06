# Map C: attempt-outcome-record (#563)

## System (signpost 1a)

- Stocks: one dispatch record in `.hook-state.json` (`skill_dispatches`, later copied append-only to `attempt_records`) holding two verdict fields, `completion_outcome` and `failure_evidence`; one triage hard-break fact plus its problem (`hard_breaks`, `triage_problems`).
- Flows: the completer writes `failure_evidence` via `recordDispatchFailure`, then `finalizeDispatch` stamps `completion_outcome`; `recheck-completion` replays the completer, which can flip the outcome to passed; `attemptEvidenceClear` and `hardBreakReplaced` read the record at phase close; `advance-phase` refuses the close on any unreplaced hard-break problem.
- Broken loop: a recheck pass updates only one of the two verdict fields. The replacement test reads the stale text field, so a passed later attempt never replaces the earlier execution hard break. Execution breaks are never acceptable, so the balancing exit (operator acceptance) does not exist. Only exits are hand-editing state or a needless re-dispatch.

## Forks

F1. Which field decides a finished attempt is clear?
- O1 reader fix: `attemptEvidenceClear` reads `completion_outcome` as the verdict. O2 writer fix: a passed `finalizeDispatch` deletes `failure_evidence`. O3 both. O4 clear only evidence whose text looks like GATE_UNRUN.
- Pick O1. Reason: signpost 1a says one record read by every reader, and O1 is the only option that repairs already-stuck records (F3). Cost: stored state keeps passed outcome plus stale text, so every future reader must go through `attemptEvidenceClear` or `candidateClear`, never the raw text field.
- Later risk: O2 alone leaves preserved `attempt_records` copies stale forever (they are never updated in place) and erases diagnostic text at pass time. O4 reintroduces wording as a decider, against signpost 3a. O3 adds a second place to keep in agreement for no extra verdict.

F2. How far does a passed outcome override stored evidence?
- O1 blind: passed returns clear before any other check. O2 narrow: passed clears only when the attempt carries no live hard break of its own and has no live attributed non-break problem left unaccepted. Today that shape (passed, evidence present, zero attributed evidence problems) returns false and can never become true, because there is no problem to accept.
- Pick O2. Reason: signpost 3a, never widen what passes. The completer can stamp passed over evidence it wrote in the same run when gate findings are excused by current acceptance; those attempts must still fail the clear test if the acceptance later voids, and an attempt carrying its own hard break must still block. Cost: the record stores no per-field write time, so the reader trusts that a passed stamp postdates the evidence text on the same attempt.
- Later risk: O1 would let a voided acceptance pass silently and let a passed attempt replace a hard break recorded against itself. O2 keeps both blocked.

F3. How does an existing stuck record repair (signpost 7a)?
- O1 reader fix only: rerunning `advance-phase` repairs it, no state write. O2 writer fix plus letting recheck replay a passed record that still carries evidence.
- Pick O1. Reason: `recheck-completion` `eligibility` refuses any passed record, so a writer-side delete never runs again on the stuck record. Replaying a passed completion to reach the writer would rerun gates and progression side effects on work already judged. Cost: none beyond F1.
- Later risk: O2 invites replay of passed completions as a repair habit, which can double-apply progression.

F4. Live record or preserved history?
- Pick: fix inside `attemptEvidenceClear`, whose `AttemptView` already carries `completion_outcome` for both the live record and `attempt_records` copies, and `hardBreakReplaced` collects both. One place covers same-window and cross-window replacement. Cost: none found.
- Later risk: any writer-only fix misses the preserved copies, so replacement through history keeps failing after the live window expires.

F5. Reconcile with halt-prose-match fork 3a (no clearing stored `failure_evidence`)?
- Pick: no conflict. That fork refused a migration or recheck path that clears stored text for a record that was never re-judged and already had a sanctioned supersede. This pick clears no text and matches no wording; it reads the structured outcome a completer replay already wrote. Cost: the leaf must not add a text-prefix branch, or it reopens 3a.

F6. Which readers must the leaf prove?
- `attemptEvidenceClear` is the hub for `candidateClear`, `hardBreakReplaced`, `dispatchClear` and `recordExcusedByAcceptance`, and the gate-record refusal loop routes through the last two by supersede or excuse. But `advance-phase` also filters several loops on raw `failure_evidence !== undefined`.
- Pick: the leaf proves the #563 shape end to end at phase close, not only the unit verdict. If a raw loop still refuses, route that loop through the existing hub instead of adding a passed check per loop. Cost: the leaf may touch `advance-phase.ts` beyond `residue-triage.ts`.

## Practitioner questions and pitfalls

- Q1. Can `failure_evidence` be written after a passed stamp on the same attempt? Writers found: the completer (before finalize) and `posttool-failure-skill.ts`. If the second can land after a pass, F2 O2 could clear a real later failure that has no problem. Needs a code answer before handoff.
- Q2. Why does the GATE_UNRUN evidence have no problem to accept? `recordUnattributedFailureProblem` returns early when any problem already shares the dispatch key, and the earlier hard-break problem does (`hardBreakProblem` sets `dispatch`). Is zero-problem evidence always stale after a pass, or can a fresh real failure also land with zero live problems, for example when its only problem was retired? Retired problems are excluded from attribution, so F2 O2 would clear that shape too.
- Q3. Killed-run shape: `isKilledRecord` reads the `killed run:` text prefix regardless of outcome. F2 O2 is safe only while a killed run can never carry a passed stamp; the leaf should pin that with a test or a code citation.
- External operations: none. The fix calls no network, API or provider. Proof is local: seeded fixture state, `recheck-completion`, then `advance-phase` close decision, plus the already-stuck seed repaired by the close rerun alone.

## Evidence

- E1 operator: INTAKE.md, #563 observation and reproduction (passed outcome, stale GATE_UNRUN text, second recheck refused, close refused), read 2026-11-05.
- E2 better-than-training, inspected 2026-11-05: `.claude/hooks/infrastructure/residue-triage.ts`, `attemptEvidenceClear` (blocked-without-evidence false, evidence undefined true, carriesBreak guard, zero attributed evidence false), `candidateClear`, `hardBreakReplaced` (same-window candidate admitted when opened after the break, both live and preserved records collected), `attributedProblems` (retired excluded).
- E3 better-than-training, inspected 2026-11-05: `.claude/hooks/infrastructure/hook-state-tracking.ts`, `finalizeDispatch` stamps `completed_at` and `completion_outcome` and never deletes `failure_evidence`; `recordDispatchFailure` is the evidence writer and also writes the execution hard-break fact and problem.
- E4 better-than-training, inspected 2026-11-05: `.claude/hooks/posttool/skill-completion.ts`, `completeDispatchResult` (GATE_UNRUN detail text, excused-gate pass over same-run evidence), `recordDispatchSkillFailure`, `recordUnattributedFailureProblem` (early return when a problem shares the dispatch key), `finalizeDispatchRecord`.
- E5 better-than-training, inspected 2026-11-05: `.claude/hooks/scripts/recheck-completion.ts`, `eligibility` refuses a passed record; `.claude/hooks/tests/promotion-recheck.test.ts` pins state unchanged on that refusal.
- E6 better-than-training, inspected 2026-11-05: `.claude/workflow/scripts/advance-phase.ts`, `dispatchClear`, `recordExcusedByAcceptance`, `recordSuperseded`, gate-record refusal loop, triage loop at close (`hardBreakReplaced` or superseded skips the problem), plus raw `failure_evidence` filters in other loops.
- E7 better-than-training, inspected 2026-11-05: `.claude/hooks/infrastructure/hook-state-core.ts`, `SkillDispatch` and `AttemptRecord` both carry `failure_evidence` and `completion_outcome`; `AttemptRecord` is append-only; `hardBreakProblem` sets `dispatch` to the window key.
- E8 better-than-training, inspected 2026-11-05: `issues/chart/halt-prose-match/forks/halt-signal.md` Taken 3a (no clearing stored evidence) and its finding that a recheck pass alone does not unblock advance. Signposts Taken 1a, 3a, 4a, 7a in `forks/signposts.md` are the session locks applied above.
- E9 better-than-training, inspected 2026-11-05: existing test homes `.claude/hooks/tests/residue-verdicts.test.ts` (`attemptEvidenceClear` true and false pair) and `.claude/hooks/tests/phase-advance-decisions.test.ts` (carrying attempt stays not clear, close refused).

## Fog

- Field write order is not stored, so state alone cannot prove a passed stamp postdates the evidence text on a given record. F2 rests on writer order in code, not on the record.
- Whether fresh real failures can exist as passed outcome plus evidence plus zero live attributed problems, outside the #563 chain, is unknown. Q1 and Q2 are the nearest forms of this question.
- The intake was read from installed copies in the consumer repo; whether they match this framework source at the same revision was not checked.
- Whether the stuck client record also exists as a preserved `attempt_records` copy is unknown. The reader pick covers it either way, but the proof seed should say which shape it uses.
