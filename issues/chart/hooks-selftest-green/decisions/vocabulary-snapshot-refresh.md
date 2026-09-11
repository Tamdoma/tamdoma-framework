# Should the vocabulary sweep snapshot be refreshed to include font-setup project_path?

## Question
test-input-manifest-vocabulary.ts ("every live skill and subroutine manifest uses the shared vocabulary") holds a reviewed list of artifact-root manifest bindings. Commit 9df4cffb8 (2026-09-09, "artifact-root path class on font-setup project_path") changed `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` so `project_path` now classifies as artifact-root, and the list was not updated.

### Carries
None.

## Findings
- (A) Diffing expected versus actual shows exactly one extra entry: `dev-build-astro/phases/font-setup.inputs.required.project_path`. The commit intended that classification (its message says so).
- (both, rebuttal) B spot-checked and confirmed.

## Resolution
Settled by inspection, no operator fork: add the entry to the reviewed list. The alternative, reverting 9df4cffb8, undoes a deliberate fix.
