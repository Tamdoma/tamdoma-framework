# Brief: skip-advances-phase

## What
`CHECKPOINT OVERRIDE: SKIP` advances the current checkpoint phase once through the same checked transition approval uses, and records the outcome as `skipped`, never `approved`. The same refusals approval has still apply. (A,B) SKIP is also refused at a checkpoint its blueprint marks as approval required, which `backlink-review` in `backlink-portfolio-audit` becomes, so a skip never leads into a phase that needs approval. The reply reports success only after the phase has moved.

(A,B) Consumes from step-commit-baseline: the commit entry that takes the frozen file list and dispatch identity in place of handoff output paths. This leaf's step commit after a skip calls that entry exactly as approval does.

## Why
#229: SKIP replies "Next phase may proceed" (`userprompt-controls.ts:204-219`) but only sets an override flag (`hook-state-checkpoint.ts:450-457`). Admission lets the next phase run (`checkpoint-gate.ts:69-71`), yet completion credits only dispatches for the current phase opened after phase entry (`posttool-core.ts:346-356`). The next phase's run is never credited, a paid Ahrefs pull went uncounted and the blueprint stalled. (A,B) `backlink-promote` may run only after `backlink-review` approval (`backlink-portfolio-audit.md:136`), and approval leaves no lasting record once its gate is cleared (`hook-state-checkpoint.ts:342-344`), so a skip there would only move the stall one phase later.

## Done-criteria
1. At a live checkpoint gate, SKIP moves the blueprint to the next phase the checked transition yields (or to completion), clears the gate, arms the next phase's manual checkpoint when that phase has one, and a next-phase dispatch opened after that completes and is credited. On the base commit the phase is unchanged and the next-phase run is not credited.
2. After SKIP, a durable record bound to blueprint, phase and phase entry shows the outcome `skipped` with user-command origin and time, survives the gate's removal, and no record shows that phase as approved.
3. SKIP is refused, with a reason and with state unchanged, when the checkpoint is stopped, when no live gate exists, when the gate does not match the current phase and entry, or when approval's deliverable or intake checks would refuse.
4. (A,B) One SKIP resolves only the gate that is live when it arrives. After it succeeds, the next phase's newly armed gate stays armed until a new control command arrives, and no skip flag or override state outlives the command.
5. (A,B) At a checkpoint phase its blueprint marks as approval required, SKIP is refused with a reason naming approve or stop, and state is unchanged. `backlink-review` in `backlink-portfolio-audit` carries that mark, and approving it still advances to `backlink-promote`.
6. When the skipped phase had a completed worker dispatch, its step commit runs through the same commit entry approval uses, with the same commit key, and no commit is made for a phase with no worker outputs.
7. The SKIP reply states the phase it moved from and to only after the transition succeeded, and otherwise states the refusal.
