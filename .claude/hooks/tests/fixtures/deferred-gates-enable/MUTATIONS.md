# deferred-gates-enable fixture

Correct-build project plus a stale decoy build, proving the four gates read
only the published build. All four real verifier scripts exit 0 against
`project/` with gate-list args (repo root, `<t>` = this `project/` dir):

- `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <t> --composition-maps-path <t>/composition-maps --component-library-path <t>/component-library.html --strict --dist-root <t>/build`
- `bun .claude/skills/dev-build-astro/scripts/verify-sitemap.js <t> --dist-root <t>/build`
- `bun .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js <t> --analytics-config-path <t>/analytics-config.yaml --dist-root <t>/build`
- `bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js <t> --schema-recommendations-path <t>/schema-recommendations.md --dist-root <t>/build`

## Layout

- `build/` is the published correct build (`built_root: build`,
  `build_id: deferred-gates-fixture`). Routes `/`, `/about/`, `/contact/`
  indexable (directory format, trailing slash always); `/404` and `/noindex`
  noindexed. Each indexable page carries canonical/og/twitter head tags, a
  single Schema.org `@graph`, and closed simple_banner consent wiring.
- `dist/` is a populated stale decoy at the default join path, broken in all
  four dimensions (missing sitemap loc, open consent lifecycle, missing
  contact graph, undeclared `@font-face`) under `build_id:
  deferred-gates-stale`, so pointing any script at it fails
  `DIST_ROOT_FOREIGN_BUILD` and reading it would fail functionally.
- `.build-published.json` matches the published build id. Its `built_at` is
  old; hook tests overwrite it with a fresh record at runtime (the hook
  requires `built_at` newer than dispatch open; the scripts compare
  `build_id` only).
- `.render-coverage-report.json` was produced by running the real
  `verify-composition-coverage.js` against this project (exit 0, strict);
  regenerate with that command after data/composition edits.
- `astro.config.mjs`, `sitemap-finalizer.cjs`, `site-url.cjs`,
  `build-origin.cjs`, `font-delivery.json` mirror the mpa-navigation
  project files (kit pairs for arch Checks 26/27, system-font note).
- `src/` is a minimal 5-page Astro project: composition-only pages, one
  JSON per page, shared section components, BaseLayout with head slot and
  the motion mount contract, system-ui CSS.

## Verified single-break mutations

Each was applied to a scratch copy and run against all four scripts: the
named gate fails with the named finding, the other three exit 0.

- M-arch (Check 10 truncation): in
  `src/components/ContentSection.astro` frontmatter add
  `const preview = body.substring(0, 40);` after the props line. Only
  arch reads `src/`, so isolation is structural.
- M-sitemap: delete the `https://example.com/contact/` `<url>` line from
  `build/sitemap.xml`. Expect `SITEMAP_MISSING_ROUTE:/contact`. No other
  gate reads `sitemap.xml`.
- M-consent (one layout break, three files): delete the
  `document.addEventListener('click', function acceptAnalytics() {...});`
  block from `build/index.html`, `build/about/index.html`, and
  `build/contact/index.html`, keeping the denied `gtag('consent',
  'default', ...)` block. All three pages must lose it (any-file
  semantics). Expect `CONSENT_LIFECYCLE_OPEN: simple_banner lacks consent
  update and persistence wiring`. Head tags, JSON-LD, and font evidence
  stay intact.
- M-schema: add a plan-only route binding to
  `schema-recommendations.md` routes:
  `"/faq/": {"template": "BASIC", "tokens": {"site-url":
  "https://example.com/", "page-url": "https://example.com/faq/"}}`.
  Expect `SCHEMA_PLANNED_ROUTE_MISSING:/faq/`. No other gate reads the
  plan.
