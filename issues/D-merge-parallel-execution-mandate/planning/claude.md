# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill for parallelizable skill spawn handoff with reason_blocking_not_owned: owner created by issue P-draft-parallel-execution-mandate. Promotion criterion: Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited. On promotion, make it blocking with enforced_by: hook, blocks_at_kind: hook, and evidence `.claude/hooks/validation/validate-parallel-execution.ts`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill and parallelizable skill spawn handoff.
- [ ] Required literals are present: enforced_by: hook, blocks_at_kind: hook, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-parallel-execution-mandate and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- Independent planning position written 2026-05-20 by Claude grounded in the live framework surfaces named in `planning/plan.md` `## Framework Anchors`. Key grounding finding: `validate-parallel-execution.ts` exists and runs; the runtime leak is a missing clause inside `validateUnitExecutionEntries`, not a missing validator. This sharpens the seed report's Ring 2 from "create a new rule file" to "extend the existing function" and is reflected in `## Position` and `## Recommended Direction`.
