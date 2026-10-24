# Slot B leaf review

**F1: Missing consumer and incorrect consumer route in the design.** Draft `phase-aware-acceptance/design.md:40` groups checkpoint approval, effort reconciliation and intake validation as consumers through `problemBlocking`/`readBlockingProblems`. Checkpoint approval actually passes the changed freshness context through `deliverableRefusal` into `openDeliverableProblems`, which is absent from the consumer list. The other grouped functions also call `residueDisposition` directly. This matters because deliverable verification's acceptance filter inherits the changed cross-phase precondition.

Evidence, inspected 2026-10-21: `.claude/hooks/userprompt/userprompt-controls.ts:105-109` and `:123`; `.claude/hooks/infrastructure/deliverable-verification.ts:547-562`; `.claude/hooks/scripts/effort-evidence-reconcile.ts:166-189`; `.claude/hooks/validation/validate-photo-intake.ts:231-235`; `.claude/hooks/validation/validate-video-intake.ts:326-330`. Contract rule: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md:248` requires each affected consumer's file and function plus a decision or an explicit planning question.

Exact correction: replace the grouped consumer bullet with these routes, retaining the existing open question about reliance on cross-phase voiding:

- `effort-evidence-reconcile.ts` / `reconcileBlocked`: reads freshness and calls `residueDisposition` directly.
- `userprompt-controls.ts` / `deliverableRefusal` → `deliverable-verification.ts` / `openDeliverableProblems`: passes freshness into the deliverable acceptance filter. `Open for the plan:` confirm checkpoint approval should inherit the phase-aware verdict while its phase, skill and dispatch filters remain unchanged.
- `validate-photo-intake.ts` / `evaluatePhotoIntakeGate` and `validate-video-intake.ts` / `evaluateVideoIntakeGate`: read freshness and call `residueDisposition` directly.
- `record-residue-acceptance.ts` / `main` (`--print-report`): uses `problemBlocking` with the freshness context.

No additional production ownership is required for this correction.
