# Brief: kit-canonical-helper

## What
Add one shared kit helper that turns `Astro.url.pathname` and `Astro.site` into the page's clean absolute URL. Canonical, og:url and a new `twitter:url` use it in three emitters: `kit/pattern-layout-template.astro`, the example in `libraries/seo-structured-data.md`, and `test/mpa-navigation/src/layouts/BaseLayout.astro` (paths under `.claude/skills/dev-build-astro/`). All three emitters suppress all three tags on noindex pages. The kit build instructions copy the helper into generated sites.

## Why
With `build.format: 'file'`, `Astro.url.pathname` ends in `.html` at build time, so the kit emits `/about.html` as canonical and og:url while the sitemap and links use `/about` (#70).

## Credentials
None.

## Done-criteria
1. Helper unit tests with frozen expected strings cover: root `/index.html` to the base root, `/about.html` to `/about`, nested `/services/x.html`, a nested `/x/index.html` kept as Astro emits it, a configured base kept once, encoded and mixed-case segments unchanged, query and hash dropped, an already-clean path (dev server) unchanged, and (A,B) the paired collision cases: `/docs/index.html` with base `/docs` versus base `/`, and a dev route ending in `.html` versus the same path as build output. Expected strings are written by hand, not produced by the helper.
2. The kit layout, the SEO library example and the fixture layout each import the helper. None reads `Astro.url.href` for these tags.
3. On an indexable page each emitter outputs exactly one canonical, og:url and twitter:url with the same value. With `noIndex` true it outputs robots noindex and none of the three. The SEO library example gains a `noIndex` prop. A supplied `canonicalUrl` prop is used as given.
4. `kit/README.md` and `subroutines/phases/whole-skill-default.md` tell the build to copy the helper byte-unchanged to its consumer path.
5. `bun run test:mpa-navigation` builds the fixture, and an added check in its runner reads the built `dist/index.html` and `dist/about.html` and asserts the three tags equal hand-written expected URLs, and reads `dist/404.html` and asserts none of the three tags. The runner's Playwright trace path is recorded in the implementation report.
6. `bun run test:site-url`, `bun run test:sitemap-finalizer` and `bun run lint` exit 0.
