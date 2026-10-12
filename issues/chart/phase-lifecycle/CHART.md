# Chart: phase-lifecycle

## Destination
Workflow phases advance truthfully: shared promotion completes under the `.spec` ignore policy, a step commit holds only that step's changes, a host reminder does not fail fork context delivery, and CHECKPOINT OVERRIDE: SKIP moves the phase it says it moves.

Route: lifecycle (debate no)

## Forks taken
- [Step commit ownership](forks/step-commit-ownership.md): 1a dispatch-start baseline, commit list frozen at completion; 2a hold skips unproven files, progression unchanged (2026-10-12).
- [Promotion and ignored state](forks/promotion-ignored-state.md): 1a filesystem-only promotion, `.gitignore` unchanged; 2a record-before-move, finished by a one-step recheck that never reruns the worker; 3a complete legacy promotions accepted (2026-10-12).
- [Checkpoint skip](forks/checkpoint-skip.md): 1a SKIP advances once, recorded skipped; 2a forward only; 3a skip never counts as approval and is refused at approval-required checkpoints; one SKIP resolves only the live gate (2026-10-12).
- [Manual checkpoint residual](forks/manual-checkpoint-residual.md): 1a off route until records or a recurrence (2026-10-12).

## Open forks
None.

## Fog
None.

## Off route
- #223 earlier manual `seo-review` stall: cause unresolved, no records on this host; reopens with M1-M4 records or a recurrence (operator 1a, 2026-10-12).
- #223 regression-of-#30 claim: #30 is not in this repo (A).

Handed off 2026-10-12
