# Plan: astro-mpa-generation

Debate off (`debate: "no"`); synthesized directly from brief + locked design.

## Read first

- `issues/open/astro-mpa-default/astro-mpa-generation/brief.md`, `design.md`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — router import :19, prop :36,45, emission :108, transition attrs :167,184, listeners :204-230
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` — Check 23
- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` (:329-338 inspectScript, :569-577 routerViolation) + `scripts/verify-mockup-prefix.js` (:206-216, :282-293) + `scripts/fixtures/mockup-prefix/`
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` :359 — second kit `astro:page-load` listener
- `.claude/skills/dev-build-astro/subroutines/phases/{whole-skill-default,build-mockup,verification-gates}.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/{apply-config,ga4-direct,gtm}.md`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` + `kit/{config-schema.yaml,quickref.md}`
- `.claude/skills/dev-build-astro/libraries/{view-transitions-guide,performance-checklist,astro-syntax-quickref,motion-mount-guide,typed-nav-rendering}.md`
- `.claude/skills/dev-build-astro/verification-gates.json`, root `package.json` scripts

## Decisions

- **D1 — MPA init contract.** Layout script: `init()` on `DOMContentLoaded`, re-run on `pageshow` only when `event.persisted` (bfcache restore), teardown on `pagehide`. `init()` stays idempotent (`initMotion()` already calls `teardownMotion()` first). No `astro:page-load`, `astro:before-swap`, or synthetic dispatch anywhere in kit or docs.
- **D2 — Layout template.** Remove `import { ViewTransitions }`, the `enableViewTransitions` prop, `<ViewTransitions />` emission, `transition:persist`/`transition:animate` attributes, and the mockup `DOMContentLoaded`→`astro:page-load` bridge script. Update the header comment (no "SPA-like navigation").
- **D3 — Check 23 inversion** (`motion-check.js`). Fail when the layout imports `ViewTransitions`/`ClientRouter` from `astro:transitions` or renders them; pass non-router helper imports (`fade`, `slide`); require `DOMContentLoaded` init + `pageshow`-persisted re-run + `pagehide` teardown. Keep app.css/motion.css/reduced-motion/IntersectionObserver assertions. Add `--self-test-motion-mount` to `verify-astro-architecture.js` with three fixtures: MPA pass, router-bearing fail, helper-import pass.
- **D4 — Mockup-prefix verifier MPA shape.** `inspectScript` drops `mockupShims`; `routerViolation` fails on router markers and on any `DOMContentLoaded`→`astro:page-load` bridge. Strip the bridge script from all `scripts/fixtures/mockup-prefix/*/dist/*.html`; `mockup-shim` becomes the MPA pass case; `router-emitted` stays negative. `verify-mockup-prefix.js` self-test asserts the new layout shape and `routerMarkers === 0` on the pass fixture.
- **D5 — typed-header-template.astro** :359 converts to the D1 listener contract (criterion 1's "kit listeners" clause; design's surface list missed this file — noted for review).
- **D6 — Doc conversions.** `whole-skill-default.md` :756, :999-1016, :1548; `build-mockup.md` :23, :53, :82 (mockup build is now router-free by construction; bridge expectation removed); `verification-gates.md` :490-500; `performance-checklist.md` :448-473, :544, :621-630; `astro-syntax-quickref.md` :272-278, :313, :341; `motion-mount-guide.md` :20-37; `typed-nav-rendering.md` :55; `view-transitions-guide.md` rewritten to the optional CSS `@view-transition { navigation: auto }` at-rule with reduced-motion opt-out, client routing marked out of scope.
- **D7 — Analytics defaults.** `analyze-requirements.md` `spa_mode` default `false` (:43, :172, :252, :341, :364); `apply-config.md` Step 4 writes `spa_mode = false` with no import inference (:156-175, :225, :231-235, :260-261, :297); `arch-create-analytics-config/kit/config-schema.yaml` example :236 → `false`, `kit/quickref.md` :60 → `false`.
- **D8 — MPA measurement path.** Non-SPA branches of `ga4-direct.md` and `gtm.md` add a `pageshow` listener emitting one page_view when `event.persisted`; stale View-Transitions/bridge prose removed. `spa_mode: true` branch text unchanged.
- **D9 — Playwright fixture.** `test/mpa-navigation/` under `dev-build-astro`: materialized kit project — `package.json` declaring `astro` + `@playwright/test` devDependencies (the consumer-dev-dependency contract), `astro.config.mjs` from the kit template with `sitemap-finalizer.cjs` + `site-url.cjs`, `BaseLayout.astro` from the kit template, `app.css`+`motion.css`, three composition-only pages each importing one page JSON, a nav-menu component, a form component, `Analytics.astro` (consent default granted, `gtag/js` loader, `pageshow` measurement), `analytics-config.yaml` (`none`/`granted`/`[us_ca]`), empty `composition-maps/` dir. Runner: `astro build` → static server → Playwright spec (Chromium only, `trace: 'on'`, video off) → gate suite. Root `package.json` gains `astro`, `@astrojs/sitemap`, `@playwright/test` devDependencies and a `test:mpa-navigation` script.
- **D10 — Fixture gate invocations.** `verify-composition-coverage` (empty maps, strict) writes `.render-coverage-report.json`; `verify-astro-architecture --strict`; `verify-404`; `verify-astro-data-granularity`; `verify-markdown-leak`; `verify-h1-meta-content`; `verify-sitemap`; `verify-nonindexable-archetypes` (no intent file → pass); `verify-nav-closure` (no `_navigation-spec.json` → pass); `verify-consent-lifecycle` + `verify-analytics-id` + `verify-script-execution` with the fixture config; `verify-schema-conformance` (no binding → pass); `verify-mockup-prefix --self-test`.

## Acceptance criteria (per brief)

1. Layout template: no `astro:transitions` router import or `<ViewTransitions />`/`<ClientRouter />`; init on `DOMContentLoaded`, re-run on `pageshow`+`persisted`, no duplicate handlers; all kit listeners converted.
2. Check 23 fails router-bearing layouts, passes MPA shape and non-router `astro:transitions` helper imports; mockup-prefix verifier expects MPA shape; router fixture fails.
3. All named docs emit/require MPA shape, name the optional CSS at-rule, mark client routing out of scope.
4. `spa_mode` defaults `false` in analyze-requirements; apply-config writes `false` with no import inference.
5. Playwright run: three fresh navigations are native document loads; back/forward works under reload (one `Cache-Control: no-store` route) and bfcache restore; menus and forms work post-restore with no duplicate handlers; exactly one eligible measurement per navigation through the stubbed `gtag/js` transport under `none`/`granted` consent, including restores.
6. `bun run hooks:parity && bun run contracts:verify` and the gate suite pass on the fixture.

## Verification

- `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test`
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-motion-mount`
- `bun run test:mpa-navigation` (build → serve → Playwright → gates)
- `bun run hooks:parity && bun run contracts:verify`

## Open limitation

`spa_mode: true` remains representable (schema key, provider branches, `libraries/spa-tracking.md`) but unreachable in generated sites — kept per locked scope. `test-audit-deliverable/libraries/rules/development.md` still audits for `<ViewTransitions />` presence; outside this leaf's surfaces, flagged for review.

## Dependencies

None. Prerequisite for astro-baseline-migration.

## Implementation notes (2026-09-18)

Constraints discovered during synthesis grounding, refining D9/D10:

- Fixture `package.json` needs `dev`, `build`, `preview` scripts (Check 14) and `astro` + `@playwright/test` devDependencies (consumer-dev-dependency contract); `astro` pinned `^5` (repo targets Astro 5.x; `<ViewTransitions />` removed in 6).
- `sitemap-finalizer.cjs` and `site-url.cjs` must be byte-equal copies of the kit helpers (Checks 26/27); `astro.config.mjs` must call `resolveSiteUrl` and the finalizer hook.
- `verify-script-execution` drives the built dist through the browser-core adapter and polls the network log for a completed `gtag/js?id=` request — the fixture must emit a real request (valid `G-` ID). Playwright intercepts that URL separately for deterministic measurement counting; the two are independent.
- Playwright browsers: `chromium-1243` is already in `~/.cache/ms-playwright`; pin `@playwright/test` to the matching `1.63.x` line or run `bunx playwright install chromium` at fixture setup.
- `bun install` required after root `package.json` gains `astro`, `@astrojs/sitemap`, `@playwright/test`.
- `spa_event` default text in `analyze-requirements.md` (:253) updated alongside `spa_mode` (D7).
- Fixture pages must be composition-only (allowed tags only) with exactly one page-specific JSON import each (Checks 2/3); `404.astro` included for the verify-404 gate.
