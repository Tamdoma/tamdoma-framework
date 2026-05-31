# Planning Brief - state-foundation

> Phase: planning. Canonical decision brief for series leaf `01-foundation` of `issue-state-refactor`.
> Leaf seed: `issues/issue-state-refactor/01-foundation/P-draft-01s-state-foundation.md`
> Parent seed: `issues/P-draft-refactor-issues.md`

## User Intent Snapshot

- **Requested change:** Stand up the new lifecycle primitives with zero behavior cutover — the eight-phase set as data, the per-issue `state.yaml` and series-master `state.yaml` schemas, the `issues/config.yaml` schema, the `consult-issue`-owned phase/transition definition plus one shared TS module in the new project-local `issues/.scripts/`, the state-free seed naming, this repo's own `issues/config.yaml`, and an additive `state.yaml` seeded onto every existing issue.
- **Outcome sought:** Every issue carries an authoritative `state.yaml`; the repo carries one `issues/config.yaml` and a project-local `issues/.scripts/` holding the lifecycle module; one definition expresses the lifecycle — while all existing folder names and all current read/write behavior remain byte-unchanged.
- **Why this matters now:** This is the load-bearing first barrier of the strictly sequential series. Read-cutover (leaf 02) cannot begin until `state.yaml` already holds data and the shared module exists to read it. Foundation must introduce the primitives without moving any tracked path, so it can merge ahead of any behavior change.
- **Constraints and exclusions:** Additive only — no prefix parse rerouted, no rename removed, no lazy on-first-use config bootstrap built (that lands in leaf 06). The status board is excluded.
- **Decision trigger:** Resolve the open module-shape and placement questions (below); both consultants then converge on one execution-ready foundation brief.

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

## Inputs Reviewed

- Leaf seed `issues/issue-state-refactor/01-foundation/P-draft-01s-state-foundation.md`
- Parent seed `issues/P-draft-refactor-issues.md`
- `.claude/workflow/scripts/classify-merged-issue-roots.ts` (existing `ISSUE_STATE_PREFIXES`, `parseIssueRootName`, `IssueRootName{state,slug}`, `worktree-<slug>` derivation)
- `merge-issue/scripts/resolve-worktree.ts` (`.claude/worktrees/` resolution, branch parse)
- `CLAUDE.md` (TS-under-`.claude/` convention; "State files: YAML frontmatter + markdown"; Bun runs `.ts`, edit `.ts` never `.js`)

## Open Decisions (for the consult round)

1. **Module placement** — project-local `issues/.scripts/` (tool-neutral + portable) vs reusing the established `.claude/workflow/scripts/`.
2. **Module granularity** — one `lifecycle.ts` (phase law + transition table + state IO + name-parser bridge) vs split modules.
3. **`state.yaml` format** — pure YAML data file vs the repo's "frontmatter + markdown" state convention.
4. **Module scope** — include `branchForSlug` derivation, or keep the module phase/state only.
5. **`created` back-population** — git first-commit date vs population-date stamp for pre-existing issues.

## Addendum Log

- Imported from leaf seed; planning consult opened. Claude independent position written.
