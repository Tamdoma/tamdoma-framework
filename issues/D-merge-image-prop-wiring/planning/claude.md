# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md` for `development-page-assembly` / `per-site-build` with reason_blocking_not_owned: owner created by issue P-draft-image-prop-wiring. Promotion criterion: Runtime owner lands when image-bearing section wiring, asset staging, and missing-source HALTs are implemented for every website-producing blueprint. On promotion, make it blocking with enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, and evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md` and `development-page-assembly` / `per-site-build`.
- [ ] Required literals are present: enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-image-prop-wiring and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- 2026-05-20: Initial independent planning position written. Grounded in `dev-build-astro/kit/contracts.md` Section F (canonical `images[]` storage), `phases/content-extraction` Step 3b (composition-override merge), `phases/media-asset-integration` Step 1A and Step 4B (existing manifest + explicit exclusion), `design-bootstrap-image-slots/SKILL.md` (satellite-network manifest producer), and the five blueprint files that terminate in `dev-build-astro`.
