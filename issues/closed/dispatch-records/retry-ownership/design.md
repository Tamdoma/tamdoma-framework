# Design: retry-ownership

## Binding decisions, verbatim

### Retry ownership (Q1: A batch worker wrote its declared pages, its completion ended blocked, and a retry of the same handoff then completed verified. Who owns those pages so they commit?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../chart/dispatch-records/slots/forks-merged.md) and [B's rebuttal](../../../chart/dispatch-records/slots/forks-rebuttal-B.md). This is B's proposal, and A agrees.

1. A verified retry of the same handoff owns the pages its blocked predecessor wrote, but only pages whose admission bytes match the predecessor's terminal snapshot and that the retry's accepted evidence covers (B, A agrees).
   1. The blocked attempt keeps its admission baseline and a terminal output snapshot. The snapshot survives same-key replacement, which drops it today (`hook-state-tracking.ts:219`) (B).
   2. Retry verification freezes the transferred paths with its own outputs, and the commit-time drift check stays (B).
   3. Pages that were dirty before the predecessor, unmatched hashes, ambiguous overlaps and older records without a snapshot stay held. The hold names the missing proof (B).
   4. Unrelated holds are not suppressed (`step-commit.ts:233`, `:253`) (B).
2. The terminal snapshot is taken only at a terminal stop under [terminal-evidence](../../../chart/dispatch-records/forks/terminal-evidence.md) Q1. No ownership moves from a suspended stop (A,B, B X3: "Do not transfer retry ownership from either premature p6 stop"). So this leaf is blocked by fork-terminal-stop.
3. Rejected (A,B): carrying the old baseline forward, clearing untracked holds, adopting a whole directory, committing blocked outputs and supersession as file provenance.

Dissent: none open. No external operation, so no probe.

Leaf review amendments, 2026-10-17, from [B's leaf review](../../../chart/dispatch-records/slots/leaf-review-B.md), each adopted by A after checking the cited lines:
- R1 (B LR7): The snapshot carries the predecessor's work identity, fixed at its admission: skill, handoff path, workspace walk, blueprint phase and phase entry time, plus the unit for unit-scoped phases. A retry transfers only when its own identity is equal, so a reused handoff path in another phase entry transfers nothing. Today's `AttemptRecord` holds none of these (`hook-state-core.ts:409-418`) and its units are re-read from the mutable handoff (`hook-state-tracking.ts:228-232`), so this leaf adds them.
- R2 (B LR8): Each transferred page is authorized by the retry's verified completion covering the work item whose `output_path` is that page (`resolveStepOutputs` in `step-baseline.ts`). A declared, hash-matching page whose work item the retry's verified result does not cover stays held.

### Terminal evidence
Excluded: owned by the sibling leaves fork-terminal-stop and completion-replay.

### Never-started dispatch
Excluded: owned by the sibling leaf denied-dispatch.

### Typed skill entry
Excluded: owned by the sibling leaf typed-entry-refusal.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs the real completion, step-commit and phase-close code on a temporary git repo and temporary state files, extending the existing step-baseline, step-commit and phase-advance tests. No new runner.
- A blocked completion is produced through the real completer (an unverified effort result or a failed run), not by writing the blocked verdict into state by hand.
- No auth, secret, browser or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/hooks/infrastructure/step-baseline.ts` (`captureStepBaseline`, `classifyFrozen`, `commitSourcesFor`), `.claude/hooks/infrastructure/step-commit.ts` (`freezeStepOutputs`, `commitStepOutputs` and its hold output), the blocked branch and `commitVerifiedStepOutputs` in `.claude/hooks/posttool/skill-completion.ts`, the attempt record and same-key replacement in `.claude/hooks/infrastructure/hook-state-tracking.ts` (`preserveAttemptRecord` and the replacement around it), the record types in `.claude/hooks/infrastructure/hook-state-core.ts`, the phase-close commit in `.claude/workflow/scripts/advance-phase.ts`, and their existing tests.

Literal interfaces: none new. Hold reasons stay one line per path in the existing hold output.

States and their consumers:
- Terminal output snapshot on a blocked attempt: per declared output path, its bytes hash at the terminal stop, with the attempt's work identity fixed at admission (skill, handoff path, workspace walk, blueprint phase and phase entry time, plus the unit for unit-scoped phases). Kept in the attempt record across same-key replacement. Consumer: the retry's verification, which transfers only when its own work identity is equal (A,B).
- Authorization per page: the retry's verified completion covering the work item whose `output_path` is that page (A,B).
- Transferred path: a predecessor page the retry owns, frozen with the retry's outputs. Consumers: the retry's step commit and the phase-close commit, with the existing drift check.
- Hold with missing proof: dirty before the predecessor, hash mismatch, overlap, outside the retry's declared outputs, or no snapshot. Consumer: the operator through the existing hold output.

Exclusions: when a stop is terminal belongs to fork-terminal-stop. No change to supersession (`recordSuperseded`), to what blocks phase close, or to commits of non-blocked completions. Blocked outputs are never committed on their own.

Dependencies: blocked by fork-terminal-stop. It consumes the terminal stop, the only stop that reaches the completer, as the point where a blocked attempt takes its terminal output snapshot.

Open for the plan:
- Where the retry reads its verified work-item coverage, and whether the work identity reader of walk-resume/residue-verdicts is on main to reuse. No dependency either way.
- Whether the snapshot reuses `sha256Artifact` in `step-baseline.ts`.
