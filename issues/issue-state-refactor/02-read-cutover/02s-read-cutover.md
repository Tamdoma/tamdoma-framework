# Series Leaf Seed

Parent seed: `issues/P-draft-refactor-issues.md`
Series: `issues/issue-state-refactor/`
Phase: `02-read-cutover`

## User Intent Snapshot

Switch every lifecycle-state READ across all issue skills (both trees) and all eight scripts from name-prefix parsing to the shared issues/.scripts/ definition module reading state.yaml, while writes continue to dual-maintain the legacy name alongside the field.

## Observed Symptom

Lifecycle state is read by parsing tracked names, so reads are tied to volatile paths.

## Expected Behavior

All reads resolve state through the shared issues/.scripts/ module against state.yaml; writes keep name and field in sync so reads always have data.

## Scope Of The Leaf

every prefix-parse / name-classification read site in seed/consult/implement/check/explain/merge skills in both trees, plus the five framework scripts and three skill-local scripts, rewired to import the issues/.scripts/ module; transition writes updated to edit state.yaml in addition to the existing rename.

## Recommended Direction

Replace every read-by-prefix with a read-through-module; make every transition write both the rename and the state.yaml edit as a temporary bridge.

## Acceptance Criteria

No read site derives state from a name; both trees and all scripts read identically through the module; dual-maintained name and field never disagree after a transition.

## Constraints And Exclusions

Writes still rename in this leaf; variant merge and defense removal are out of scope here; the status board is excluded.
