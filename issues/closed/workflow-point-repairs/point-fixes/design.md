# Design: point-fixes

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From workflow-point-repairs chart, Destination (split approved by operator 2026-10-06)
Seven workflow bugs are fixed at their root: state field clears keep the next line, leading-slash outputs match, indented manifest units sync, content-batch writes have lanes, new workers get declared reads, non-offer builds pass extraction prep, and a one-file composition prop edit needs only its own inputs.

### Settled plain fixes (no fork), from workflow-point-repairs chart intake Agent findings
- #134: hook-state-checkpoint.ts:640 `\s*` crosses newline, same at :638; use upsertProgressionField (:513). Probe P01 (A,B).
- #173: normalizeDeclaredOutputPath (subroutine-registry.ts:79-81). Probe P02 (A,B).
- #135: sync binds only column-0 units (batch-lane.ts:497-505) (A,B).
- #144: unlaned assignment paths including .candidate staging file (A,B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O4a: debate 'no', phase plan.synthesis.
- "none of that for now": discarding Stopsol's local patches is not done now and is not a prerequisite.

### Explicit exclusions
- #156 context reads belong to extract-worker-reads.
- #143 offer route belongs to offer-prep-route.
- The #155 targeted-route side finding belongs to apply-change-routes.
- Gate receipt paths (repair-owners) and gate binding (split-phase-gates) are not touched.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Each fix is a bug fix, so each gets one test at its real boundary that fails before and passes after:
  - #134: the `advancePhase` call on a real state file
  - #173: handoff validation through `validate-handoff-schema`
  - #135: the `batch-lane.ts sync` CLI on a real manifest
  - #144: the Write hook with a real payload
- The edge cases each tie to a criterion: `blueprint_bindings` deletion, the uncovered directory still failing, column-0 still syncing, an undeclared sibling still refused.
- No live run and no model call, because no prompt or outside call changes.

## Leaf architecture
- Owned surfaces:
  - `.claude/hooks/infrastructure/hook-state-checkpoint.ts`
  - `.claude/hooks/validation/validate-handoff-schema.ts` (parity comparison)
  - `.claude/hooks/infrastructure/subroutine-registry.ts` (only to reuse the normalizer)
  - `.claude/skills/_shared/scripts/batch-lane.ts` (`sync`)
  - `.claude/hooks/validation/validate-spec-path.ts` (`buildWorkspaceContextPatterns`)
  - their tests
- Not changed: route maps, manifest schema, anything in the issue tracker.
- Designed from framework HEAD 09f8b8047. The Stopsol lane patch is not ported.
