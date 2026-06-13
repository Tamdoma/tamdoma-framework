# Implementation Brief

Seed: `issues/open/series-state-integrity.md`
Issue root: `issues/open/series-state-integrity/`

## Inherited Intent Snapshot

Requested change: Implement the planning decision for the series lifecycle state contract —
canonical-by-construction series state and validate-before-commit transitions — in the shared
`init-issues` lifecycle payload (both mirrors) and the `consult-issue` materialization
instructions (both mirrors).

Execution outcome sought: Newly materialized series are canonical by construction; a failed
guard never half-mutates `state.yaml`; both payload mirrors stay byte-identical; the
materialization instructions match the new contract; the script self-test proves it.

Why this implementation matters now: The defect ships to every initialized project via
`init-issues`; until the payload is corrected, every new series can be born inconsistent and
every failed transition can phantom-advance a leaf.

Constraints and exclusions: Systemic only. Do not re-sync this project's copy, do not
reconcile already-materialized state, do not change marker/index formats, do not weaken the
validator. Keep `.claude` and `.codex` copies differing only by agent-role swaps.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse,
reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Implementation begins only after planning is synthesized and approved
(`P-synth` → `I-draft`).

## Implementation Scope

To be finalized from the approved `planning/plan.md`. Expected surfaces: the series write and
validate functions plus `runSelfTest` in both `lifecycle.ts` payload mirrors, and the
`### Complex Series Issue Materialization Sub-Flow` in both `consult-issue` SKILL.md mirrors.

## Non-Goals

Inherited from planning: project-copy resync, already-materialized state reconciliation,
empty-leftover-dir cleanup, marker/index format changes, single-issue write path.

## Deliverables

To be finalized from the approved planning decision.

## Complexity Posture

Prefer the lowest net complexity change. Removing the redundant per-leaf `created` field (if
the planning decision is B3) is a net code reduction, not an addition.

## Risks

To be detailed during implementation planning (backward-compatibility of `state.yaml`
parsing, mirror byte-parity, self-test determinism under git timestamps).

## Ordered Execution Structure

To be written from the approved `planning/plan.md`.

## Review Addendum

Pending.

## Regression Checklist

To be written from the approved `planning/plan.md`.

## Rollout Notes

The corrected payload affects only future `init-issues` runs and future series; already-copied
project scripts and already-materialized series are out of scope.

## Done Means

To be written from the approved `planning/plan.md`.

## Addendum Log

- Placeholder implementation brief created during issue import from
  `issues/open/series-state-integrity.md`; to be filled after planning synthesis and approval.
