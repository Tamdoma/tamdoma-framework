# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` for `development-render-verify` with reason_blocking_not_owned: owner created by issue P-draft-nav-rendering-layer. Promotion criterion: Runtime owner lands when the typed header/mobile-nav renderer and `nav-render-coverage` verifier are wired into every website-development blueprint. On promotion, make it blocking with enforced_by: test-verify, blocks_at_kind: verification-phase, and evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` and `development-render-verify`.
- [ ] Required literals are present: enforced_by: test-verify, blocks_at_kind: verification-phase, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-nav-rendering-layer and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- 2026-05-20 — Initial independent planning position written from `planning/plan.md` and live framework surfaces (`design-create-compositions/kit/contracts.md`, `design-create-components/{SKILL.md, kit/contracts.md, subroutines/analysis/gap-analysis.md, subroutines/build/component-construction.md}`, `dev-build-astro/{SKILL.md, kit/pattern-layout-template.astro, libraries/islands-patterns.md, subroutines/phases/{content-extraction.md, component-library-analysis.md, whole-skill-default.md}}`, `test-verify/{SKILL.md, subroutines/verify/{component-coverage.md, render-coverage.md}}`, all four website-development blueprints). Did not read `codex.md` per the standard review sequence.
