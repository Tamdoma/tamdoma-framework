# Design: blueprint-identity-progression

## Binding decisions, verbatim

### plumbing-rules (issues/chart/pipeline-plumbing/forks/plumbing-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28 (not operator words):

- Q4 (#459): which blueprint compares use the shared identity rule?
- Q4 4a: sameBlueprintIdentity in advance-phase blueprintPhaseRecords, recordSuperseded, recordSupersededByRerun and residue-triage's replacement compare. Rejected 4b: bare/qualified reruns would still not supersede. A different blueprint still never matches.

- Q7: six parallel leaves, no blocked-by: draft-handoff-identity (#450 #451), forms-empty-map (#454), context-page-cut (#457), blueprint-identity-progression (#459), ended-child-terminal (#466), slot-claim-liveness (#467). B agreed to combining #450/#451.

Ownership here: Q4. Excluded: every other Taken item, owned by its own leaf in issue pipeline-plumbing.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 red on the base through the existing phase-advance decision tests driving advance-phase in process with real parsed handoffs.
- No new identity helper; reuse `sameBlueprintIdentity` from `.claude/hooks/infrastructure/blueprint-resolution.ts`.

## Leaf architecture

Owned surfaces: `.claude/workflow/scripts/advance-phase.ts` (blueprintPhaseRecords, recordSuperseded, recordSupersededByRerun), `.claude/hooks/infrastructure/residue-triage.ts` (the replacement-window check comparing `handoff.blueprint` to the break's handoff blueprint), and their tests.

State relied on: `sameBlueprintIdentity` accepts equal string refs directly; otherwise it resolves both refs and compares their file paths. Both arguments must be strings (`blueprintFileKey` calls `trim`), so each new call site checks `typeof ... === 'string'` first (precedent: walk-receipt.ts). Blueprint-mode phase selection must not match a missing blueprint. In residue replacement, preserve existing equality when both blueprint fields are absent, reject a one-sided absence, and use the shared helper when both are strings. (A,B,C) Qualified package/name refs resolve that package directly. Reserved global blueprint names resolve in the global package before workspace lookup. Other bare names resolve in the active workspace, then the global package, then a unique cross-package match; cross-package lookup requires an active workspace. Reuse the existing helper with the caller's or fixture's established workspace. (A,B,C)

Exclusions: no write-time normalization of handoffs; state-vs-state compares in hook-state-checkpoint and posttool-core are untouched.
