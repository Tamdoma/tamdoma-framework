# Brief: repair-round-bound

## What

Change `.claude/skills/_shared/scripts/gate-repairs.ts` `emit` so it counts, from the envelopes earlier runs of the same gate left beside its run directory, the consecutive runs that staged each unit for each repair kind, and on a third consecutive failing run writes its envelope as today and exits non-zero with `HALT: INCOMPLETE` naming each exhausted unit, its kind and its items. Change `.claude/workflow/orchestrator/parallel.md` Repair Lane "Exits by cause" to name this exit and the HALT Protocol bound, and `.claude/workflow/orchestrator/mini-blueprint-plan.md` to point at it.

## Why

The Buffalo walk ran 6 full reviews with no stop (#829), though `_shared/common-boilerplate.md` HALT Protocol already said "At most 2 repair rounds per check per artifact". The rule lived only in prose the Repair Lane did not cite. Every repair exit on main ends with a gate rerun, and every repairs-gate run in blueprint mode calls `emit`, so `emit` is where every round passes.

## Done-criteria

1. With envelopes from two earlier runs of the same gate (same findings `route` and `blueprint`) that both staged unit U with kind `rendered_review`, `emit` on a third run whose findings stage U with `rendered_review` writes its envelope, exits non-zero and prints `HALT: INCOMPLETE` with U, the kind and its items; the envelope's `operator_dispositions` are unchanged.
2. A unit staged twice for `failing_checks` and once for `rendered_review` is not halted for `rendered_review`.
3. An earlier run whose envelope did not stage U for that kind ends the chain: the next failing run on U is counted as the first.
4. Envelopes of another gate in the same parent directory (a different `route` or `blueprint`) are not counted.
5. Repair Lane in `parallel.md` names the exit with the HALT Protocol's bound, and `mini-blueprint-plan.md` points at it; neither adds a plan or state field.
