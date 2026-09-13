# Where do the wireframe skill's manifest, batch-assignments and IA-sections files live?

## Question
arch-create-wireframe/SKILL.md:135-136 declares project-level paths; validate-spec-path.ts:191-196 admits only unit-specs/ paths. decideSpecPath blocks the three project-level files and allows them under unit-specs/. compute-template-batches.md:23 names a third root-lane location in prose.

### Carries
slots/map-merged.md, INTAKE.md.

## Findings
(both) live, reproduced. (A) no test compares unit_execution patterns to the lanes. (B) readers of the moved files must be checked.

## Resolution
Operator 2026-09-13: "2a". Move the skill's declared patterns and prose under unit-specs/, hook unchanged, plus a test that every skill's unit_execution patterns pass the path lanes. Foreclosed: a new project-level metadata lane in the validator.
