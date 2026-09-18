# Brief 5: Playwright MPA navigation fixture and gate run

## 1. Goal

Build the end-to-end proof: a materialized kit fixture driven by headless Playwright Chromium showing native navigation, back/forward under reload and bfcache, working menus/forms with no duplicate handlers, and exactly one analytics measurement per navigation. Plan decisions D9, D10; brief criterion 5.

## 2. Numbered acceptance criteria

1. `test/mpa-navigation/` under `.claude/skills/dev-build-astro/` contains a buildable Astro project: `package.json` (dev/build/preview scripts; `astro` + `@playwright/test` devDependencies), `astro.config.mjs` (kit template shape with `resolveSiteUrl` + `sitemap-finalizer.cjs` hook), byte-equal `sitemap-finalizer.cjs` + `site-url.cjs` kit copies, `src/layouts/BaseLayout.astro` (post-brief-1 MPA template), `src/styles/app.css` + `motion.css`, three composition-only pages each importing exactly one page-specific JSON, a nav-menu component, a form component, `src/components/Analytics.astro` (consent default block granted, `gtag/js` loader, `pageshow`-persisted measurement), `src/data/analytics.public.json` (`ga4_measurement_id` valid `G-` format, `spa_mode: false`), `analytics-config.yaml` (`container.type: ga4-direct`, `public_id_sink` → the JSON, `privacy.consent: none/granted/[us_ca]`), `src/pages/404.astro`, empty `composition-maps/` dir.
2. Root `package.json` gains `astro` (^5), `@astrojs/sitemap`, `@playwright/test` devDependencies and a `test:mpa-navigation` script; `bun install` run.
3. Playwright spec (Chromium only, `trace: 'on'`, video off) proves: three fresh navigations are full document loads; back/forward works under reload (one route served `Cache-Control: no-store`) and bfcache restore; nav menu and form still work post-restore with no duplicate handlers (e.g. counter or dataset flag); exactly one eligible measurement per navigation through the `gtag/js` transport (stubbed via route interception to a script defining `window.gtag`/`dataLayer`), including restores.
4. Gate suite passes on the fixture dist: `verify-composition-coverage` (strict, writes `.render-coverage-report.json`), `verify-astro-architecture --strict`, `verify-404`, `verify-astro-data-granularity`, `verify-markdown-leak`, `verify-h1-meta-content`, `verify-sitemap`, `verify-nonindexable-archetypes`, `verify-nav-closure`, `verify-consent-lifecycle`, `verify-analytics-id`, `verify-script-execution`, `verify-schema-conformance`, `verify-mockup-prefix --self-test`.
5. `bun run test:mpa-navigation` runs the whole flow green; Playwright trace artifact path recorded.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` (live MPA version), `kit/pattern-astro-config-template.mjs`, `kit/pattern-sitemap-finalizer.cjs`, `kit/pattern-site-url.cjs`, `kit/pattern-motion-styles.css`, `kit/pattern-motion-observer.js`, `kit/typed-header-template.astro`
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (:140-175 sink resolution, :214-260 polling) — the gate needs a real `gtag/js?id=` request in the network log
- `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/none-granted-us-ca-pass/` — consent config + dist shape to copy
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` (:4-15 allowed/denied page tags), `structure-checks.js` (:75-140 page JSON import rule)
- `.claude/skills/dev-build-astro/test/layout-head-slot-fixtures/pass/project/` — minimal project shape
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New dir `.claude/skills/dev-build-astro/test/mpa-navigation/` with the fixture project, `playwright.config.ts`, `e2e/mpa.spec.ts`, and `run.js` (or `.mjs`) orchestrating: materialize → `astro build` → static server (one route `Cache-Control: no-store`) → `playwright test` → gate invocations → report.
- Root `package.json`: devDeps + script.
- `site-url.cjs` resolves `SITE` env; runner sets `SITE=http://localhost` (or fixture `.env`).
- Pages: `index`, `about`, `contact` (+ `404`); each `src/pages/*.astro` imports one `src/data/pages/<slug>.json` and renders components only (allowed tags: main/div/span/style/script/noscript/slot).
- Analytics stub: Playwright `page.route('**/googletagmanager.com/gtag/js**')` fulfilling a script that defines `window.gtag` pushing to `dataLayer`; count `config` calls + `page_view` pushes per navigation.

## 5. Do-not, reasons and exceptions

- Do not modify kit templates, checks, or docs — briefs 1-4 own them; if the fixture exposes a defect in them, return a mismatch with evidence.
- Do not add Svelte/Tailwind to the fixture — not needed for the criteria; keep deps minimal (`astro`, `@astrojs/sitemap`, `@playwright/test`).
- Do not weaken any gate invocation (no `--no-strict`, no skipping) — if a gate cannot pass on a legitimate fixture, return a mismatch naming the gate and output.
- Do not commit `node_modules`, `dist`, or Playwright output dirs — gitignore them inside the fixture dir.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from B authorizing that change.

Restated: new files only under `test/mpa-navigation/` plus root `package.json`; conflicts return as mismatch.

## 6. Ordered steps

1. Root `package.json` devDeps + `bun install`; confirm `bunx playwright --version` and a usable chromium (`~/.cache/ms-playwright` has chromium-1243; pin `@playwright/test` to the matching 1.63.x or run `bunx playwright install chromium`).
2. Author the fixture project files. Criterion 1.
3. `astro build` the fixture green (set `SITE`). 
4. Playwright spec + config; run green against served dist. Criteria 3.
5. `run.js` orchestrating build → serve → spec → gates; wire `test:mpa-navigation`. Criteria 4, 5.
6. Run the commands in section 7.

Advisory size: ~15 new files + package.json, under 40 turns.

## 7. Commands

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
bun run test:mpa-navigation
```

## 8. Done-when, evidence and report

All five criteria hold; Playwright output + trace path pasted; each gate's pass line pasted; `hooks:parity`/`contracts:verify` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
