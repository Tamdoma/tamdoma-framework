# Check, slot C: emdash-static-parity final shape and leaves

## 1. Final shape (mechanism/contract errors only)

- **`forks/seed-fits-emdash.md`**: no correction.
- **`forks/static-head-and-urls.md`**:
  1. **K1 / P10 misses editor-added menu items**: P10 checked only seeded `type: "custom"` items (`menus/index.ts:294-295`). Editor-added `page`/`post`/`collection` items still use the route's `{ trailingSlash: "never" }` (`pattern-emdash-{404,home,entry,rest,offer,offer-variant}-route.astro`), forcing slashless URLs on always-slash sites (and omitting it reads Astro's `'ignore'` via `menus/index.ts:49,62-71`). Passing `staticBuild.trailing_slash` fixes both.
  2. **7a (`expectedPages`) fails `SITEMAP_DIRTY_LOC` on always-slash sites under `format: "file"`**: `_shared/libraries/file-route/index.js:48-68` (`fileUrl`) never appends `/` to `*.html` (`shapePathname("about.html")` is `"/about"`, so `:62` `shape.endsWith("/")` is false even with `trailing_slash: "always"`). `verify-sitemap.js:25,237` will fail every non-home route unless `crawl-compare.ts` writes directory layout (`about/index.html`) and `format: "directory"` when `trailing_slash === "always"`.
- **`forks/production-compare.md`**:
  1. **3a (`skip type="module"`) misses half of `#887`**: `node_modules/astro/dist/runtime/server/scripts.js:34-36` emits Astro's `astro-island` runtime and client-directive loaders as plain `<script>` tags (no `type="module"`). P2 missed them because `test/fixture` has no islands.
  2. **`#888` follow-ons dropped**: Under P11 `wrangler dev --local`, Cloudflare `ASSETS` answers `public/_redirects` sources before the Worker renders, failing `crawl-compare` (`COMPARE_MISMATCH`) and `verify-page-map.js:66-74` (`PAGE_MAP_EXTRA_ROUTE` on redirected routes; `PAGE_MAP_MISSING_ROUTE:/404` when `.page-map.json` omits `/404`).

## 2. Leaf review (implementer blockers + replacement text)

### `seed-fits-emdash`
1. **Root bucket label trailing colon (`brief.md:6,18`)**: A multi-bucket family with `parent === ""` (e.g. `pages` + `pages_about` in `fixture-root-routes`) emits `"Pages: "`.
   - *Replace `brief.md:6`*: `Bucket labels (build-seed.ts): a family with more than one bucket labels its root bucket (empty parent) <family label> and each non-root bucket <family label>: <parent path>.`
2. **Unlisted outdated test (`design.md:29`)**: `dev-build-emdash/test/build-seed.test.ts:154` asserts `["standardna", "odredišna"]` on the `lang="en"` fixture and turns red under 3a.
   - *Add to `design.md:29`*: `The English assertion in build-seed.test.ts:154 (["standardna", "odredišna"]) is outdated by 3a and changes to ["standard", "landing"] with that reason.`

### `static-head-and-urls`
1. **Criterion 1 + 3 cannot pass without `crawl-compare` directory layout (`brief.md:6,21,23`)**: Per Final shape #2 (`file-route/index.js:48-68`), `crawl-compare.ts:182-188,367` must emit `format: "directory"` + `<route>/index.html` for `trailing_slash === "always"` (and `serveApproved` `:154-175` + route fetches must match the carried slash form).
   - *Replace `brief.md:6` sentence 1*: `The kit astro config, routes, sitemap, worker and crawl-compare (its .build-origin.json format/trailing_slash and fileForRoute: <route>/index.html + format "directory" when always, <route>.html + format "file" when never) read that file.`
2. **Missing `Owned` files & menu contradiction (`design.md:40-41`)**:
   - `kit/emdash/sitemap-builder.ts` and `kit/emdash/pattern-emdash-sitemap-route.ts` are omitted from `Owned` (needed for criterion 1 "sitemap URLs keep the slash").
   - `dev-build-emdash/scripts/lib/route-families.ts` (`rewriteStaticRoute`, `:226` hard-codes `pageTitle + ' | ' + siteName`) is omitted from `Owned`, breaking criterion 2 on kept/storefront routes.
   - `dev-build-astro/test/emdash-kit/site/` (`src/emdash/static-build.json`, `src/worker.ts`, `src/pages/*`) is omitted from `Owned`; brief says missing `static-build.json` fails the build, and `e2e.spec.ts` / `worker-response.test.ts` run against `emdash-kit/site/`.
   - `design.md:40` owns `404 route menus` while `:41` says `menus need nothing`.
   - *Replace `design.md:40` additions*: add `kit/emdash/sitemap-builder.ts`, `kit/emdash/pattern-emdash-sitemap-route.ts`, `dev-build-emdash/scripts/lib/route-families.ts` (`rewriteStaticRoute` title flag only), `dev-build-astro/test/emdash-kit/site/` (fixture `static-build.json` + synced worker/routes); replace `404 route menus` with `all six routes' getMenuWithCacheHint trailingSlash option` (or delete if K1 stands).

### `production-compare`
1. **Missing `Owned` files breaking `baseline.test.ts` and non-Tailwind installs + wrong test path (`design.md:37`)**:
   - Adding Tailwind packages to `EMDASH_BASELINE` fails `dev-build-astro/test/emdash-kit/baseline.test.ts:15-35` unless `dev-build-astro/kit/emdash/pattern-package.emdash.json` and `baseline.test.ts` are updated.
   - `write-profile.ts:568-575` copies `EMDASH_BASELINE` keys explicitly, so restricting `write-profile.ts` to `(extractLayoutMarkup only)` blocks installing Tailwind on sites without it.
   - `test/normalize.test.ts` does not exist; the path is `dev-build-emdash/test/unit/normalize.test.ts`.
   - *Replace in `design.md:37`*: `dev-build-emdash/test/unit/normalize.test.ts`; widen `scripts/write-profile.ts` to `(extractLayoutMarkup and EMDASH_BASELINE package writes)`; add `dev-build-astro/kit/emdash/pattern-package.emdash.json` and `dev-build-astro/test/emdash-kit/baseline.test.ts`.
2. **Brief vs Design contradiction on banner strip (`brief.md:6` vs `design.md:37`)**: `brief.md:6` puts the rolldown banner strip in `lib/normalize.ts`, while `design.md:37` puts it in `lib/compare.ts`.
   - *Replace `brief.md:6-7`*: move the banner-strip clause from `lib/normalize.ts` (`:6`) to `lib/compare.ts` (`:7`, inside `scriptSources` on `type="module"` inline bodies).
3. **Island runtime missing from script capture (`brief.md:8,19`)**: Skipping `type="module"` alone leaves Astro's plain `<script>` island runtime duplicated (`astro/dist/runtime/server/scripts.js:34-36`).
   - *Replace `brief.md:8`*: `write-profile's layout capture (write-profile.ts extractLayoutMarkup) skips Astro-emitted scripts: type="module" scripts plus Astro's inline island runtime (astro-island custom element and client directive loaders).` Extend criterion 3 to include an inline island runtime `<script>`.
4. **Missing `#888` follow-ons + CSS MIME in `serveApproved` (`brief.md`, `design.md:37,40`)**: `verify-page-map.js` and `verification-gates.json` are unowned (`design.md:40` leaves redirected routes open), and `crawl-compare.ts:136-147` (`contentType`) lacks `.css` -> `text/css`.
   - *Add to `brief.md` What + Done-criteria and `design.md:37` Owned*: `crawl-compare.ts` records `public/_redirects` non-200 sources under `redirected` in `.compare-report.json` (and serves `.css` as `text/css; charset=utf-8` in `serveApproved`); `dev-build-astro/scripts/verify-page-map.js` adds `--runtime emdash` (exempting `/404` and `redirected` routes), wired in `dev-build-emdash/verification-gates.json` (`page-map` gate).
