# Phase Decomposition Rules

Use these rules when deciding whether a blueprint phase should stay whole or split into smaller phases.

## Split When

- **SPLIT-01:** A skill has clear prep, execution, batch, or finalize lifecycle steps
- **SPLIT-02:** A skill has a real fork/join barrier and some work can run in parallel
- **SPLIT-03:** A hard preflight step must succeed before the main execution can begin

## Do Not Split When

- **NO-SPLIT-01:** The phase is small, linear, and already produces one clean deliverable
- **NO-SPLIT-02:** The extra phases would only restate trivial setup with no verifiable output

## Verification Phase Insertion

After decomposition, decide whether the resulting work phase needs an explicit `test-verify` phase.

Insert one when the phase:
- reshapes source content into structured data
- turns composition references into real component files
- expands planning artifacts into final copy
- produces rendered output that is expensive to debug later

Typical subroutines:
- `verify/content-extraction-coverage`
- `verify/content-writing-coverage`
- `verify/component-coverage`
- `verify/render-coverage`

## Schema Note

The YAML schema enforces structural correctness such as valid `parallel-with` references. It does not decide whether a phase should be split or where a verification phase belongs.
