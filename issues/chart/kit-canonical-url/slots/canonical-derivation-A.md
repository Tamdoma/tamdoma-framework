# Slot A: canonical-derivation

Every page built with dev-build-astro emits canonical, og:url and twitter:url ending in `.html` while the sitemap and links use clean routes. This round picks how the kit derives the address.

### 1 · How should each page work out its correct address?

The kit layout defaults `canonicalUrl = Astro.url.href` (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:32`, emitted :78, :84); the same default is in `libraries/seo-structured-data.md:30` (:44, :48, :59) and `test/mpa-navigation/src/layouts/BaseLayout.astro:33`. No page passes `canonicalUrl`. The kit config uses `build.format: 'file'` (`kit/pattern-astro-config-template.mjs:101`) with `trailingSlash: 'never'` (:88), and `site` is always set (:42).

Research: better-than-training · `node_modules/astro/dist/types/public/config.d.ts:1250-1260` (Astro 7.3.3, read 2026-09-29) · under `format: 'file'` `Astro.url.pathname` includes `.html` · confirms the cause.
Research: better-than-training · `kit/pattern-sitemap-finalizer.cjs:67-69, 85-89` · the sitemap maps `index.html` to `/` and `x.html` to `/x` · the correct rule already exists in the kit.

- **1a (recommended)** One shared kit helper derives the address from `Astro.url.pathname`, strips `.html` and maps `/index.html` to `/`, resolved against `Astro.site`; layout, seo library and test layout use it. Matches the sitemap, changes no live URL.
- **1b** Switch to `build.format: 'directory'`. Changes every live client URL, needs redirects, ranking risk.
- **1c** Require explicit `canonicalUrl` per page. Regresses on omission.

Pitfalls: three copies drift without one helper; index must be `/`, not empty; `astro dev` has no `.html`, so the helper must be idempotent.

Challenge check: none found.
