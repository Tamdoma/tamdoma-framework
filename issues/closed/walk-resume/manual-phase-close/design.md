# Design: manual-phase-close

## Binding decisions, verbatim

### Phase zero (Q1: How does a fresh walk get past phase 0 project-init?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Q1: keep project-init and set `checkpoint: true` in the four blueprints, so it closes on the operator's approval (A, B conceded R1). Entry arms a manual checkpoint (`hook-state-checkpoint.ts:839`) and approval advances without a dispatch (`:356`, `:390`). Phase 0 prose drops only commands proven to run before entry, and its business-input setup stays (B's E9).
   Rejected: deleting the phase (index shift, setup move, parked-walk migration) and a nominal dispatch record (A,B).
2. Q2: one blueprint check that every `skill: manual` phase has `checkpoint: true`, so every manual phase has one close path. It also flips `fixture-setup`, `pr-final-review`, `consumption-finalize` and the three `seo-audit-call` phases (A).
   1. Each kind is proven, not assumed from the flag: fresh entry, a terminal phase finishing the walk, and a cross-workspace call where the parent presents the caller's approval only after the callee's final step commit, plus the runbook's decline and abort paths (B R3, `blueprint-call.md` Drive and Abort rules).
   2. Walks already parked at project-init are repaired by the [phase-reconcile](phase-reconcile.md) operation, which arms the missing gate (B R2).
   Rejected: no check, because the next blueprint would ship the same trap. Rejected: a position or prose allowlist (B).

### Residue verdicts
Excluded: owned by the sibling leaf residue-verdicts.

### Phase reconcile
Excluded: owned by the sibling leaf phase-reconcile.

### Gate inputs
Excluded: owned by the sibling leaf gate-input-sources.

### Forked decisions
Excluded: owned by the sibling leaf forked-decisions.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs through the existing checkpoint and blueprint tests with temporary workspace state and the real shipped blueprint files. The blueprint check reads the blueprint folder, never a copied list.
- Criterion 7 uses the shipped extension registry and the existing extension tests (`validate-phase-sequence.test.ts`, `inject-context.test.ts`). (A,B)
- Criterion 5 uses two temporary workspaces in one test, which the existing workspace helpers set up. No new runner.
- No auth, secrets, browser or outside call is involved.

## Leaf architecture
Owned surfaces: the seven blueprint files under `.claude/workspaces/` that hold the ten phases named in the brief, `.claude/workflow/orchestrator/blueprint-call.md` (Drive Rule steps 2 and 8, Abort Rule), and the existing blueprint tests under `.claude/hooks/tests/`.

Literal interfaces: blueprint phase fields keep their names. `checkpoint approve` stays the approval path.

States and preconditions this leaf changes:
- Entry arms a manual checkpoint (`hook-state-checkpoint.ts:839`) and approval advances without a dispatch (`:356`, `:390`). Checkpoint advance (`:412`) and completion (`posttool-core.ts:472`) arm the next manual checkpoint. These paths are used as they are.
- The caller's gate is armed on arrival at `seo-audit-call`, before the excursion (`hook-state-checkpoint.ts:415`). The callee runs in the seo workspace, whose hook state is separate (`workspace-activation.md:49`, `:63`), so the caller's gate survives. The parent presents the approval only after the callee's final step commit (`blueprint-call.md` Drive Rule steps 7 and 8).
- Decline and abort use the existing operator skip control, `CHECKPOINT OVERRIDE: SKIP` (`userprompt-controls.ts:204-240`), which resolves the live gate with a skipped outcome and advances. A recorded `skipped_phases` entry alone does not pass an armed gate (`checkpoint-gate.ts:166`), so Drive Rule step 2 and the Abort Rule tell the operator to give the skip on the caller's `seo-audit-call` gate, and the runbook keeps recording `skipped_phases` on the next caller handoff. A decline at `seo-audit-offer` takes two operator answers, the offer's and the call's. (A,B)
- Phase 0 prose: the plan removes only commands it shows run before entry (`admin-project-init`, `admin-activate-workspace`, `admin-select-blueprint`) and keeps the business-input setup (`advertising-landing-page.md:415-443`).

Exclusions: no phase is deleted or renamed, so no index moves. No change to checkpoint machinery. Walks already parked at project-init are repaired by sibling leaf phase-reconcile. `seo-fix-call`, which calls a blueprint in its own workspace, is outside this leaf (chart Off route).

Dependencies: none.
