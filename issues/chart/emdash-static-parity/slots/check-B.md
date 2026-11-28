# Check B: emdash-static-parity final shape and leaves

Slot B, 2026-11-28, main 3349fa3e73. Errors only. S = `.claude/skills/dev-build-emdash`, A = `.claude/skills/dev-build-astro`. P-ids are the probe record's.

## 1. Final shape

### forks/seed-fits-emdash.md
- E1 (question 1). The removed `?? schemaSlug` fallback also fires for names with characters outside `^[a-z][a-z0-9_]*$` (`A/kit/emdash/schema-slug.ts:9-15`, swallowed at `S/scripts/lib/route-families.ts:323-329`). After the fix those buckets would report `COLLECTION_SLUG_TOO_LONG`, which is false. Replace "convert-fit reports `COLLECTION_SLUG_TOO_LONG`" with: "convert-fit reports `COLLECTION_SLUG_TOO_LONG` for a length failure and `COLLECTION_SLUG_INVALID` carrying `toSchemaSlug`'s message for any other failure."
- E2 (question 4). `mapSectionsToSchema` also feeds add-offer (`S/scripts/add-offer.ts:190-194`), which creates a collection on a filled site. So 4a reaches live sites through every new offer, not only new builds. Add to 4a: "New offer collections on filled sites also get drafts and revisions. The add-offer suites are named in the done-criteria."

### forks/static-head-and-urls.md
- E3 (question 6, correction K1). P10's own limit: only custom menu items were observed. The twelve literal `{ trailingSlash: "never" }` calls stay, and that option does drive content, collection and taxonomy items (P10 cause line, `menus/index.ts`). A page item an editor adds on an always-slash site renders slashless and costs a 307 per click. Not a compare failure, so state it: add to the pitfalls "Limit: menu items an editor adds as page references render slashless on always-slash sites (P10 limit). Not fixed here."
- E4 (question 7). `expectedPages` cannot be reused whole. `findLocProblems` fails any loc not in `expectedUrls` (`A/scripts/verify-sitemap.js:25`), and those URLs are built from the dist record's `site`, which for `dist-emdash` is the crawl origin (`S/scripts/crawl-compare.ts:361`). The EmDash sitemap's locs carry the build's site, not that origin, unless both are forced equal. Today's EmDash branch compares pathnames only (`verify-sitemap.js:517`). Replace "reuses `expectedPages` over dist-emdash" with: "takes the indexable route set from `expectedPages` over dist-emdash and compares pathnames, as the EmDash branch does today. It does not compare full URLs."
- E5 (question 8, #894). The kit e2e runs `astro dev` (`A/test/emdash-kit/e2e.spec.ts:200`), P5 observed one route in a production build, and P5's limit says the rewrite inside `[slug].astro` was not tested. The catch-all rest route is the untested case. No text change in the fork. See L2-c.

### forks/production-compare.md
- E6 (question 3). 3a covers half of #887. The report names two kinds: island runtime and module scripts. Astro's island runtime is a classic inline script, and P2's fixture has no island (`grep client: S/test/fixture/src` is empty). A site with one island on every page still ships the runtime twice, and the production compare then fails with no fix in the leaf. Replace 3a's first sentence with: "The layout capture skips `type="module"` scripts (observed P2) and Astro's island runtime scripts. The island rule is written from one static build of a fixture with an island, made in the leaf, never from memory."
- E7 (question 1, K3). P11's build needs `SITE` set (probe Setup: without it `SITE_URL_MISSING`), and the same port is baked into `EMDASH_SITE_URL` and used by the serve. Add to 1a: "The compare picks the port first, then builds with `SITE` and the local config at that origin, then serves on that port."

## 2. Leaf review

### seed-fits-emdash
- L1-a brief What, bullet 1: apply E1's replacement text. Criterion 1 add: "a bucket whose parent has a character the schema slug rule refuses stops with `COLLECTION_SLUG_INVALID`".
- L1-b criterion 5 cannot be judged as written. `S/test/content-update.test.ts:183-186` says the other tests in that file prove behaviour on the seo-only seed. With the new default they run a different product. Replace the last clause with: "`client-acceptance.test.ts`, `content-update.test.ts`, `add-offer.test.ts` and `add-offer-publish.test.ts` pass with the seed patches deleted. A test that asserted the seo-only save path is rewritten to the draft path with that reason, not deleted."
- L1-c design Owned: add `S/test/add-offer*.test.ts` and name `S/scripts/add-offer.ts` under Consumers (E2).
- L1-d criterion 4 "with `standard` as the default": the default is the literal at `S/scripts/build-seed.ts:405`, a second place beside `:323`. Add to What, kind bullet: "both `:323` and the default at `:405` read the catalog".

### static-head-and-urls
- L2-a brief What, sitemap bullet: apply E4's replacement text. Criterion 3 then holds.
- L2-b brief What, noindex bullet names `seoFor`, which sees only the data file (`S/scripts/lib/offer-content.ts:204-207`). No `robots` or `noIndex` key exists in the kit page data template or the fixture data (grep, empty). The fork says "from the static robots value". Replace with: "build-seed sets `seo.noIndex` when the route's page in `dist-static` carries a robots meta containing `noindex`. The route's HTML is the source, the data file is not."
- L2-c criterion 5 proves dev only. Add: "and the production crawl's `dist-emdash/404.html` is that page for an unknown path under the rest route. Proof: crawl-compare run." This is a real dependency on production-compare, or on `--base-url`. Also name the owner of the dead fallback at `S/scripts/crawl-compare.ts:347-351`: add it to this leaf's Owned.
- L2-d design Owned lists "404 route menus". K1 removed the menu change. Delete those three words. Brief bullet 2 says "routes ... read that file": replace with "the SEO helper reads the title flag". Routes read nothing else.
- L2-e brief bullet 1: write-profile must put `static-build.json` on two lists the brief does not name. Kit and written files are enumerated by hand (`S/scripts/write-profile.ts:399`, `S/scripts/export.ts:113-119`). A new kit helper file must join the `:399` list. If the helper goes into `adapters.ts`, nothing joins. State: "the SEO helper lives in `adapters.ts`", which removes the open item about the upgrade copy list.
- L2-f criterion 1 "sitemap URLs keep the slash" has no owner mechanism. Design leaves "how sitemap-builder reads it" open while the criterion depends on it. Add `A/kit/emdash/sitemap-builder.ts` and `pattern-emdash-sitemap-route.ts` to Owned.

### production-compare
- L3-a criterion 1 cannot pass on the current fixture. Its static `dist/index.html` has 4 scripts and no module script (`grep -o '<script[^>]*>' S/test/fixture/dist/index.html`), while the EmDash production page has 5: the kit layout's own motion script (`A/kit/emdash/pattern-emdash-layout.astro:163`, P2). Under `astro dev` the fifth was a `?astro&type=script` URL that normalize stripped. Add to Owned: "the three convert fixtures' `dist/` trees, rebuilt from their sources so the static pages carry the layout's module script". The same rebuild gives criterion 3 its fixture.
- L3-b criterion 3: add "and a fixture with one island on every page serves the island runtime once" (E6).
- L3-c design, P11 shape: apply E7's text. Without `SITE` the build halts.
- L3-d wrong path: `test/normalize.test.ts` is `S/test/unit/normalize.test.ts`. The fork's `normalize.test.ts:56-105` has the same wrong path.
- L3-e brief bullet 5 and Owned: `EMDASH_BASELINE` alone changes nothing. write-profile copies it key by key (`S/scripts/write-profile.ts:566-575`) and `A/kit/emdash/pattern-package.emdash.json` is a second list. Owned says write-profile is "`extractLayoutMarkup` only". Replace with: "`write-profile.ts` (`extractLayoutMarkup` and the package merge), `kit/emdash/pattern-package.emdash.json`". State the version rule: "a project's own Tailwind version is kept. The baseline version is written only when the dependency is absent."
- L3-f criterion 4 first half can fail on main and pass after. Its second half needs a fixture with `@import "tailwindcss"`. No fixture has one (P2 Setup: `app.css` is one `body` rule). Add to Owned: "one convert fixture whose `app.css` starts with `@import "tailwindcss"`".
- L3-g Exclusions call the overlap with static-head-and-urls "not a dependency". L2-c makes it one in one direction: static-head's criterion 5 needs the production crawl. Order: production-compare first.

No correction: seed-fits questions 2, 3, 5. static-head questions 1-5. production-compare questions 2, 4, 5.
