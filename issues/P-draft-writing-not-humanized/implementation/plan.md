# Implementation Plan: Bind humanizer-contract to write-content's draft-time contract

> This plan is a scaffold. It will be rewritten during the implementation synthesis pass after the planning phase is approved and both implementation consultants have written independent positions plus rebuttal addendums.

## Inherited Intent Snapshot

- **Requested change:** Bind `_shared/libraries/humanizer-contract/` as a co-equal write-time contract inside `write-content` alongside `libraries/seo-conversion-blueprint.md`.
- **Execution outcome sought:** The repository changes ship in one coherent pass: SKILL.md, principles-write.md, unit subroutines, batch-writer.md, reconciliation surface, and reference-index.md are all updated in the same edit pass.
- **Why this implementation matters now:** The structural gap is in code-shaped framework files. Until those files are edited, every future `write-content` execution will produce SEO-compliant AI-tells-dense content.
- **Constraints and exclusions:** Same as planning. Do not weaken SEO blueprint contracts; do not remove the mini-blueprint recovery valve; do not bake project-specific brand voice into framework files; do not change humanizer-contract or seo-conversion-blueprint rule definitions.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Where the unit subroutines already have a "Step 3 Apply Kit Context" or "Step 9a Paragraph Validation Pass", thread the humanizer callout into the existing structure rather than inventing a new step prefix.
- **Execution trigger:** Planning phase is approved and synthesized into a single decision plan.

## Implementation Scope

To be finalized after planning synthesis. Anchors are inherited from `planning/plan.md` §Scope and §Detailed Checklist.

## Non-Goals

Same as planning §Non-Goals.

## Deliverables

Inherited from `planning/plan.md` §Deliverables. Will be re-stated as concrete file diffs once the planning fork decisions are resolved.

## Complexity Posture

Default: "Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths."

## Risks

- The reconciliation file/location choice in planning is load-bearing. If it lands inside `seo-conversion-blueprint.md` it touches a 6.0 library that other workspaces may also consume. If it lands as a new file it adds a third library the writer must default-load.
- The per-unit-vs-shared callout decision affects 16 unit files. A per-unit decision means 16 coordinated edits; a shared decision means one new file plus 16 thin references. Either way, the reference-index.md must be updated for every touched file.
- A "Step 0.9 Humanizer Constraints" insertion order matters. If it lands after kit-context loading but before drafting, the writer has the rule set live during drafting. If it lands at the wrong sequence point, the writer treats humanizer rules as advisory.
- Cumulative-signals caveat from `humanizer-contract/INDEX.md` must be preserved. Treating any single density-capped rule as a binary hard-fail would break the contract.

## Ordered Execution Structure

Filled in during implementation synthesis. Expected high-level shape:

1. Make the planning-decided reconciliation surface land first (so unit subroutines can cite it).
2. Update `principles-write.md` (so the principles surface is current before the skill cites it).
3. Update `write-content/SKILL.md` (frontmatter + body + validation checklist).
4. Update unit subroutines (per planning's per-unit vs shared decision).
5. Update `batch-writer.md` logging.
6. Update `.claude/docs/reference-index.md` for every touched file in the same commit.
7. Verification pass: at-rest grep checks for the bound libraries; smoke check that a representative unit subroutine reads end-to-end without contract-surface contradictions.

## Review Addendum

Pending implementation synthesis.

## Regression Checklist

Pending implementation synthesis. Expected items: existing SEO evidence table still works on a service-page; paragraph-validation pass still fires at Step 9a; batch-writer still writes the same minimal `DONE\nLog: ...` return; `_shared/libraries/humanizer-contract/` is unchanged in its own files; `seo-conversion-blueprint.md` rule definitions are unchanged.

## Rollout Notes

This is a framework-internal change. No consumer migration is required beyond a fresh `write-content` execution to confirm draft-time output behavior.

## Done Means

Same as planning §Done Means.

## Framework Anchors

Inherited from `planning/plan.md` §Framework Anchors. Will be confirmed against the actual edits in implementation synthesis.

## Doc/Code Tensions

Inherited from `planning/plan.md` §Doc/Code Tensions.

## Addendum Log

- Scaffold seeded alongside `planning/plan.md` import on issue creation.
