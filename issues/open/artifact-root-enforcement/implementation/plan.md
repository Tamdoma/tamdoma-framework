# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Enforce at handoff validation that artifact-root paths equal or descend from the active workspace's `<workspace>/` folder as named by the root activation sentinel.
- Execution outcome sought: Pending planning synthesis.
- Why this implementation matters now: Pending planning synthesis.
- Constraints and exclusions: Inherited from `planning/plan.md`.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

Pending planning synthesis.

## Non-Goals

Inherited from `planning/plan.md`.

## Deliverables

Pending planning synthesis.

## Risks

Pending planning synthesis.

## Ordered Execution Structure

Pending planning synthesis.

## Review Addendum

None yet.

## Regression Checklist

Pending planning synthesis.

## Rollout Notes

Pending planning synthesis.

## Done Means

Pending planning synthesis.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the handoff validator, manifest contracts, registry, tests, and canonical invocation docs.
- `.claude/hooks/types/contracts.ts` - live `ManifestEntry` and `ProducesEntry` type shapes.
- `.claude/hooks/validation/validate-handoff-schema.ts` - live manifest structure, value selection, path validation, verified-input, and effective-subroutine behavior.
- `.claude/hooks/infrastructure/paths.ts` - active-workspace sentinel reader and test cache-reset primitive.
- `.claude/hooks/infrastructure/path-security.ts` - existing path security, normalization, and output-lane policy.
- `.claude/hooks/infrastructure/skill-registry.ts` - canonical parent-skill manifest enumeration surface.
- `.claude/workflow/orchestrator/input-manifest.md` - canonical manifest vocabulary.
- `.claude/workflow/orchestrator/invoke-contract.md` - canonical pre-handoff verification procedure.
- `.claude/workflow/orchestrator/handoff-schema.md` - canonical handoff path and `verified_inputs` contract.
- `.claude/workflow/orchestrator/input-resolution.md` - canonical input-resolution procedure and stale single-project placement instruction.
- `.claude/workflow/orchestrator/workspace-activation.md` - artifact-root ownership, sentinel location, lazy materialization, and global-workspace prohibition.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` - effective subroutine manifest whose optional `output_path` defaults to `.`.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` - effective whole-skill manifest and stale `.` placement instruction.
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts` - existing manifest-structure and live skill/subroutine discovery test lane.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` - existing effective-manifest validation fixture and state helper.
- `.claude/hooks/tests/test-handoff-resolver.ts` - existing resolver parity fixtures and workspace-state helper.

## Doc/Code Tensions

- The planning decision requires every effective subroutine manifest to enforce classed artifact roots, but `dev-build-astro/phases/environment-check` currently declares `output_path` as optional and defaults omission to `.`. Merely adding `path_class` would still permit an omitted path to bypass handoff validation and resolve to the forbidden repository root. Implementation synthesis must require this subroutine input and remove the `.` default while retaining optional validation support for genuinely optional classed entries elsewhere.
- The implementation scaffold still says planning synthesis is pending, while `planning/plan.md` is synthesized and lifecycle state is `I-draft`; implementation synthesis must replace the scaffold with the current execution contract before approval to `I-ready`.

## Addendum Log

- 2026-07-21: Scaffold created at issue import.
- 2026-07-21: Implementation grounding identified the optional `environment-check.output_path` omission bypass and recorded the required manifest/default repair for synthesis.
