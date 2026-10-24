# What counts as the current entry's phase

## Question

Q1. When the disposition check decides whether an acceptance is judged against the current entry time, which phases count as "in the current entry": the snapshot's single phase name, or every phase of the current slot (cohort siblings included)? And what happens when the slot cannot be derived?

### Carries

- [fix-location](fix-location.md) Taken: phase-aware freshness inside `residueDisposition`.

## Findings

- Snapshot carries one phase name (phase-actor.ts:91-93). Cohort siblings linked by `parallel_with` share one slot and one entry (phase-actor.ts:574-606); `getSlotForPhaseIndex` at phase-actor.ts:607. `readEffectivePhaseSnapshot` already returns the snapshot and phase resolution in one read (phase-actor.ts:508-531), and `readResidueFreshness` already calls it. (B,C)
- Name-only fails re-entry: a re-entered cohort sibling not named by the snapshot would keep its old-entry acceptance. (A; C withdrew name-only in rebuttal X1; B rebuttal 2 agrees)
- Fallback: `kind: 'snapshot'` returns regardless of resolution status (phase-actor.ts:530). When the slot cannot be derived cleanly (resolution not resolved, `currentPhaseIndex` null, or the indexed phase name differs from `snapshot.phase`), an empty set would fail open and honor every old acceptance, including on real re-entry. (C X1)
- A cohort member closing while siblings run (advance-phase.ts:874-884) records completion with no phase rewrite, so it stays in the slot set and keeps strict comparison. (B rebuttal 2)
- Blueprint-plus-phase identity: problems carry no blueprint field; out of proportion; same-name phase in another walk stays today's behavior. Named residual risk. (C)

## Taken

A's pick under autopilot, 2026-10-21: 1a, the current slot's phase-name set, derived from the effective phase resolution and `computePhaseSlots`/`getSlotForPhaseIndex` at the same read `readResidueFreshness` already makes. When the slot cannot be derived cleanly, freshness keeps today's time-only void for every problem (fail closed), never an empty set.

Reason: it is the only option that keeps the re-entry void correct for cohorts, uses existing helpers and adds no state.

Rejected: 1b snapshot name only (A,B,C: breaks cohort re-entry); blueprint plus phase (C: state-shape change out of proportion; recorded as residual risk).

Standing dissent: none.
