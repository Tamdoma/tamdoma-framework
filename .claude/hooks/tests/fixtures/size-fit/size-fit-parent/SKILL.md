---
name: size-fit-parent
description: Fixed-size batch parent fixture. Carries the literal pad library and the unit and repair subroutines size-fit-batch renders; exists only so size-boundary tests measure stable bytes.
argument-kind: handoff
output-type: log
context_loading:
  always:
    libraries:
      - libraries/size-pad.md
---

# Size Fit Parent (fixture)

Parent for the size-fit-batch worker. The pad file is the parent's always
library: with the batch library list gone (batch-library-map), the pad
prints on every render, probe or candidate, the same bytes it carried
before.
Everything else in this file is fixed prose kept small on purpose so the pad
file carries the size contract.
