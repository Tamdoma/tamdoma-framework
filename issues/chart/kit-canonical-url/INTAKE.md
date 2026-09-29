# Intake: kit-canonical-url

## Scope
Every site built from the dev-build-astro kit emits canonical and og:url that match the sitemap and internal links. Takes over #70 from the closed legacy-route-retirement chart, which imported it but delivered only the satellite and 404 parts; its kit defect for client sites had no owner.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#70
- Operator: 2026-09-29 "ok, let's chart them out and cover them."

## Source: Tamdoma/tamdoma-framework#70
# dev-build-astro kit layout emits .html canonical and og:url URLs under build.format file

Source: Tamdoma/tamdoma-framework#70
URL: https://github.com/Tamdoma/tamdoma-framework/issues/70

Unverified intake.

## Observation
`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` defaults `canonicalUrl = Astro.url.href`, and `kit/pattern-astro-config-template.mjs` sets `build.format: 'file'` with `trailingSlash: 'never'`. Under that format `Astro.url` carries the output file name, so built pages emit:

```
<link rel="canonical" href="https://lainjectableinsight.com/index.html">
<link rel="canonical" href="https://lainjectableinsight.com/family-owned-topic-hub-brow-18.html">
<meta property="og:url" content="https://lainjectableinsight.com/family-owned-topic-hub-brow-18.html">
```

while the sitemap (`@astrojs/sitemap` plus `sitemap-finalizer.cjs`) and internal links use `/` and `/family-owned-topic-hub-brow-18`. The 404 page also emitted a self canonical (`/404.html`). The same `canonicalURL = Astro.url.href` default appears in `libraries/seo-structured-data.md` (line 30) and in `test/mpa-navigation/src/layouts/BaseLayout.astro`.

None of the build's verification gates (composition-coverage, architecture-compliance --strict, h1-meta-content, sitemap-shape, default-404, schema-conformance and others) reported it; all passed.

## Location
dev-build-astro kit layout template and SEO library; seen in a satellite-network build (network my-aesthetic-doctor-2026-q3, site-1, `seo/satellite-network/my-aesthetic-doctor-2026-q3/site-1/07-build`), 2026-09-24.

## Reproduction
Build any site from the kit layout and astro config templates with `SITE` set, then `grep '<link rel="canonical"' dist/index.html dist/<page>.html`. Every page reproduces it.

## Expected behavior
Not provided

## Urgency
Canonical and og:url disagree with the sitemap and internal links on every page of every site built from the kit. Workaround in use: derive the canonical from `Astro.url.pathname` with `.html` and `/index.html` stripped, resolved against `Astro.site`, and mark 404 `noindex`.

## Source: operator 2026-09-29
ok, let's chart them out and cover them.

## Agent findings
Territory map 2026-09-29, single slot (A), inspected code.
- Canonical defaults to `Astro.url.href` in `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:32` (emitted :78 canonical, :84 og:url), `libraries/seo-structured-data.md:30` (:44, :48, :59 twitter:url) and `test/mpa-navigation/src/layouts/BaseLayout.astro:33`. No page passes `canonicalUrl`, so the default always wins.
- Kit config pairs `build.format: 'file'` (`kit/pattern-astro-config-template.mjs:101`) with `trailingSlash: 'never'` (:88). `site` is always set (:42 via `pattern-site-url.cjs`, halts `SITE_URL_MISSING`).
- Sitemap finalizer already maps `index.html` to `/` and `x.html` to `/x` (`pattern-sitemap-finalizer.cjs:67-69`, `normalizePathname` :85-89). Only canonical, og:url and twitter:url disagree.
- Kit 404 is already `noIndex` (`subroutines/finalize/page-assembly-finalize.md:97-120`), which suppresses canonical and og:url. The seed's 404 self-canonical came from the retired satellite route and is delivered by closed renderer-nav-chrome. `scripts/verify-404.js:13-35` does not check noindex, so a project override could regress.
- No build gate reads page canonical: `verify-sitemap.js:12-92` checks sitemap locs only. `test-audit-technical-seo/subroutines/validation/crawling-analysis.md:49-54` accepts any self-referencing canonical, so a `.html` self-canonical passes.
- Astro 7.3.3 `node_modules/astro/dist/types/public/config.d.ts:1250-1260` documents that under `format: 'file'` `Astro.url.pathname` includes `.html`.
- Satellite renderer is unaffected (`dev-render-satellite/scripts/render-page.ts:443`).
- No external operation: a local `astro build` of a kit fixture proves it.
