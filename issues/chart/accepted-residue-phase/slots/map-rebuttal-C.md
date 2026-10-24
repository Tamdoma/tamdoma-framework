# Rebuttal: accepted-residue-phase opening map (slot C)

Disagreements only. All evidence inspected 2026-10-21.

## X1 Cohort identity: my snapshot-name option should be dropped, not kept as a live option

Merged F-identity keeps "snapshot phase name only" (my map-C position) beside A's slot set. A's weakness note is correct and fatal to my option: the snapshot carries one phase name (better-than-training, `.claude/hooks/infrastructure/phase-actor.ts:91-93`), while a cohort slot groups `parallel_with` siblings under one entry (better-than-training, `.claude/hooks/infrastructure/phase-actor.ts:574-606`). On re-entry of the slot, a problem from the sibling the snapshot does not name would read as foreign-phase and keep its old-entry acceptance. That silently breaks the re-entry void everyone agrees must stay.

The slot set is available at the same read site for no new state: `readEffectivePhaseSnapshot` already returns snapshot plus phase resolution in one result (better-than-training, `.claude/hooks/infrastructure/phase-actor.ts:139-150,508-531`), and `readResidueFreshness` already calls it (better-than-training, `.claude/hooks/infrastructure/residue-triage.ts:82-85`). Freshness should carry the current slot's phase-name set via `computePhaseSlots` + `getSlotForPhaseIndex` (better-than-training, `.claude/hooks/infrastructure/phase-actor.ts:574-614`).

One qualification merged F-identity misses: when the slot cannot be derived cleanly (resolution not `resolved`, `currentPhaseIndex` null, or `phases[currentPhaseIndex].name !== snapshot.phase`), freshness must fall back to today's time-only void, not to an empty set. An empty set fails open and honors every old acceptance, including on genuine re-entry. The snapshot/result split makes this a real branch, since `kind: 'snapshot'` is returned regardless of resolution status (better-than-training, `.claude/hooks/infrastructure/phase-actor.ts:530`).

## X2 Operator lock: the quoted sentences are not operator words

Merged "Operator lock found (C), verified by A" attributes "a changed artifact or re-entry voids it" and "acceptance is never recorded as retirement" to "operator 2026-10-06". The operator's quoted words in that file are only the `1a | 2 ... | 3a` answer (better-than-training, `issues/chart/phase-outcomes/forks/accepted-residue.md:23`). The quoted lock sentences are recorded binding decisions derived from consultant findings B F3 and T5 (better-than-training, `issues/chart/phase-outcomes/forks/accepted-residue.md:28,35-36`, first stated as B's binding at `:16`). My own map-C overstated this as operator tier; the correct tier is a recorded Taken fork decision.

Consequence: the sentences still bind as a taken fork until re-opened with a reason, but slot A should not record B's retire-on-close as overturning a direct operator instruction. It would re-open a consultant-derived binding from the phase-outcomes chart. That is a smaller step than merged F-fix and F-revival claim, and it should be weighed as such.

## X3 "Re-entry" in the lock does not by itself settle the phase-aware reading

Merged uses the lock as if "re-entry" plainly means re-entry of the accepted phase, which is the reading my map-C argued for. The source does not define it: the same sentence says acceptance "rechecks walk, entry, attempt, requirements and artifacts" (better-than-training, `issues/chart/phase-outcomes/forks/accepted-residue.md:35`), which also supports today's implemented reading that any new entry voids. The lock therefore does not pick phase-aware freshness over retire-on-close on its own.

What does pick it is this chart's destination evidence: "An acceptance that let the phase close should keep that phase's checker problem out of later phases' dispatch gates" (reporter expectation handed by the operator, `issues/chart/accepted-residue-phase/INTAKE.md:57-59`), plus Q1-1a "accepted residue is its own terminal outcome" (better-than-training, `issues/chart/phase-outcomes/forks/accepted-residue.md:29`). Slot A should record "re-entry means re-entry of the problem's own phase or slot" as this chart's decision with those grounds, not as a meaning the 2026-10-06 text already fixed. The changed-artifact half is explicit in the lock text and is not part of this disagreement.

## X4 B's retire-on-close cost is overstated: one shared write site, not three

Merged F-fix says retire-on-close "needs a write in every close path (C F6 lists three)". The three close paths all call one shared departed-phase cleanup function, `deleteBlueprintPhaseRecords` (better-than-training, defined `.claude/hooks/infrastructure/hook-state-checkpoint.ts:659-664`; production callers `.claude/hooks/infrastructure/hook-state-checkpoint.ts:403`, `.claude/hooks/posttool/posttool-core.ts:474`, `.claude/workflow/scripts/advance-phase.ts:892`). Retiring that phase's accepted problems inside that one function covers all three paths. My map-C F6/R1 framing missed the shared function.

Scope of this disagreement: cost only. It does not answer merged's separate objection that already-stalled walks need their own repair under B's option, since no future close of that phase will run the function for them.
