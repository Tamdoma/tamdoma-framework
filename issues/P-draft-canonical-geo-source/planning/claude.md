# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` for `composition-maps` / `development-data-extraction` with reason_blocking_not_owned: owner created by issue P-draft-canonical-geo-source. Promotion criterion: Runtime owner lands when `dataSource` validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane. On promotion, make it blocking with enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, and evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` and `composition-maps` / `development-data-extraction`.
- [ ] Required literals are present: enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-canonical-geo-source and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- Initial independent planning position written from `planning/plan.md` (this folder) and live framework surfaces. No peer file read.
