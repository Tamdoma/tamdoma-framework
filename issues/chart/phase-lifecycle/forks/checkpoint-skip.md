# Checkpoint skip

## Question
Q1. Does SKIP waive the checkpoint review and advance the phase, or only allow work while staying at the checkpoint?
Q2. Is recovering next-phase work already completed under a stuck SKIP part of this change?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- [phase-outcomes](../../phase-outcomes/INTAKE.md) cites the same handler at an older line

## Findings
- `handleCheckpointOverride` sets override only and says "Next phase may proceed" `.claude/hooks/userprompt/userprompt-controls.ts:204-219`; `hook-state-checkpoint.ts:450-456` (A,B).
- Admission accepts the override `enforcement/rules/checkpoint-gate.ts:69-71`; completion requires a dispatch after phase entry `posttool-core.ts:346-356`, so credit is lost (A,B).
- `advance-phase.ts:758` refuses checkpoint phases, no sanctioned recovery (A).
- B recommends an explicit skip transition through the approval progression writer with a distinct skipped outcome, never recorded as approval; recovery accepts only dispatch-bound evidence, never file existence, never rerunning paid pulls (B).
- Round 2026-10-12: notes [A](../slots/checkpoint-skip-A.md), [B](../slots/checkpoint-skip-B.md), [merged](../slots/checkpoint-skip-merged.md), [B rebuttal](../slots/checkpoint-skip-rebuttal-B.md). Full agreement (A,B). SKIP advances once, recorded `skipped`, keeps STOP and the deliverable refusals. Forward fix only. A skip never authorizes approval-only actions (`backlink-portfolio-audit.md:132-136,190-193`). Stale or missing gate or STOP refuses. Docs calling checkpoints non-skippable (`interaction-checkpoints.md:15,32-40`) get aligned.

## Taken
Operator 2026-10-12: "1a | 2a | 3a" (after a plain walkthrough of where SKIP lives and the bug).
1. 1a: `CHECKPOINT OVERRIDE: SKIP` advances the current phase once through approval's checked transition (gate bound to blueprint, phase, entry; clear gate, advance, arm the next manual gate). A durable `skipped` record outlives the gate and is never recorded as approval. Approve's deliverable and intake refusals and STOP still apply. Success is reported only after the transition. A completed worker's step commit uses the frozen list from step-commit-ownership. Binding: SKIP with a stale or missing gate, or while stopped, refuses and changes nothing. A replayed SKIP never resolves a newly armed gate. Docs calling checkpoints non-skippable (`interaction-checkpoints.md:15,32-40`) are aligned to the explicit operator waiver.
2. 2a: forward fix only. No adoption of old runs, no backdating, no manual advance, no paid rerun. Recovering old runs, if wanted, is a separate chart using the operator's retained records.
3. 3a: a skipped review never authorizes approval-only actions such as backlink curated promotion (`backlink-portfolio-audit.md:132-136,190-193`).

Leaf review, operator 2026-10-12: "1a | 2a" (question 2a, after B's leaf review F5 showed the approval-only check is worker prose and approval leaves no lasting record). SKIP is refused at a checkpoint its blueprint marks approval required, with a reason naming approve or stop. `backlink-review` gets the mark. Rejected: skip then refuse promote (moves the stall one phase later), prose-only check.

Leaf review, operator 2026-10-12: "1a" (after B's final check G1). Replay narrowed: UserPromptSubmit carries no prompt identity, so one SKIP resolves only the gate live when it arrives and the override flag is deleted. A later SKIP at the next gate is a new command. Rejected: a per-checkpoint code typed with SKIP. Ordering (F1): skip-advances-phase is blocked by step-commit-baseline, whose commit entry it calls.
