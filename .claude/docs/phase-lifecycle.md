# Phase Lifecycle

## Core Flow

```text
phase starts
  -> skill runs
  -> log is written
  -> deterministic deliverable verification runs
  -> shared outputs promote when required
  -> checkpoint gate or auto-advance
```

## What Always Happens

For non-manual, non-internal skill phases:
- the execution log is tracked
- deterministic deliverable verification runs
- progression is blocked if those checks fail

## What Is Explicit Now

Deeper verification is no longer implied by phase metadata. If a blueprint needs semantic or fidelity checks, it inserts a separate `test-verify` phase right after the work phase that produced the risky output.

Common placements:
- after content writing
- after content extraction
- after component build
- after every design-prefixed phase
  - `design-create-mockup` uses `test-verify/verify/mockup-content-coverage` as the first adjacent verifier.
- after rendered page assembly for rendered body coverage and image-slot resolution (dispatches `test-verify`'s `verify/render-coverage` and `verify/image-coverage`)
- after rendered page assembly when component map declares plugin-dependent classes (dispatches `test-verify`'s `verify/css-output-coverage`)

## Checkpoints

If a phase has `checkpoint: true`, the orchestrator sets `checkpoint_gate` after the phase work and any adjacent verification phases that belong before user review. `approval_required: true` on a checkpoint phase makes it approval-only: `CHECKPOINT OVERRIDE: SKIP` is refused. The operator approves in words and the orchestrator records the approval by running `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`; the script resolves the gate or refuses with one line naming the reason. A checkpoint phase may declare `approval_skill` naming the skill that owns approval; the generic approve script or `CHECKPOINT OVERRIDE: SKIP` on such a phase is refused naming that skill and printing its runnable approve command.
