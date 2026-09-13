# Brief: phase-skip-record

## What
A sanctioned phase skip is a handoff-level record the phase-sequence hook honors.

## Why
Intake A59. `validate-phase-sequence.ts:629-639` hard-blocks any skipped phase; `orchestrator/blueprint-call.md:39` covers call phases only, and LBW:156 still requires `final.html` from a phase the operator skipped.

## Done-criteria
1. The handoff schema accepts `skipped_phases: [<phase-id>]`; `validate-phase-sequence.ts` allows a transition over listed phases and downstream input checks treat their outputs as absent by decision.
2. `orchestrator/blueprint-call.md` documents the record; no new workflow state is added.
3. Tests: a skip without the record blocks, with the record passes; hooks:verify passes.
