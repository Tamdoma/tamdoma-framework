# Route model

## Question
Q9. MPA-only generation for marketing sites, or MPA default with a maintained SPA opt-in?

### Carries
- astro-currency depends on this fork for the layout; do not pass through an intermediate ClientRouter migration.
- gtm-container-import shares the SPA/MPA fixture expectation.
- Consumer fix list (#21): mpa-check Check 28, inverted motion-check, `spa_mode` default false + HALT.

## Findings
- better-than-training (both): Astro view-transitions guide, read 2026-09-18: native navigation default, `<ClientRouter />` opt-in, CSS `@view-transition` for cross-document transitions.
- better-than-training (A): Astro v6 upgrade guide: `<ViewTransitions />` removed.
- better-than-training (B): GA4 SPA docs (developers.google.com/analytics/devguides/collection/ga4/single-page-applications).
- Recommendation (both): MPA-only. Two routing models need two tested init and analytics lifecycles. Remove router requirements from template, checks, mockup expectations, guides and analytics defaults together. Init moves to document readiness with one intentionally retained compatibility dispatch if any consumer of `astro:page-load` remains. Ban the router, not every `astro:transitions` helper. Optional CSS at-rule with reduced-motion opt-out is enhancement, not a pass condition.

## Taken
Operator 2026-09-18: "9a"
MPA-only generation: router removed from template, checks, mockup rules, guides and analytics defaults together; init on document readiness; CSS at-rule optional. Foreclosed: SPA opt-in.
