# Outcome verdict

## Question

1. Which field decides a finished attempt? 1a (rec) `completion_outcome`, read through the one verdict hub `attemptEvidenceClear`; `failure_evidence` stays as text; 1b delete evidence on pass; 1c match `GATE_UNRUN` wording.
2. How far does `passed` reach? 2a (rec) narrow: clear only when no live hard break was recorded against the attempt and no live attributed non-break problem is unaccepted; 2b `passed` returns clear at once.
3. Which readers read the hub? 3a (rec) the decision readers that test raw evidence; classifiers, selectors and retention stay raw; 3b every raw reader; 3c the hub only.
4. Preserved copies? 4a (rec) unchanged; 4b update the archived outcome on re-finalize.

### Carries

- Signposts (forks/signposts.md, Taken): 1a one rule read by every decision reader; 3a never widen what passes; 4a framework code and fixtures only; 7a a stuck record repairs on rerun of existing commands.
- issues/chart/halt-prose-match/forks/halt-signal.md Taken 3a: stored `failure_evidence` is never cleared by wording.
- Intake #563 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (A,B,C,D) `finalizeDispatch` stamps `completion_outcome` and never deletes `failure_evidence`. A passing recheck also deletes the gate and leftover problems (D: `consumeGateRunSideEffects`, `clearLogLeftovers`), so `attemptEvidenceClear` reaches `evidence.length === 0` and returns false. `hardBreakReplaced` then finds no clear candidate, and recheck refuses the passed record (`eligibility`).
- (B,C) `completeDispatchResult` can stamp `passed` over same-run evidence when findings are excused by current acceptance; those problems stay in `triage_problems`, so they re-block if the acceptance voids.
- (B,C,D) a late failure event writes a new execution break at or after `opened_at` (`posttool-failure-skill.ts` main, `recordDispatchFailure`); D found current code requires an unfinished dispatch. Either way the `carriesBreak` guard still blocks it.
- (A,D) `advance-phase.ts` `unitsProvenComplete` refuses on `entry.record.failure_evidence !== undefined` unless superseded by a rerun, so a single attempt passed by recheck in a manifest phase still blocks the close. `recheck-completion.ts` `stillWaiting` reports such a record as still waiting.
- (B,C,D) `isKilledRecord`, `replayKind`, `supersededWindows`, `isStaleLeftover` and `deleteBlueprintPhaseRecords` classify, select or retain history; they decide no verdict.
- (B,C,D) a recheck-passed killed attempt does not replace its own NO_LOG break today (`carriesBreak`, `hardBreakReplaced` same-window opened-after rule).
- (C) `AttemptRecord` is append-only (hook-state-core.ts), and recheck passes only live records (`resolveSelector`). (D) a copy archived as blocked stays blocked (`preserveAttemptRecord` early return).

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. `completion_outcome` decides. In `attemptEvidenceClear` (residue-triage.ts), a finished attempt with stored evidence and no live attributed non-break problem is clear exactly when its `completion_outcome` is `passed` (today it is never clear). The blocked-without-evidence rule, the `carriesBreak` guard and the accepted-current check stay. An attempt with no outcome keeps today's behavior. `failure_evidence` is never deleted and no wording is matched. Reason: signpost 1a, one verdict; this also keeps halt-prose-match 3a. All seats agreed. Rejected 1b (stuck records never re-enter recheck, audit text lost) and 1c.
- 2a. Narrow. `passed` never skips a hard break recorded against the attempt, an unaccepted or voided-acceptance problem, or `hardBreakReplaced`'s timing and scope rules. Reason: signpost 3a. B, C and D converged (D withdrew 2b).
- 3a. Decision readers that test raw evidence read the same verdict instead: `unitsProvenComplete`'s own-record check (advance-phase.ts) and `stillWaiting` (recheck-completion.ts). Classifiers, selectors and retention stay on raw evidence: `isKilledRecord`, `replayKind`, `supersededWindows`, `isStaleLeftover`, `deleteBlueprintPhaseRecords`. Reason: one verdict for every verdict reader, with history kept (B, C); D's single-attempt manifest case is covered. Rejected 3b (erases history and replay classification) and 3c (leaves the manifest-phase block, D).
- 4a. Preserved copies are unchanged. Reason: the copy is append-only, and recheck passes only live records, which `hardBreakReplaced` already collects. Standing dissent (D): a blocked copy can resurface if a later dispatch reuses the window key.
- 7a. No migration or command: rerunning `advance-phase` on a stored record (passed outcome, stale evidence) closes the phase.
- Out of scope: a recheck-passed killed attempt replacing its own NO_LOG break (a separate widening, B, C, D).

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md), A's, 2026-11-05, restating 1a and 3a with no new mechanism:
- 1a (B, C, D): `attemptEvidenceClear` gains no `completed_at` test, because `dispatchClear` and `recordExcusedByAcceptance` pass views without it. `finalizeDispatch` writes the outcome with `completed_at`, and `candidateClear` and `hardBreakReplaced` keep the finished checks.
- 3a `unitsProvenComplete` (C): its own-record line becomes `if (entry.record.failure_evidence !== undefined && !recordExcusedByAcceptance(state, entry.record, entry.key, fresh) && !recordSupersededByRerun(entry, records, state, fresh)) return false;`, so a blocked record without evidence keeps today's unit-proof path and the passed verdict comes from the hub.
- 3a `stillWaiting` (B, C): a sibling record waits when `record.completed_at === undefined || (record.failure_evidence !== undefined && !attemptEvidenceClear(state, { key, log_path: record.log_path, opened_at: record.opened_at, failure_evidence: record.failure_evidence, completion_outcome: record.completion_outcome }, readResidueFreshness()))`, with freshness read once before the loop so its verdict matches advance-phase.
- (D) the rechecked record itself is never listed (`exceptKey`); the change shows on a later recheck of a sibling attempt. `unitsProvenComplete` is reached through `supersededWindows` in `triageRefusals`.
