# Design: passed-outcome-verdict

## Binding decisions, verbatim

From issues/chart/attempt-outcome-record/forks/outcome-verdict.md, Taken:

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

Signposts carried (issues/chart/attempt-outcome-record/forks/signposts.md, Taken): 1a one rule read by every decision reader, delete second derivations; 3a records decide, never widen what passes; 4a framework code and fixtures only, no client `.spec`; 7a a stuck record repairs on rerun of existing commands.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the defect is shown failing on the base first with seeded local hook state; proofs run the real recheck-completion and advance-phase decisions over seeded state; no external operation.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/residue-triage.ts` (`attemptEvidenceClear`);
- `.claude/workflow/scripts/advance-phase.ts` (`unitsProvenComplete` own-record check);
- `.claude/hooks/scripts/recheck-completion.ts` (`stillWaiting`, passing current phase freshness to the shared verdict);
- the existing residue-verdict, phase-advance-decision and recheck tests and their seeded states, where proof cases land.

Consumers of the changed state: `hardBreakReplaced`, `candidateClear`, `dispatchClear` and `recordExcusedByAcceptance` (all read `attemptEvidenceClear`); `supersededWindows` and `triageRefusals` (read `unitsProvenComplete`); advance-phase close and its refusal lines; recheck-completion's `reportVerified` waiting list and exit code.

Exclusions: `finalizeDispatch` and every writer of `failure_evidence`; `preserveAttemptRecord` and `attempt_records`; `isKilledRecord`, `replayKind`, `supersededWindows`, `isStaleLeftover`, `deleteBlueprintPhaseRecords`; client `.spec`.
