# Implementation report: astro-mpa-generation

Base: `0bde7fe637326d74c36e718787f5623dc61b7549` · Branch: `astro-mpa-generation` · Mode: delegated (5 sequential workers)

## Changed files and reasons

**Unit 1 — layout + Check 23 (D1, D2, D3, D5)**
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — router import, `<ViewTransitions />`, `enableViewTransitions`, `transition:*` attrs, and DOMContentLoaded→astro:page-load bridge removed; script now `DOMContentLoaded` init + `pageshow`-persisted re-init + `pagehide` teardown.
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` — `astro:page-load` listener → same MPA contract; ready guard kept.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` — Check 23 fails `ViewTransitions`/`ClientRouter` import or usage, passes non-router `astro:transitions` helpers, requires the MPA listener triple.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — `--self-test-motion-mount` with MPA-pass / router-fail / helper-pass fixtures; Check 23 description updated.

**Unit 2 — mockup-prefix verifier (D4)**
- `scripts/lib/mockup-prefix/index.js` — `mockupShims` → `bridgeMarkers`; `routerViolation` fails on router markers OR bridge scripts.
- `scripts/verify-mockup-prefix.js` — MPA-shape layout assertions; `bridge-emitted` negative case.
- 26 fixture HTML files — bridge script stripped; `mockup-shim` is the MPA pass fixture; new `fixtures/mockup-prefix/bridge-emitted/`.

**Unit 3 — docs (D6)**
- `subroutines/phases/{whole-skill-default,build-mockup,verification-gates}.md`, `libraries/{performance-checklist,astro-syntax-quickref,motion-mount-guide,typed-nav-rendering}.md` — MPA contract; `libraries/view-transitions-guide.md` rewritten to the optional CSS `@view-transition` at-rule with reduced-motion opt-out, client routing out of scope.

**Unit 4 — analytics (D7, D8)**
- `arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — `spa_mode` default `false` at all five sites; `spa_event` noted unused when false.
- `dev-build-astro/subroutines/analytics/apply-config.md` — Step 4 writes `spa_mode = false`, no import inference.
- `dev-build-astro/subroutines/analytics/{ga4-direct,gtm}.md` — non-SPA branches gain `pageshow`-persisted measurement; stale router/bridge prose removed; `spa_mode: true` branch intact.
- `arch-create-analytics-config/kit/{config-schema.yaml,quickref.md}` — examples `spa_mode: false`.

**Unit 5 — Playwright fixture + gates (D9, D10)**
- `package.json` + `bun.lock` — `astro@^5`, `@astrojs/sitemap`, `@playwright/test@1.63.x` devDeps; `test:mpa-navigation` script.
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — buildable fixture (composition-only pages, one JSON each, NavMenu/ContactForm with single-flight counters, Analytics with consent-default + gtag/js loader + pageshow measurement, `NoBfcache` unload-listener component forcing the reload path on /about, byte-equal kit helper copies, empty composition-maps), `playwright.config.ts` (chromium full channel, trace on, video off), `e2e/mpa.spec.ts`, `run.js` orchestrator.

## Commands run

- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-motion-mount` → `[PASS] motion mount fixtures verified` (red before Check 23 rewrite, green after; router fixtures fail as expected, helper imports pass)
- `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test` → `Mockup prefix fixtures: PASS`
- `bun run test:mpa-navigation` → exit 0: 4 pages built; Playwright `1 passed (1.4s)`; all 14 gates pass (composition-coverage, astro-architecture --strict, 404, data-granularity, markdown-leak, h1-meta-content, sitemap, nonindexable-archetypes, nav-closure, consent-lifecycle, analytics-id, script-execution, schema-conformance, mockup-prefix)
- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` → 14 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings, unrelated)
- `bun run hooks:selftest` → 1463 pass, 0 fail

## Artifacts

- Playwright trace: `.claude/skills/dev-build-astro/test/mpa-navigation/test-results/mpa-MPA-navigation-native--47a30-us-forms-single-measurement-chromium/trace.zip` (regenerated per run; gitignored)
- Worker reports folded in from `implementation-report-{1..5}.md` (scratch files removed after folding)

## Known limitations

- `spa_mode: true` remains representable (schema key, provider branches, `libraries/spa-tracking.md`) but unreachable in generated sites — kept per locked scope.
- `test-audit-deliverable/libraries/rules/development.md` still audits for `<ViewTransitions />` presence — outside this leaf's surfaces, flagged for review.
- Playwright spec requires the full `chromium` channel (headless shell does not restore bfcache); `NoBfcache`'s `unload` listener is a test-only bfcache opt-out for the no-store route.
- Bridge detection in mockup-prefix keeps literal-substring semantics; only polarity changed (required-once → forbidden).
- `pagehide` Check-23 assertion requires the direct `addEventListener('pagehide', teardownMotion)` form; the template uses it.
- Analytics reference-link titles still mention View Transitions (external article titles only).

## Unverified criteria

None. All six brief criteria verified.

## check.fix round 1 (repair)

Reviewed head `778bf8468` → repair head `a2f22b7be`. Findings from `review-A.md` (nits only) and `review-B.md` (1 fix, 2 nits).

Changed files and reasons:
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` — added `motion-coverage` gate (`verify-motion-coverage.js <project_path>` per `verification-gates.json`); fixes B-F1, 15/15 gates now run.
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` — stale `ClientRouter.js` comment replaced with `document → styles.css render-blocking chain`; fixes A-N1/B-F2.
- `.claude/skills/arch-create-analytics-config/kit/quickref.md` — SPA Tracking example now `spa_mode: true` (section is for client-side navigation; `false` contradicted the shown listener output); fixes A-N2/B-F3.
- `.claude/skills/dev-build-astro/test/mpa-navigation/.gitignore` — added `.astro/`; four generated stubs removed from index via `git rm --cached`; fixes A-N3.
- A-N4 (`mockup-shim` fixture rename) not repaired — reviewer noted churn not worth it.

Tests run:
- `bun run test:mpa-navigation` → exit 0, gates: `composition-coverage=pass astro-architecture=pass 404=pass data-granularity=pass markdown-leak=pass h1-meta-content=pass motion-coverage=pass sitemap=pass nonindexable-archetypes=pass nav-closure=pass consent-lifecycle=pass analytics-id=pass script-execution=pass schema-conformance=pass mockup-prefix=pass`
- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` → 14 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings)

Note: first `test:mpa-navigation` run failed `script-execution` on a stale `~/.tamdoma/browser-core/runtime/browser-profile/SingletonLock` left by the session shutdown; removing the lock resolved it. Environmental, unrelated to the diff.

Known limitations: none new.
Unverified criteria: none.
