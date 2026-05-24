# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` for `development-render-verify` / build validation with reason_blocking_not_owned: owner created by issue P-draft-section-markdown-piping. Promotion criterion: Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane. On promotion, make it blocking with enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, and evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` and `development-render-verify` / build validation.
- [ ] Required literals are present: enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, evidence `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-section-markdown-piping and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- (entry) Initial independent planning position authored from `planning/plan.md`, the framework reference index, the live `dev-build-astro` and `design-create-components` skill surfaces, the live `verify-astro-architecture.js` Check 13 implementation, the live `verification-gates.json` registry, and the six Astro-emitting blueprint files. Did not read `codex.md` (per Initial Claude pass rule).
