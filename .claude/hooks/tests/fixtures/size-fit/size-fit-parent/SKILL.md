---
name: size-fit-parent
description: Fixed-size batch parent fixture. Carries the literal pad library and the unit and repair subroutines size-fit-batch renders; exists only so size-boundary tests measure stable bytes.
argument-kind: handoff
output-type: log
context_loading: { always: { libraries: [] } }
---

# Size Fit Parent (fixture)

Parent for the size-fit-batch worker. The `context_loading` key is required:
context-build only reads `batch.libraries` (the pad) inside the
context_loading branch. Everything else in this file is fixed prose kept small
on purpose so the pad file carries the size contract.
