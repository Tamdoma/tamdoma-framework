# Implementation Brief

This brief is a scaffold. It is populated once the planning phase exits `P-synth` with an approved decision.

## Inherited Intent Snapshot

- Requested change: To be inherited from `planning/plan.md` after planning synthesis.
- Execution outcome sought: Pending - depends on the planning-phase fork lock (A: parity-only on Codex; B: option (a) restructure; C: option (b) restructure).
- Why this implementation matters now: Pending - inherited from planning.
- Constraints and exclusions: Pending - inherited from planning. Carries forward the no-new-prefix, no-format-change, no-audit-posture-weakening, and no-side-skill-modification constraints.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Both implementation consultant files have substantive independent positions plus substantive rebuttal addendums; synthesis is approved; issue exits `I-synth` to `I-ready`.

## Implementation Scope

Pending - filled in from planning's locked direction.

## Non-Goals

- No changes to `consult-issue`, `implement-issue`, `check-issue`, or `explain-issue` skill families.
- No changes to `.claude/docs/reference-index.md` format.
- No new lifecycle prefix introduction.
- No new schema or hook-level enforcement.

## Deliverables

Pending - filled in from planning's locked direction.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending - filled in from planning's locked direction.

## Ordered Execution Structure

Pending - filled in from planning's locked direction.

## Review Addendum

Pending.

## Regression Checklist

Pending - filled in from planning's locked direction.

## Rollout Notes

The implementation edits global skill files outside the framework checkout's `.claude/` tree. The framework's merge-time reference-index audit will not trigger on this issue. The framework planner verifies post-implementation parity by reading both Claude and Codex copies of each edited file and asserting equivalent wording.

## Done Means

Pending - filled in from planning's locked direction.

## Addendum Log

- 2026-05-25 - Scaffold created. Awaits planning-phase decision lock before population.
