# A blocking verdict whose only recovery is illegal in the state where it holds

## Case

Three framework reports (Tamdoma/tamdoma-framework#486, #492, #493, 2026-10-28) each stopped a blueprint walk permanently. A refused dispatch recorded a hard-break that only its own completion could replace. An accepted checker complaint of a closed phase turned void when a later phase rebuilt dist, and the dispatch veto said "Re-run its skill" for a phase that was already closed. A gate phase also carried a parallelizable flag, so its close demanded manifest unit outcomes that its skill never produces.

## Evidence

- `handoff-schema.ts` `refuse` called `recordHardBreak('contract-input', …)`; `hardBreakReplaced` needs a completion of that dispatch or of a same-skill, same-phase one.
- `verification-gate-failure.ts` blocked on any phase's unaccepted problem; `residueDisposition` re-checked bindings in every phase; the 2026-10-21 chart (accepted-residue-phase) kept that check because the case "has not been observed".
- `advance-phase.ts` `decide` required `--manifest` for any phase with `parallelizable: true` and `repairs_with`.
- Chart: issues/chart/phase-validity/forks/phase-history.md.

## Learning

For every blocking verdict, name its recovery and check that the recovery is legal in each state where the verdict can still hold, including after the walk advances. When a recovery becomes illegal in a reachable state, the verdict must end there. Keeping such a block because the state "has not been observed" defers the same stall to a field report.
