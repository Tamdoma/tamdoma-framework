# Design: astro-mpa-generation

## Binding decisions, verbatim
### astro-mpa-default/forks/route-model.md · Taken
Operator 2026-09-18: "9a"
MPA-only generation: router removed from template, checks, mockup rules, guides and analytics defaults together; init on document readiness; CSS at-rule optional. Foreclosed: SPA opt-in.
### astro-mpa-default/forks/consumer-audit.md · Taken
Operator 2026-09-18: "9b - don't check anything. I'll tell the devs to check and reimplement"
No audit leaf and no operator inventory in this chart. Consumer checks are the developers' job outside the framework. Foreclosed: inventory leaf.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: navigation is user-visible, so the Playwright run over the materialized fixture is the end-to-end check and its trace is the artifact. Negative tests: router-bearing layout fails the check; decorative CSS absent still passes; bfcache restoration. No consumer repo is read or edited. Agent-owned.

## Leaf architecture
Owned surfaces: `dev-build-astro/kit/pattern-layout-template.astro`, `scripts/lib/architecture/motion-check.js`, `scripts/verify-mockup-prefix.js`, `scripts/lib/mockup-prefix/index.js`, `subroutines/phases/{whole-skill-default,build-mockup}.md` router lines, `subroutines/analytics/{apply-config,ga4-direct}.md` where observation requires it, `libraries/{view-transitions-guide,performance-checklist,astro-syntax-quickref,motion-mount-guide,typed-nav-rendering}.md`, `arch-create-analytics-config/subroutines/prep/analyze-requirements.md`, the Playwright fixture under the skill's test directory.
Interfaces: layout init on `DOMContentLoaded` plus `pageshow`; `spa_mode` default false in analytics requirements.
Exclusions: Astro version bump and migration route (astro-baseline-migration); GTM export representation (gtm-import-boundary); consumer audits.
Dependencies: none. Prerequisite for astro-baseline-migration.
Credentials: none.

