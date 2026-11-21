# Brief: one-mockup-layout

## What

Mockups use one layout, `deliverables/design/mockups/[project]/`. The four blueprint artifact-table rows and the flat handoff-schema.md examples name it. Active-set lookups (`resolveAssignmentsPath`, `findPlanFile`) stay one-layout and halt with a typed error naming the expected `mockups/[project]/` path when the variants directory is the flat `deliverables/design/mockups` itself, no explicit plan path is given and it holds no plan; every other directory keeps today's behaviour. No consumer catches the halt. The mockups-content-verify gate is passed the mockups-prep handoff (named in mockup-content-coverage.md and the four blueprints) and coverage-core.ts reads `assignments_path` and `state_path` from the gate handoff it declares them on, not from the producer handoff; direct mode uses the default derivation.

## Why

With designs in a flat `mockups/` directory, content verify halted `MISSING_INPUT: no declared active set`, the gate's own `assignments_path` was ignored, the finalize handoff lacked `content_path`, and Lens publish found no designs (Tamdoma/tamdoma-framework#733).

## Done-criteria

1. A variants directory `deliverables/design/mockups/` with no plan makes each active-set lookup halt with a typed error naming `deliverables/design/mockups/<project>/`, instead of returning an empty active set (today `{"selection":null,"artifacts":[]}`, charting-proofs P3). Proof: the leaf's own tests, red first.
2. mockups-content-verify given the mockups-prep handoff and a gate handoff carrying `assignments_path` uses that path; given a finalize handoff it halts MISSING_INPUT naming the mockups-prep handoff. Today the first halts `MISSING_INPUT: no declared active set` and the second names no prep handoff (charting-proofs P3b). Proof: the coverage library's fixture verification, red first.
3. Lens round-1 staging (`publishPages`) on the flat directory halts with the same typed error instead of staging nothing, and in `mockups/<project>/` it stages the planned designs (today flat `[]`, project `["variant-01.html"]`, charting-proofs P3c). Proof: the leaf's own test at `publishPages`, red first on the flat case.
