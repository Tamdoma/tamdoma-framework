# Chart: legacy-lifecycle-residue

## Destination
None proposed. Three reports about the retired issue lifecycle (issues/.scripts watchdog flake, the old .claude/docs/reference-index.md drift audit, a merged plan's stale self-description).

## Decisions So Far
- [disposition](decisions/disposition.md): drop all three reports, no handoff; `issues/.scripts` residue charted separately at ../legacy-scripts-machinery

## Open Decisions
None.

## Not Yet Specified
- None. Map found every named surface deleted or reshaped.

## Out Of Scope
- issues/open/self-test-flake-issue-master-watchdog.md: dropped, `issues/.scripts/issue-master-watchdog.ts` deleted in 9cc65bf3a.
- issues/open/reference-index-rows-lost-in-branch-rebuild.md: dropped, `.claude/docs/reference-index.md` replaced by row-less `docs/reference-index.md`, the three test files are on main, the `design-tokens-path` worktree is gone.
- issues/open/stylesheet-invariant-plan-self-description-drift.md: dropped, plan path deleted in f08f60726.
- Retiring `issues/.scripts` machinery: owned by ../legacy-scripts-machinery.

Closed 2026-09-12: all sources dropped, nothing handed off.

## Territory map
See slots/map-merged.md and slots/map-rebuttal-B.md.
