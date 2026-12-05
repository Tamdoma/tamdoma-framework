# Final-shape check B: wrong-stops round 2, the [NEW] line

Slot B, 2026-12-04. Disagreements only.

## Conflict with a taken answer, a lock or the user rules

None.

## Taken decisions that hard-code a single active workspace

- D1 · One risk, in the spec-path malformed-lane member (wrong-stops Findings Q3, classes 2a table). The merged option says "accept unmatched paths inside the active workspace". Written as a new test of the path against the one active name, that is a new single-value comparison the array would undo. It is not needed. In `validation/validate-spec-path.ts` `protectedCoreViolation`, `workspaceNamespaceViolation` runs first and already refuses other workspaces, so the cut is the removal of the `structuredFamily && workspaceLayout.length === 0` return for the three lanes. Change: the member's done-criterion says the change removes a branch and adds no workspace comparison.
- 1a root bind, 2b, 3b, classes 1a to 4a: none. The root bind is per checkout, not per workspace.

## Unbuildable or unprovable

- D2 · "The one existing resolver" is not one. `infrastructure/paths.ts` `activeWorkspace()` is the main reader. `infrastructure/path-security.ts` `workspaceAtResolutionRoot` reads `frontmatter.workspace` from `state.md` itself when a root is passed, and `validate-handoff-schema.ts` imports that file. Change: "reads it the way that check reads it today".
- D3 · "So the later chart changes one place" is false as written. 15 non-test files call `activeWorkspace()` (`grep -rln "activeWorkspace(" .claude/hooks .claude/skills/_shared .claude/workflow/scripts`), and callers compare the returned string, for example `workspaceName !== workspace` in `validate-spec-path.ts`. An array changes each comparison. Change: drop that clause. The provable promise is that this chart adds none.
- D4 · "Adds no new reader" needs a proof line. Change: each leaf report shows that its diff adds no `activeWorkspace(` call, no `frontmatter.workspace` read, and no new comparison against the returned name.
- D5 · "Each kept check that reads the active workspace" cannot be listed by name search alone. Helpers in `paths.ts` call the resolver inside (the workspace path builders below it), so a check can read it without naming it. Change: scope the list to checks in files the leaf touches, and count a call to those helpers as a read.
- D6 · Parallel leaves would each list the same files. Change: one list at the chart handoff, built from the leaf reports.

## Examples in the line

None.
