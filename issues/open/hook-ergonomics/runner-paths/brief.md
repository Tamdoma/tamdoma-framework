# Brief: runner-paths

## What
One artifact-root resolver and a report emitter that never writes to log_path.

## Why
Intake A97, A99. `validate-handoff-schema.ts:741-754` keeps a second artifact-root resolver beside `resolveRepoPathField`; image-slot-coverage and mockup-paragraph-coverage both write their report to `log_path`.

## Done-criteria
1. `validateWorkspaceArtifactRoot` delegates to `resolveRepoPathField`; `repo-paths/scripts/verify-fixtures.ts` gains a rooted `/website/dist/` case.
2. The shared report emitter takes a `report_path` and refuses `log_path`; both runners are updated.
3. Library and hook tests pass.
