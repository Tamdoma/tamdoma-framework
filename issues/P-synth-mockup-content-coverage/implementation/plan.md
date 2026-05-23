# Implementation Plan: Mockup Content Coverage

## Inherited Intent Snapshot

**Requested change:** Implement the planning decision: a markup-agnostic phase-boundary content-coverage verifier for `design-create-mockup`, hosted as a `test-verify` subroutine (pending planning synthesis confirmation), backed by a shared algorithm library and fixture corpus, wired into every blueprint that consumes `design-create-mockup`, and bound as the Universal Rule executable owner in `design-create-mockup/SKILL.md`.

**Execution outcome sought:** After implementation, no writer paragraph can ship dropped from a `design-create-mockup` deliverable without an explicit, logged operator decision (either a `mockup-skip` marker in the writer file with a non-empty reason, or a checkpoint approval-block override). The verifier runs at the design-phase boundary regardless of which dispatch path the skill executed.

**Why this implementation matters now:** Carried from planning. A consumer-project regression confirmed the existing rule binding is bypassable; the seed report identifies the surfaces and the framework's existing patterns (`test-verify`, `phase-lifecycle.md`) make the fix structural and small.

**Constraints and exclusions:** Carried from planning. No LLM judgment, no posttool hooks, no writer-file reformatting, no replacement of the `data-section` convention.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Planning synthesis approved; issue root moves to `I-ready-mockup-content-coverage`.

## Implementation Scope

Pending implementation consultant positions and synthesis. To be filled from the approved planning `plan.md` once both implementation consultant files contain substantive independent positions plus substantive rebuttal addendums.

## Non-Goals

Carried from planning `plan.md`.

## Deliverables

Carried from planning `plan.md`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending implementation-phase risk capture. Initial seeds carried from planning:

- Substring-match false positives if the mockup quotes part of a writer paragraph in an unrelated section. Mitigation: normalize whitespace and punctuation; require the entire writer paragraph (minus optional trailing punctuation) to appear contiguously in the normalized mockup corpus.
- Substring-match false negatives if the mockup wraps the paragraph in inline tags (`<strong>`, `<em>`, `<a>`) that break the normalized substring. Mitigation: the text extractor strips inline tags before normalization, leaving text content only.
- Suppression-marker abuse with trivial reasons. Mitigation: the verifier records the reason verbatim in the log; auditing is operator-discretionary at the checkpoint.
- Blueprint manifest churn if many blueprints wire `design-create-mockup` indirectly. Mitigation: grep all blueprint yaml under `.claude/workspaces/**/`.

## Ordered Execution Structure

Pending. To be filled from synthesized implementation plan once consultant positions and rebuttals are in.

## Review Addendum

(empty — will be populated by `check-issue` if fixes are needed)

## Regression Checklist

Pending.

## Rollout Notes

Pending.

## Done Means

Carried from planning `plan.md`. All acceptance criteria (1 through 10) confirmed by `check-issue`. Reference index audited pre-merge.

## Framework Anchors

Carried from planning `plan.md`; consultants must re-cite inline when asserting framework contracts.

## Doc/Code Tensions

Carried from planning `plan.md`.

## Addendum Log

- Placeholder file created during issue import.
