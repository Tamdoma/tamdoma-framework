# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/website/blueprints/local-business-website.md` for `development-component-build` / `composition-maps` with reason_blocking_not_owned: owner created by issue P-draft-canonical-business-sections. Promotion criterion: Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates. On promotion, make it blocking with enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, and evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/website/blueprints/local-business-website.md` and `development-component-build` / `composition-maps`.
- [ ] Required literals are present: enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-canonical-business-sections and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- 2026-05-20: Initial independent planning position written from `planning/plan.md` and live framework surfaces (`.claude/skills/design-create-components/SKILL.md`, `kit/contracts.md`, `libraries/component-taxonomy.md`, `libraries/aesthetic-doctrine.md`; `.claude/skills/design-create-compositions/kit/contracts.md`, `subroutines/finalize/composition-validator.md`; `.claude/skills/write-content/SKILL.md`, `kit/templates.md`, `subroutines/prep/extract-unit-specs.md`; `.claude/shared/section-catalogs/plumbing/sections.json`; `.claude/docs/reference-index.md`, `framework-overview.md`, `llm-context.md`; `.claude/skills/_principles/principles-design.md`, `principles-dev.md`) plus sibling planning context at `issues/P-draft-canonical-geo-source/planning/plan.md` and `planning/CLAUDE.md`. No peer file read.
