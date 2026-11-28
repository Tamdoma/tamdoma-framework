# Brief: static-head-and-urls

## What

- write-profile writes `src/emdash/static-build.json` once, holding `trailing_slash` from `dist-static/.build-origin.json` and a title flag (do the static `<title>`s equal `meta.title + " | " + site title`, or `meta.title` alone). A static build with mixed title forms is a convert-fit finding. The file is a converter-written path (`export.ts` computeWrittenPaths). A missing file fails the build.
- Readers of that file: the kit astro config, the worker, the sitemap builder, the six routes' `getMenuWithCacheHint` calls (the literal `"never"` becomes the carried policy, so menu items editors add as page references follow it), the SEO helper (title flag), `route-families.ts` `rewriteStaticRoute` (its hard-coded `pageTitle + " | " + siteName`), and crawl-compare (its `.build-origin.json` record, and its file layout: `<route>/index.html` with format `directory` when always, `<route>.html` with format `file` when never).
- A never-slash site renders exactly as today. An always-slash site runs Astro `'ignore'` and the worker, after EmDash's own handler, turns a GET/HEAD 200 HTML answer on a slashless page path into a 307 to the slash form (relative Location built without `Response.redirect`, query kept, no page cache headers), never under `/_emdash`, `/_image`, `/_astro` or a path with a file extension. The layout's JSON-LD lookup ignores the trailing slash.
- One kit SEO helper in `kit/emdash/adapters.ts`, used by the home, entry, rest, offer and offer-variant routes, wraps `getSeoMeta`: it passes `siteTitle` only when the title flag says so, and renders a noindex entry as robots `noindex` with no canonical.
- build-seed sets `seo.noIndex` when the route's page in `dist-static` carries a robots meta containing `noindex`; the HTML is the source, the data file is not.
- `lib/compare.ts` compares robots as a set of tokens without `index` and `follow`.
- `verify-sitemap.js` EmDash branch takes the indexable route set from `expectedPages` over dist-emdash and compares pathnames, as the branch does today, and deletes its per-collection count block; collection-sitemap-404 and social-image checks stay.
- `staticDistDir` (`lib/convert-shared.ts`) tries `dist-static` first; build-seed calls it instead of its own loop.
- The entry, rest, offer and offer-variant routes answer a missing entry with `Astro.rewrite("/404")` instead of a plain-text body, and crawl-compare's plain-text 404 fallback goes.
- The kit `/_image` delivery URL (`kit/emdash/adapters.ts`) carries `q=80`.

Consumes from production-compare (blocked-by): crawl-compare serving the production build in local workerd, so the 404 page, the worker's slash redirect and the crawl layout are proven against what deploys.

## Why

Convert drops the static build's slash policy, title form and noindex, and the sitemap gate expects the noindex entries the static sitemap leaves out (#883). Always-slash Astro sends EmDash's slashless API paths to 404 (#884). Unknown URLs get a 9-byte text 404 (#894). After the EmDash build creates `dist/`, preflight and build-seed read it as the static build (#900). Images default to quality 85 against the static kit's 80 (#905).

## Done-criteria

1. A convert fixture built with `trailingSlash: 'always'` converts to a site whose canonicals, menu hrefs (seeded and editor-added page items) and sitemap locs keep the slash, whose slashless page path answers 307 to the slash form with the query kept, whose slashless `/_emdash/api/...` path answers as on a never-slash site, and whose slash pages carry their JSON-LD; crawl-compare and the page-map and sitemap gates pass it; the existing never-slash convert fixtures pass crawl-compare with no fixture edit. Proof: a `dev-build-emdash/test` convert case plus a worker test beside `dev-build-astro/test/emdash-kit/worker-redirects.test.ts`.
2. A fixture whose static titles are `meta.title` alone converts to the same titles on collection and kept static routes; the default fixture keeps `Title | Site`; a fixture with both forms stops at convert-fit naming the mixed pages.
3. A static page with robots `noindex, follow` converts to a page with robots `noindex`, no canonical and no sitemap entry; crawl-compare passes it, and still reports a page whose static robots says `nofollow` while EmDash does not. The EmDash sitemap gate passes on that converted site and still fails a listed noindex page, a listed collection sitemap route and a missing social image.
4. With both an EmDash `dist/` and `dist-static/` present, convert-fit and build-seed read `dist-static`.
5. An unknown slug under each of the four routes answers 404 with the site's 404 page HTML carrying robots noindex, in the kit e2e (`dev-build-astro/test/emdash-kit/e2e.spec.ts`, its status-only 404 case extended) and in the production crawl (`dist-emdash/404.html` is that page for an unknown path under the rest route).
6. Rendered `/_image` URLs from the kit adapters carry `q=80`. Proof: `dev-build-astro/test/emdash-kit/adapters.test.ts`.
