# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/global/blueprints/_template.md` for all downstream handoff-consuming phases with reason_blocking_not_owned: owner created by issue P-draft-handoff-constraint-propagation. Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary. On promotion, make it blocking with enforced_by: handoff-schema, blocks_at_kind: hook, and evidence `.claude/hooks/validation/validate-handoff-schema.ts`. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, non-canonical-canonical-evidence, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/global/blueprints/_template.md` and all downstream handoff-consuming phases.
- [ ] Required literals are present: enforced_by: handoff-schema, blocks_at_kind: hook, evidence `.claude/hooks/validation/validate-handoff-schema.ts`, meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-handoff-constraint-propagation and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- Independent planning position written on 2026-05-20 from the planning brief and the live `.claude/` surfaces named in `## Framework Anchors`. Did not read `codex.md`.
