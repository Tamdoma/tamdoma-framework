# Canonical derivation

## Question
Q2. Does the kit layout gain a `twitter:url` tag with the same value, or does the destination drop `twitter:url` for the kit?

Q1. How does the kit derive the default canonical, og:url and twitter:url for a page built with `build.format: 'file'`?

### Carries
- Operator 2026-09-29: "ok, let's chart them out and cover them."
- Satellite 404 residue is delivered by closed renderer-nav-chrome and is off route here.

## Findings
Research: better-than-training · `node_modules/astro/dist/types/public/config.d.ts:1250-1260` (Astro 7.3.3, read 2026-09-29) · under `format: 'file'` `Astro.url.pathname` includes `.html` · confirms the cause and that `trailingSlash: 'never'` is the documented pairing.
- Default comes from `Astro.url.href` in three places (layout :32, seo library :30, test BaseLayout :33).
- The finalizer already has the clean-route mapping (`pattern-sitemap-finalizer.cjs:67-69, 85-89`).
- Options: one kit helper from `Astro.url.pathname` stripping `.html` and `/index.html`, resolved against `Astro.site` (recommended); switch to `build.format: 'directory'` (changes every live URL); require explicit `canonicalUrl` per page (regresses on omission).
- Slot B (Codex, wA:pCC) joined 2026-09-29 by operator: "consult with slot b along the way. I forgot to tell you". Rounds: `slots/canonical-derivation-A.md`, `-B.md`, `-merged.md`, `-rebuttal-B.md`.
- Merged (A,B): 1a central helper. B added: strip only the build-appended `.html` (`node_modules/astro/dist/core/build/generate.js:477,500`), keep nested `/x/index.html`, keep base once. B verified the kit layout emits no `twitter:url` (:89-92); only `libraries/seo-structured-data.md:59` does.
- Held disagreement: B adds `twitter:url` to the kit (destination names it); A leaves the kit without it (it cannot be wrong if absent). Q2 added.
- Moved to canonical-gates (B): override policy for an explicit differing `canonicalUrl`; whether the SEO library example follows the layout's noindex contract (:44).

## Taken
2026-09-29 operator: "1a | 2b - add all of those opengraph modifications."
Q1 (A,B): one shared kit helper derives the address from `Astro.url.pathname` and `Astro.site`. It removes exactly one terminal `.html` only where Astro appended it in the static file build, maps the root `index.html` to the base root, keeps base once, nested segments, case and encoding, drops query and hash, and leaves an already-clean path unchanged. The kit layout, `libraries/seo-structured-data.md` and `test/mpa-navigation/src/layouts/BaseLayout.astro` use it. Foreclosed: explicit per-page canonical, post-build rewrite, `build.format: 'directory'`.
Q2 (B): the kit layout adds `twitter:url` with the same helper value, suppressed on noindex pages like canonical and og:url. Interpretation of "all of those opengraph modifications": canonical, og:url and twitter:url all come from the helper and share noindex suppression in every surface that emits them. Foreclosed: leaving the kit without `twitter:url`.
