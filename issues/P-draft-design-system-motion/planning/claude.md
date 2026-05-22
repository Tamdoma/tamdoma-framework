# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` for design-system and downstream build phases with reason_blocking_not_owned: owner created by issue P-draft-design-system-motion. Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place. On promotion, make it blocking with enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, and evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` and design-system and downstream build phases.
- [ ] Required literals are present: enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-design-system-motion and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- `2026-05-20` — Initial independent planning position written from `issues/P-draft-design-system-motion/planning/plan.md` and live framework files; did not read `codex.md` per the standard review sequence.
- `2026-05-20` — Broadened in response to operator note "make sure this is valid for all website development related blueprints, not just the local business website blueprint." Added Fork 6 (Blueprint Coverage) with a per-blueprint mount-point map covering `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, and `client-pitch-presentation`. Added satellite-network uniqueness risk and mitigation, pitch-build-path divergence risk, and landing-page motion-tone risk. Added dev-create-pitch and test-audit-pbn-network checklist items.
