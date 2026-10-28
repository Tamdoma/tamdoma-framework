# Brief: unrun-checkpoint-skip

## What

`CHECKPOINT OVERRIDE: SKIP` with no live checkpoint gate resolves the current effective phase under the existing lock: when it is a `checkpoint: true` phase with a phase entry time, the same checked skip transition runs on a transient target bound to that phase entry, recording a `skipped` outcome and advancing once. Nothing is persisted as awaiting approval. Approval with no gate stays refused, and a present gate keeps its refusals.

## Why

A checkpoint phase whose skill cannot run (Lens not set up, `lens-client-review`) never arms a gate, so SKIP is refused "no live checkpoint gate to skip" and the walk is stuck with no sanctioned way past (#430). The checked transition already enforces phase match, entry time and `approval_required`.

## Done-criteria

1. On a `checkpoint: true` phase whose skill never ran, `CHECKPOINT OVERRIDE: SKIP` advances the phase once, records a `skipped` outcome bound to that phase entry, and arms the next phase's manual gate when the next phase is a manual checkpoint.
2. With no live gate, SKIP is refused with a reason and no state change when the current phase is `approval_required`, is not a checkpoint phase, has no phase entry time, or the effective phase selection is invalid.
3. Approval with no live gate neither advances the phase nor arms a gate.
4. A present gate still refuses SKIP when it is stopped or was armed under a different phase entry.
5. The checkpoint control docs state that SKIP also applies to a checkpoint phase whose skill never ran.
