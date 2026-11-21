# Slot B rebuttal

Evidence for each objection is better-than-training, from source inspected on framework main at `4e5832fe2c` on 2026-11-20.

## Fork deliverable-excuse

**F1. The same window can hold two attempts in one phase entry.** O2 assumes phase-entry freshness also proves attempt freshness. In `.claude/hooks/infrastructure/hook-state-tracking.ts:openDeclaredOutputWindow`, a completed record at the same handoff path can be preserved and replaced with a new `opened_at`. In `.claude/hooks/infrastructure/deliverable-verification.ts:deliverableFindingId`, both attempts still produce the same ID for a failed path. `recordDeliverableOutcome` supplies no artifact binding, and `.claude/hooks/infrastructure/hook-state-core.ts:applyTriageProblems` preserves the answer for that ID. Under O2 the first attempt's acceptance can excuse the second attempt, or new placeholder bytes can inherit approval while still failing at the same path. Keep the stable finding ID if useful, but bind the answer to the observed attempt and evidence revision. Test an unchanged recheck, changed bytes that still fail, and replacement at the same path without leaving the phase. None needs a hash of the human-readable diagnostic.

**F2. Bare advance can attempt a phase commit.** `.claude/workflow/scripts/advance-phase.ts:decide` gathers frozen candidacy from completed records for its close. The missing step is `.claude/hooks/posttool/skill-completion.ts:commitVerifiedStepOutputs`, which freezes the dispatch before attempting its step commit. A test asserting that advance can never commit would reject legitimate frozen outputs. Assert that the printed recheck freezes and commits this dispatch's eligible file and performs its shared promotion.

## Fork left-walk-entry

**F3. Phase history cannot establish worker termination.** `.claude/hooks/posttool/posttool-core.ts:checkedProgression` can advance on a passing sibling. `.claude/hooks/posttool/lifecycle-posttool.ts:handleLifecyclePosttool` records handback, while `.claude/hooks/posttool/subagentstop-skill.ts:handleSubagentStop` separately judges live shells and child agents. D's O1 would erase the unfinished dispatch and admit the new walk even when the old shell can still write the same outputs. The existing mid-walk sweep demonstrates the exposure. Keep the entry guard and distinguish a left phase from an actual pass in `.claude/hooks/scripts/recheck-completion.ts:eligibility`. For a dead session, point to the existing proof-gated close only when a stored worker ID addresses the record. `.claude/workflow/scripts/stop-excluded-worker.ts:main` first performs that lookup, and `closeEndedSession` can refuse when lifecycle or filesystem evidence is missing. Recovery for Sun specifically remains unverified.

**F4. A TypeScript cast cannot supply a receipt timestamp.** `.claude/hooks/infrastructure/walk-receipt.ts:buildWalkReceipt` projects `record.completed_at as number`. For an unfinished record its runtime value is undefined. `.claude/hooks/infrastructure/hook-state-checkpoint.ts:enterBlueprintChecked` serializes it with `JSON.stringify`, which omits that property. O1 would change the on-disk receipt contract as well as the entry filter. A truthful timestamped receipt cannot be obtained by widening the type.

**F5. “Only after a completed walk” overstates the sweep's guarantee.** `.claude/hooks/infrastructure/hook-state-checkpoint.ts:deleteBlueprintPhaseRecords` sweeps parseable handoffs matching the departing blueprint and a phase in its effective sequence outside the retained slot. `enterBlueprintChecked` checks every parseable blueprint handoff regardless of those limits. For example, an unfinished row naming another blueprint survives this sweep but can refuse entry mid-walk. A phase name shared by two blueprints is insufficient to classify that other record as history. The final-step explanation fits Sun's report without making it an invariant for every refusal.

## Fork phase-writer

**F6. Unmodified helper reuse would replace one data-loss case with another.** In `.claude/hooks/infrastructure/hook-state-checkpoint.ts:upsertProgressionField`, replacing a field turns on continuation skipping. A subsequent legal root line such as `audit-status: ready` fails its restricted key regex and is dropped. Use a scalar replacement confined to the exact column-zero field inside `rewriteFrontmatter` for `advanceFromChecked` and `rewindChecked`, or make the existing helper distinguish scalar replacement from collection replacement. Verify both keys with a quoted or hyphenated sibling and a comment immediately following each. Testing nested keys alone lets the new corruption pass.

## Split

None.

## Recorded only

None.

## Where slots differ

1. Identity is F1.
2. Left-phase entry is F3–F5.
3. Scalar replacement is F6.
