# Brief: astro-mpa-generation

## What
`dev-build-astro` generates multi-page sites. The layout template carries no client router; component scripts initialize on document readiness and survive back/forward restoration; every generation instruction, mockup rule, library and check that emitted or required the router now requires the MPA shape; analytics requirements and apply-config default `spa_mode` to false and infer nothing from router imports. Optional CSS `@view-transition { navigation: auto }` with a reduced-motion opt-out is documented as enhancement.

## Why
The layout template enables the client router by default, the checks enforce it, and analytics defaults assume SPA tracking, so every generated site is a single-page app and the reporter observed one page_view per session (GitHub Tamdoma/tamdoma-framework#21). Astro's default is native navigation, and the router component we use was removed in Astro 6.

## Done-criteria
1. `kit/pattern-layout-template.astro` has no `astro:transitions` router import or `<ViewTransitions />`/`<ClientRouter />` (:19,45,108,167,184); init runs on `DOMContentLoaded` and re-runs on `pageshow` with `persisted` without duplicate handlers (:222-230); kit listeners on `astro:page-load` and `astro:before-swap` are converted.
2. `scripts/lib/architecture/motion-check.js` Check 23 (:5-40,95) fails a layout that imports the router and passes the MPA shape; `scripts/verify-mockup-prefix.js:211-213` and `scripts/lib/mockup-prefix/index.js:331` expect the MPA shape; a router-bearing layout fixture fails (negative test), a helper import from `astro:transitions` that is not the router passes.
3. `subroutines/phases/whole-skill-default.md:999-1016,1548`, `build-mockup.md:53`, `libraries/performance-checklist.md:448-473`, `astro-syntax-quickref.md:272-278`, `motion-mount-guide.md:20-37`, `typed-nav-rendering.md:55` and `view-transitions-guide.md` emit and require the MPA shape, name the optional CSS at-rule, and mark client routing out of scope.
4. `arch-create-analytics-config/subroutines/prep/analyze-requirements.md:172,248-253,364` default `spa_mode: false`; `dev-build-astro/subroutines/analytics/apply-config.md:156-172` no longer infers SPA from imports.
5. Playwright (headless Chromium, trace on, no video, consumer dev dependency) on a materialized kit fixture: three fresh navigations use native document loading; back/forward works under both reload and bfcache restoration with working menus and forms and no duplicate handlers; exactly one eligible measurement per navigation is observed through the configured analytics transport (`ga4-direct.md:155-158,174-179` gtag queue or dataLayer) under the fixture's consent state, including restoration.
6. `bun run hooks:parity && bun run contracts:verify` and the skill's existing verification gates pass on the fixture.

