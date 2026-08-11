# Implementation Brief: intra-phase-dependency

## Inherited Intent Snapshot

Requested change: Make a blueprint phase able to declare a producer subroutine and its consumer together and be dispatched without pre-creating the intermediate artifact.

Execution outcome sought: `verified_inputs` gains a notion of provenance so an input produced by an earlier subroutine of the same phase is verified as a declared forward reference rather than as an already-existing file, with the cross-phase precondition guarantee left intact.

Why this implementation matters now: `technical-seo-audit` phase `seo-analysis` is undispatchable in blueprint mode by any encoding, and 39 multi-subroutine phases across 6 shipped blueprints sit on the same structural precondition. The only remaining move for a blocked orchestrator is to fabricate the artifact, which converts a loud failure into a silent one.

Constraints and exclusions: Do not make `verified_inputs` existence checks advisory. Do not pre-create placeholder artifacts in the framework or by convention. Do not relax the orchestrator-write guard. Do not rewrite affected blueprints to split producer and consumer into separate phases.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Pending — the combined synthesis writes this brief.

## Scope

Pending combined synthesis.

## Inputs Reviewed

- `issues/open/intra-phase-dependency/planning/plan.md`

## Decisions

Pending combined synthesis.

## Ground First

Pending combined synthesis.

## Execution Checklist

Pending combined synthesis.

## Constraints

Pending combined synthesis.

## Verification

Pending combined synthesis.

## Acceptance Criteria

Pending combined synthesis.

## Done Means

Pending combined synthesis.

## Risks And Open Questions

Pending combined synthesis.

## Grounding Anchors

Pending combined synthesis.

## Doc/Code Tensions

Pending combined synthesis.

## Review Addendum

## Addendum Log

- 2026-08-11: Scaffolded during portable seed import.
