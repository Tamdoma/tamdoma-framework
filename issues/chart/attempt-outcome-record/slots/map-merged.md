# Merged map: attempt-outcome-record (#563)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (A,B,C,D)

- Stocks: the dispatch record (`skill_dispatches`) and its append-only copy (`attempt_records`), each with two verdict fields, `completion_outcome` and `failure_evidence`; hard-break facts and triage problems.
- Flows: the completer writes `failure_evidence` (`recordDispatchFailure`), then `finalizeDispatch` stamps `completion_outcome`. A recheck replay can stamp `passed` but never deletes the evidence (A,C,D). (D) recheck also deletes the `unknown` gate problem (`consumeGateRunSideEffects`), so the evidence has no problem left to accept.
- Loop (A,B,C,D): one attempt's verdict is held in two fields that recheck updates unevenly. Readers test the stale text, so a passed attempt never replaces an execution break, and execution breaks are never acceptable. Recheck then refuses the passed record (`eligibility`), so the block is permanent.

## Q1 which field decides (agree)

- (B,C,D) `completion_outcome` decides a finished attempt; `failure_evidence` stays as diagnostic text, never cleared. Rejected by all: deleting evidence in `finalizeDispatch` on pass (stuck records never re-enter recheck, preserved copies stay stale, audit text lost); matching `GATE_UNRUN` wording (reopens halt-prose-match 3a).
- (C,D) no conflict with halt-prose-match 3a: nothing is cleared and no wording decides; the structured outcome a replay already wrote is read.
- (B,C,D) repair on rerun: the existing `advance-phase` close reads the stored record, no migration, no new command.

## Q2 how far does `passed` reach (differ)

- (D) one predicate, e.g. `attemptFailed`: outcome when present, else evidence; `attemptEvidenceClear` returns true at once on `passed`.
- (C) narrow: `passed` clears only when the attempt carries no live hard break recorded against itself and no live attributed non-break problem left unaccepted. Reason: the completer can stamp `passed` over same-run evidence excused by acceptance; if the acceptance later voids, that attempt must block again.
- (B) `passed` never skips replacement guards: completed after the break, same-window opened after it, cross-window scope match, and a later real break still blocks.
- Absent outcome (legacy records): (B,D) keep today's evidence-based behavior.

## Q3 which readers (differ)

- (C) fix inside `attemptEvidenceClear`, the hub for `candidateClear`, `hardBreakReplaced`, `dispatchClear`, `recordExcusedByAcceptance`; route any raw loop that still refuses through the hub.
- (D) route every raw `failure_evidence !== undefined` decision through the one predicate: advance-phase `isKilledRecord`, `unitsProvenComplete`, `checkManifestRule`, `checkGateRule`, `supersededWindows`, `isStaleLeftover`, `triageRefusals`, plain-close loop; recheck `stillWaiting`, `replayKind`; checkpoint `deleteBlueprintPhaseRecords`. (D) B2 fails a single-attempt GATE_UNRUN plus passing recheck in a manifest or gate phase.
- (B) classify each reader as decision, diagnostic or history first; change only decision readers. Checkpoint retention keeps failed history by evidence.

## Q4 preserved copies (D only)

- (D) `preserveAttemptRecord` returns early when the copy exists, so a copy archived as `blocked` stays `blocked` after recheck passes; update outcome and `completed_at` on re-finalize. (C) the reader fix covers copies through `AttemptView` either way.

## Pitfalls

- (C Q1) can `failure_evidence` be written after a `passed` stamp on the same attempt (`posttool-failure-skill.ts`)? If yes, reading `passed` could clear a real later failure.
- (C,D) killed runs: `isKilledRecord` reads the `killed run:` prefix whatever the outcome. (D) should a recheck-passed killed attempt replace its own NO_LOG execution break? Today replacement needs a candidate opened after the break.
- (B,C,D) no external operation; proof is seeded local state, recheck, then the advance close decision, plus a pre-stuck seed repaired by the close rerun alone.

## Where slots differ

- Q2 blind (D) versus narrow (C) versus guards kept (B).
- Q3 hub only (C) versus every decision reader through one predicate (D) versus classify first (B).
- Q4 preserved-copy update (D) versus reader covers it (C).
