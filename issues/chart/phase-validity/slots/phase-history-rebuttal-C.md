# Rebuttal, slot C: phase-history

Disagreement only. Source read at HEAD 4561e7959c, 2026-10-29.

## R1. Q2 cohort identity: the merged notes follow B against the evidence

Merged line: "Closed identity: B: from the effective walk plus `cohort_tracker.completed` (a completed cohort member is closed while siblings stay open). C: outside `currentSlotPhases`. A follows B."

Wrong test. History by reading is justified where a rerun is illegal, which is the #492 trap. A completed cohort member's rerun is still legal: no admission or enforcement rule reads `cohort_tracker` (grep over `.claude/hooks/infrastructure/enforcement/` and `.claude/hooks/pretool/`, 2026-10-29, no hits), so phase admission still sees a phase in the current slot assigned to its skill. The tracker is progression bookkeeping only. It is deleted when all members complete (`hook-state-tracking.ts` `recordCohortPhaseCompletion`) and dropped or cleared on reconcile (`hook-state-checkpoint.ts`), so a blocking predicate built on it changes meaning when bookkeeping is rebuilt. Sibling phases in the same slot also still run against the member's artifacts, which is exactly when a voided acceptance should still block, because the legal fix (rerun) exists. The merged notes then use "closed" two ways: tracker completion for Q2 reading, slot leave for Q3 deletion in `deleteBlueprintPhaseRecords`. One predicate should serve both.

Line I would write: "Closed identity (C): a phase is open while it sits in the current slot of the effective walk, cohort completion included. That is the same boundary that makes a rerun legal and the same boundary Q3 deletes on."

## R2. Q2 late findings: settled with mechanisms that do not exist yet

Merged line: "Late findings for a closed phase (C's question): hook-budget's gate-runner refuses a missing live record, and close deletes the phase's records, so none arise (A)."

Unsupported today. There is no gate-runner in live source (grep for `gate-runner`/`gateRunner` under `.claude/hooks` and `.claude/workflow`, 2026-10-29, no hits). It is an unbuilt leaf, `issues/open/hook-budget/gate-runs-outside-hooks/`. And close does not delete the phase's records today: `deleteBlueprintPhaseRecords` preserves them into `attempt_records`. Deletion is this chart's own Q3 pick, also unlanded. Two future mechanisms cannot close a present question.

Line I would write: "Late findings for a closed phase stay open. They close only if the hook-budget gate-runner leaf lands with a missing-live-record refusal and Q3 deletion lands. Record as a dependency on both, not as settled."

## R3. Q3 readers: B's post-close reading of the two diagnostic readers is against the call order

Merged line: "`dispatchOutcome` (C: runs before advance), `record-design-step` (C: after each returned dispatch, in phase). B reads the last two as post-close." Recorded as an open slot difference, and B's cold file rests on it ("read only by historical CLI readers (live-replay outcome, design-step elapsed time)").

The source settles the replay half. In `run-satellite-live-replay.ts` the batch flow runs `runBatchRecovery`, filters unresolved jobs through `dispatchOutcome`, and only then calls `advanceChecked` for that phase (the sequence ending at the `--manifest` advance). `dispatchOutcome` reads attempts to decide retries inside the open phase. It is not a post-close historical reader. With that gone, the cold file's named justification is one optional elapsed-time field in `record-design-step.ts`, which already defaults to null when no attempt matches.

Line I would write: "Readers need attempts only while the phase is open, `dispatchOutcome` included (recovery and unresolved filtering run before `advanceChecked`). The cold file has no post-close reader left except an optional elapsed-time lookup that already tolerates absence."

## R4. Q3 pick: scope and TTL wording attributed to (A,C) that I did not write

Merged line: "Pick (A,C): drop on leave inside `deleteBlueprintPhaseRecords` ... with its attempt records, triage problems, acceptances, pending findings, hard-break facts and gate runs. Attempt records with no blueprint phase take the existing one-hour TTL."

My deletion set was attempt records, triage problems, hard-break facts and residue acceptances. Pending findings (`pending_verification_gates`) and gate runs are A's addition, tagged to me. They may belong in the leaf, but they are separate state with separate readers (`pendingRefusals`, `uncoveredRequiredGates`) and should carry A's tag and their own check. The TTL half also misstates the mechanism: today the one-hour horizon prunes `skill_dispatches` into `attempt_records` and nothing ever deletes from `attempt_records` (`hook-state-tracking.ts` `preserveAttemptRecord`, `pruneSkillDispatches`). "Take the existing TTL" reads as current behavior. My line was to apply that horizon to `attempt_records` itself in the prune pass, which is a code change the leaf must name.

Line I would write: "Pick (A,C): drop on leave the phase's attempt records, triage problems, hard-break facts and acceptances; (A) also its pending findings and gate runs. Attempt records with no blueprint phase are deleted by applying the existing one-hour horizon to `attempt_records` in the prune pass, which today only moves records into it."

## R5. Q1 pitfalls: wrong C citation

Merged line: "Pitfalls: real execution breaks must still refuse close (B R2); refusal stays visible in the ledger (B R3, C P3)."

My P3 was that tests assert the recording exists and must be updated to assert the ledger line and no break. Ledger visibility was an evidence point in my notes (`hook-logger.ts` `pushBlock` appends to the block ledger), not P3. As merged, my test pitfall disappears and a citation points at text that does not say what the merged line says.

Line I would write: "Pitfalls: real execution breaks must still refuse close (B R2); refusal stays visible in the ledger (B R3; C, evidence); tests asserting the recording are updated to assert the ledger line and no break (C P3)."
