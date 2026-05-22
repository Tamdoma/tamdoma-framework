# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/global/blueprints/_template.md` plus every writer-to-component blueprint for writer-to-component build verification with reason_blocking_not_owned: owner created by issue P-draft-section-shape-alignment. Promotion criterion: Runtime owner lands when the section-shape scanner is wired into `framework:verify` and every writer-to-component blueprint inherits the shared shape contract. On promotion, make it blocking with enforced_by: framework-verify, blocks_at_kind: framework-verify-script, and evidence `.claude/hooks/scripts/scan-section-shape-alignment.ts`. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/global/blueprints/_template.md` plus every writer-to-component blueprint and writer-to-component build verification.
- [ ] Required literals are present: enforced_by: framework-verify, blocks_at_kind: framework-verify-script, evidence `.claude/hooks/scripts/scan-section-shape-alignment.ts`, meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-section-shape-alignment and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- 2026-05-20: Initial independent planning position written from `planning/plan.md` and live framework surfaces (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/design-create-components/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/kit/contracts.md`, `.claude/skills/_shared/schemas/`, `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`) plus sibling planning context at `issues/P-draft-canonical-business-sections/planning/plan.md`. No peer file read. User intent expanded explicitly: fix in the entire framework all blueprints, not just local-business website — coverage is workspace-orthogonal because the four touched subroutines (writer, composer, components, extractor) are shared by every blueprint that wires a writer→component path.
