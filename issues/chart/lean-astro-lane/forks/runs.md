# Where and how often the kept gates run

## Question

1. Built-output gates bind `build-verify` only, dropping the `page-assembly-finalize` binding and its `phases/build-verify` and `phases/post-build-gate` route entries (declare-forms reads no build, E3), or keep both runs.
2. Emdash gates: rebind to the real route (`convert`) and run through the shared runner, deleting or thinning `run-gates.ts`; where the last protection runs relative to export (before export, refusing a missing kept script); or keep `run-gates.ts` as the only runner and drop the dead manifest binding.
3. Gate scripts called only from skill text (`verify-astro-architecture.js` from `pre-page-gate.md`, `verify-mockup-fidelity.js` from `fidelity-gate.md`, `verify-mockup-prefix.js`): register the surviving fact checks on a route in `verification-gates.json`, or delete them; no stop callable only from prose.
4. Worker fix-rerun loop in `SKILL.md` `## Final Verification` (no round cap): a cap of 3 ending in a recorded failed state, one authoritative run on the final build with no worker loop rule, or hand the question to lean-walk-control.

### Carries

lean-walk-control forks/advance.md `## Taken` item 3 (advance runs kept gates); signposts 8a (one implementation per job); classes 3a. Map: slots/map-merged.md `## After rebuttals` E3, E9, E11, X4, X6, M1 (B, C, D).

## Findings

slots/map-merged.md, slots/map-rebuttal-B.md M1 M2, map-rebuttal-C.md 3.1, map-rebuttal-D.md M1.

## Taken
