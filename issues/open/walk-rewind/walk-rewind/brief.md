# Brief: walk-rewind

## What

A new `.claude/workflow/scripts/rewind-phase.ts --to <phase>` moves the active walk back to an earlier phase of the same blueprint under `withProgression`. It keeps the blueprint, `selected_extension_ids` and bindings, stamps a fresh `phase_entered_at`, prunes dispatch records at and after the target, and re-arms the checkpoints of the target and later phases. It refuses while a dispatch is unfinished or across an active frame. The `phase_reset` readers, `invoke-contract.md` Step 0a and the dangling "Full Phase Reset Protocol" link are deleted.

## Why

Seed #678. There is no supported way back to an earlier phase. `phase_reset` is read in `validate-phase-sequence.ts` and `invoke-contract.md` but nothing writes it, the protocol link in `interaction-checkpoints.md` points nowhere, and re-entering the blueprint from index 0 clears the selected extensions. Operators edit state by hand or leave the walk.

## Done-criteria

1. On a walk at a later phase, `rewind-phase.ts --to <earlier phase>` leaves the tuple at that phase with a fresh `phase_entered_at`, the same blueprint and the same `selected_extension_ids`, and a dispatch of that phase is then admitted as the current phase (#678).
2. After the rewind, phase records at and after the target are gone, earlier ones are kept, and the target phase's checkpoint stops again, including a manual checkpoint phase. (C)
3. After rewinding to a phase that had completed, a dispatch of the phase after it is refused until the target phase completes again. (B)
4. The rewind refuses, changing nothing, when a dispatch is unfinished, when the target is not an earlier phase of the active blueprint, and when the root sentinel holds an open `blueprint_call:` frame that this walk called. (C,D)
5. No hook or orchestrator document reads or names `phase_reset` or the Full Phase Reset Protocol, and `invoke-contract.md` has no Step 0a.
