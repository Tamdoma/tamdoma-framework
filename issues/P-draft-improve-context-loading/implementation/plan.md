# Implementation Brief

## Inherited Intent Snapshot

**Requested change:** Implement the approved planning decision for progressive context loading without underloading any skill worker.

**Execution outcome sought:** The framework loads fewer irrelevant libraries only where an explicit, verified context contract proves the target load set, while legacy skills retain current full-load behavior.

**Why this implementation matters now:** Context-heavy skills increase worker startup cost and can distract narrow subroutine runs, but the current all-default-load model is reliable. Implementation must preserve reliability before reducing context.

**Constraints and exclusions:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Do not add fallback loading that masks missing contracts. Do not change user-facing workflow.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Begin only after planning synthesis is approved and this implementation brief is rewritten from the approved decision.

## Implementation Scope

Pending planning approval.

## Non-Goals

- Do not migrate skills beyond the approved plan.
- Do not weaken current hook enforcement.
- Do not add user-facing context selection.

## Deliverables

- Pending approved planning decision.

## Risks

- Underloading required methodology.
- Overloading every skill forever and missing the improvement.
- Creating a parallel metadata system that meta-skills do not maintain.

## Ordered Execution Structure

Pending approved planning decision.

## Review Addendum

Pending implementation planning.

## Regression Checklist

- [ ] Legacy full-load behavior preserved for unconverted skills.
- [ ] Conditional targets fail closed when incomplete.
- [ ] All skills classified.
- [ ] Meta-skill generated artifacts include required metadata.
- [ ] Framework verification passes.

## Rollout Notes

Migration should be staged. Do not demote any existing default-loaded library until verification proves complete target coverage.

## Done Means

Implementation is done when the approved execution plan has been completed, verified, and reviewed without underloading regressions.

## Addendum Log

- Scaffolded during issue creation. This brief must be rewritten after planning synthesis.
