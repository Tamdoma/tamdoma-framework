# Content authority after import

## Question
Q1. On an EmDash site, how do post-launch framework edits (write-content apply-change, site annotations, client-review repairs, missing-fields) reach content: through the mapping script as `emdash content update`, or are they disabled once the client owns content?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after `deployment-bringup`, 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Operator lock: EmDash is truth after import, no sync back (runtime-shape Taken).
- Writer apply-change edits markdown deliverables today (`write-content/subroutines/targeted/apply-change.md:12-16`). Before import it must write `src/data`.
- A map: post-launch edits through the EmDash API in scope. C map G4: fog.
