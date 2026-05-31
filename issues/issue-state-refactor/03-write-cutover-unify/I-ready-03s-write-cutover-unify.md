# Series Leaf Seed

Parent seed: `issues/P-draft-refactor-issues.md`
Series: `issues/issue-state-refactor/`
Phase: `03-write-cutover-unify`

## User Intent Snapshot

In one rewrite pass per skill, stop every transition from renaming and make it a branch-scoped state.yaml edit, and merge each base plus tamdoma variant into a single config-grounded skill per verb (24 folders to 12) with grounding enforced by default and the grounding-none opt-out honored.

## Observed Symptom

Transitions rename tracked paths and grounding is hardcoded into duplicate skills.

## Expected Behavior

Transitions are one-line field edits on the issue branch; one skill per verb grounds from issues/config.yaml on any project; folder names are now frozen.

## Scope Of The Leaf

every transition-rename site becomes a state.yaml edit on the issue's own branch; base and tamdoma-* variants merge to one skill per verb in both trees; seed-issue emits a state-free issues/slug.md and consult-issue builds the folder at import; series materialization writes a master state.yaml and a state-free SERIES.md with order-marker-only leaf folders; register consult-issue as the lifecycle authority in reference-index.md and reconcile that index's stale issue-series-structure.md reference (reference-index.md:328 names an absent file) by restoring the artifact or correcting the index; refresh the llm-context.md vocabulary surface; decide whether the per-issue state.yaml schema re-adds source_seed (provenance of the seed that births the issue at import here) or formally drops it.

## Recommended Direction

Rewrite each skill once to drop renames and absorb its tamdoma variant behind the config check; freeze names; cut series materialization over to the master state.yaml.

## Acceptance Criteria

No skill renames a path to transition; exactly twelve issue skill folders remain across the two trees; grounding activates from config and the recorded opt-out is honored; new series materialize state-free.

## Constraints And Exclusions

The legacy prefixes still sit on existing folders until the next leaf; defense removal, the bulk rename, the worktree relocation, and the init-issues skill are out of scope here; the status board is excluded.
