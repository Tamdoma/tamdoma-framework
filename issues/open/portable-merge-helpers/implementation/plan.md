# Implementation Brief

Issue root: `issues/open/portable-merge-helpers/`
Inherited from: `planning/plan.md`

## Inherited Intent Snapshot

- **Requested change**: Promote the generic merge-time deterministic gates from `.claude/workflow/scripts/` into the portable, init-stamped `issues/.scripts/` payload, parameterized off `issues/config.yaml` grounding.
- **Execution outcome sought**: A freshly `init-issues`'d repo runs the reference-index drift audit and merged-root SWEEP classifier from `issues/.scripts/` with no framework-checkout dependency; `framework:verify` stays green; the LLM-native fallback is preserved.
- **Why this implementation matters now**: Pending — finalize after planning synthesis is approved.
- **Constraints and exclusions**: Ship one generic parameterized script plus config data — no per-repo code generation; no `.claude/*` coupling in the payload; preserve the absent-helper LLM-native fallback; `classify-merge-for-docs-review` stays framework-internal.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Pending — set after planning is approved to `I-ready`.

## Implementation Scope

Pending implementation planning. Will be derived from the approved planning decision (notably Fork A — scopes source, and Fork C — one helper vs both).

## Non-Goals

Pending implementation planning.

## Deliverables

Pending implementation planning. Provisional set carried from `planning/plan.md` ## Deliverables.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending implementation planning.

## Ordered Execution Structure

Pending implementation planning.

## Review Addendum

Pending implementation review.

## Regression Checklist

Pending implementation planning.

## Rollout Notes

Pending implementation planning.

## Done Means

Pending implementation planning.

## Grounding Anchors

Inherited from `planning/plan.md` ## Grounding Anchors; to be re-resolved against live surfaces during implementation planning.

## Doc/Code Tensions

Inherited from `planning/plan.md` ## Doc/Code Tensions; to be re-resolved during implementation planning.

## Addendum Log

- Implementation scaffold created during seed import; awaiting planning approval before implementation planning begins.
