# Series Leaf Seed

Parent seed: `issues/P-draft-refactor-issues.md`
Series: `issues/issue-state-refactor/`
Phase: `01-foundation`

## User Intent Snapshot

Introduce the new primitives with zero behavior cutover - the eight-phase enum as data, the state.yaml and issues/config.yaml schemas, the consult-issue-owned phase/transition definition plus one shared TS module placed in the new project-local issues/.scripts/, the state-free seed naming, this repo's own issues/config.yaml, and an additive state.yaml seeded onto every existing issue.

## Observed Symptom

There is no per-issue state field, no project grounding config, and no project-local plumbing home; state and grounding both live in names and duplicate skill copies.

## Expected Behavior

Every issue carries an authoritative state.yaml, the repo carries one issues/config.yaml and a project-local issues/.scripts/ holding the lifecycle module, and one definition expresses the lifecycle - while all existing folder names and all current read/write behavior remain unchanged.

## Scope Of The Leaf

state.yaml schema and series-master state.yaml schema; issues/config.yaml schema; the consult-issue-owned phase/transition definition; one TS module created in project-local issues/.scripts/ (the new plumbing home) intended for the five framework scripts and three skill-local scripts; this repo's concrete issues/config.yaml; additive state.yaml population for existing issues with folder names untouched.

## Recommended Direction

Add the schemas, the owned definition, the TS module under issues/.scripts/, this repo's issues/config.yaml, and the additive state.yaml population; change no routing or rename behavior yet; build no lazy on-first-use bootstrap, since the config builder lands in leaf 06.

## Acceptance Criteria

Every existing issue has a correct state.yaml matching its current prefix; issues/config.yaml and issues/.scripts/ exist; no skill or script yet reads or writes state through the new surfaces; folder names are byte-unchanged.

## Constraints And Exclusions

No prefix parse is rerouted and no rename is removed in this leaf; population is additive only; no lazy config bootstrap is built here; the status board is excluded.
