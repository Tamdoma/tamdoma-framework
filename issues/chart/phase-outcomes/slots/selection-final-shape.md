# Selection: proposed final shape (A)

## Operator answer, verbatim (2026-10-06)
"1 - I want to be able to build only one. There should be no limits. 3 should be default, but there's no reason to have a set number of them required. My reason is that sometimes I go outside of the framework boundaries when building the designs. I do them in a custom way, by custom prompting, in direct mode as well. | 2a - But it doesn't have to be like an exact deterministic command. I just have to be able to tell it to the orchestrator and then it will pick that one."

## Proposed shape
S1. Variant count is a planning input: default 3, the operator may ask for any N >= 1. No gate requires a fixed number. Gates read the planned count from the variant plan instead of a constant (verify-variant-plan.ts:87,91; check-review-summary.ts:76; variant-assembler meta.total_variants). Reopens closed decision design-homepage-variants exploration-freedom Q4-A ("Foreclosed: ... configurable count") by explicit operator answer.
S2. The operator may select at any point after mockups start. The selection names either a batch variant or an operator-made design built outside the batch (custom prompting, direct mode), given as a file under the project's mockups directory. From then on every mockup gate (mockups close, content verify, impeccable audit, refine input) judges only the selected file. Other variants' dispatch records and repairs stop counting. Their files stay on disk.
S3. Selection is not proof of passing. The selected file still runs the rendered review (P1-A). The record binds the file hash, so any later edit voids earlier review evidence and the gate reruns. P2-A distinctness comparison applies only while 2 or more variants are live.
S4. The operator states the pick in plain words to the orchestrator. No fixed command syntax. The orchestrator (main session, never a worker) records `selected_variant` (path and hash) plus a selection log entry holding the operator's message verbatim and date in workspace state.md, the same shape as selected_extension_ids / extension_selection_log (hook-state-checkpoint.ts:776-777). A hook refuses writes to these fields from any worker/subagent.
S5. Without a selection, behavior stays as today: all planned variants are judged and the client picks at lens-client-review.

## Questions for the check
- Does S4 actually let a hook tell orchestrator writes from worker writes with the current hook context? Cite the mechanism.
- Does S2's operator-made design fit the mockups close and manifest coverage without a fake dispatch record?
- Anything in S1-S5 that contradicts a lock or HEAD code.
