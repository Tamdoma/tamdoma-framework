# Brief: forms-empty-map

## What

dev-build-astro `prep/forms-provision` always writes `form-keys.yaml`: on a site whose pages render no form it writes an empty `form-keys-v1` map (`forms: []`), with zero network calls, and returns DONE. Every statement in the subroutine about the no-forms outcome says this. A no-forms rerun replaces any earlier map.

## Why

Tamdoma/tamdoma-framework#454: on every formless site page-assembly-prep finished DONE and was then blocked `VERIFICATION_FAILED ... form-keys.yaml, field: obligation`, because the subroutine declares the file in `outputs_written` but its body said to write nothing. The operator had to accept a checker problem by hand on each formless site.

## Done-criteria

1. Completion verification of a page-assembly-prep route whose forms-provision obligation file is an empty `form-keys-v1` map passes check 4, while the same route with the file missing still fails it.
2. forms-provision's declaration, Step 3 no-forms branch, Output, checklist and Return Values all state that the no-forms run writes the empty map with zero network calls; no text says the file is skipped; the outputs block states what `provision_result` is on the no-forms branch. (A,C)
3. The batch-assignment step that reads form keys treats the empty map as zero forms (no missing-key failure).
4. The Formspark build-wiring proof's no-form cases expect the empty map instead of an absent file. (A,C)
