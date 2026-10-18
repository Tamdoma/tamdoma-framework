# Retry ownership

## Question
Q1: A batch worker wrote its declared pages, its completion ended blocked, and a retry of the same handoff then completed verified. Who owns those pages so they commit (#293)? Today blocked completions never freeze their outputs, and the retry's baseline counts the predecessor's pages as untracked, so they are dropped or held and never committed.

### Carries
- Lock, new-rules-pilot: a failed record blocks close until a later same-skill dispatch supersedes it (`advance-phase.ts` `recordSuperseded`).
- Pages a blocked attempt wrote are unverified. Only a verified completion may make them commit candidates.
- Related: [terminal-evidence](terminal-evidence.md).

## Findings
See [INTAKE.md](../INTAKE.md) `## Agent findings`, re-grounded at `e5c0d452d`.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md). This is B's proposal, and A agrees.

1. A verified retry of the same handoff owns the pages its blocked predecessor wrote, but only pages whose admission bytes match the predecessor's terminal snapshot and that the retry's accepted evidence covers (B, A agrees).
   1. The blocked attempt keeps its admission baseline and a terminal output snapshot. The snapshot survives same-key replacement, which drops it today (`hook-state-tracking.ts:219`) (B).
   2. Retry verification freezes the transferred paths with its own outputs, and the commit-time drift check stays (B).
   3. Pages that were dirty before the predecessor, unmatched hashes, ambiguous overlaps and older records without a snapshot stay held. The hold names the missing proof (B).
   4. Unrelated holds are not suppressed (`step-commit.ts:233`, `:253`) (B).
2. The terminal snapshot is taken only at a terminal stop under [terminal-evidence](terminal-evidence.md) Q1. No ownership moves from a suspended stop (A,B, B X3: "Do not transfer retry ownership from either premature p6 stop"). So this leaf is blocked by fork-terminal-stop.
3. Rejected (A,B): carrying the old baseline forward, clearing untracked holds, adopting a whole directory, committing blocked outputs and supersession as file provenance.

Dissent: none open. No external operation, so no probe.

Leaf review amendments, 2026-10-17, from [B's leaf review](../slots/leaf-review-B.md), each adopted by A after checking the cited lines:
- R1 (B LR7): The snapshot carries the predecessor's work identity, fixed at its admission: skill, handoff path, workspace walk, blueprint phase and phase entry time, plus the unit for unit-scoped phases. A retry transfers only when its own identity is equal, so a reused handoff path in another phase entry transfers nothing. Today's `AttemptRecord` holds none of these (`hook-state-core.ts:409-418`) and its units are re-read from the mutable handoff (`hook-state-tracking.ts:228-232`), so this leaf adds them.
- R2 (B LR8): Each transferred page is authorized by the retry's verified completion covering the work item whose `output_path` is that page (`resolveStepOutputs` in `step-baseline.ts`). A declared, hash-matching page whose work item the retry's verified result does not cover stays held.
