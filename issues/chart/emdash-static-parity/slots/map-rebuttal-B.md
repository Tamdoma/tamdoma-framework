# Rebuttal B: emdash-static-parity merged map

Slot B, 2026-11-28. Disagreements only. Tiers: [read] main, [dep] installed emdash 1.0.1, [inferred].
S = `.claude/skills/dev-build-emdash`, A = `.claude/skills/dev-build-astro`.

## F1 static-facts
- F1.1 no disagreement.
- F1.2 no disagreement.
- F1.3 no disagreement.
- F1.4 Against C's option (carry robots string and canonical rule per site). It adds two stored per-site values for a difference the compare already reports (`S/scripts/lib/compare.ts:397-406` [read]). `noindex, follow` and `noindex` mean the same, so a token compare removes the need. No new fact, tag stands.
- F1.5 no disagreement.
- F1.6 no disagreement.
- F1.7 I withdraw my option as written. EmDash's redirect middleware already tries the other slash form (`node_modules/emdash/src/astro/middleware/redirect.ts:79` [dep]). A slashless request for an EmDash redirect source would get my 307 first and the stored redirect second: two hops. On the static site `_redirects` wins before slash handling, so one hop. C's placement matches the static site.
  Missing constraints on C's option: convert only GET and HEAD, only a 200 with an HTML content type, never `/_emdash` or `/_image`. Drop the page's cache headers on the 307, or the edge stores a redirect under the page's cache tags [inferred]. The cost is one page render per slashless hit.
- F1.8 no disagreement.

## F2 seed-names
- F2.1 no disagreement.
- F2.2 no disagreement.
- F2.3 Fact missing, and it makes C's home unsafe as stated. `schemaSlugOf` swallows every `toSchemaSlug` throw and returns null (`S/scripts/lib/route-families.ts:323-329` [read]). The bucket name then falls back to the family slug (`:788`, `?? schemaSlug` [read]). If the 63 check throws inside `toSchemaSlug`, a too-long bucket silently takes the family's name and two buckets share one collection. The length check must be a convert-fit finding on the built bucket list, or the `?? schemaSlug` fallback must go first.
  Second fact: the 63 rule in core covers every slug type, not only collections (`node_modules/emdash/src/schema/registry.ts:2334-2343`, `${type} slug` [dep]). A constant in `schema-slug.ts` is correct in scope. Only the swallow is the problem.
- F2.4 no disagreement.
- F2.5 Against C's language ternary. `S/scripts/build-seed.ts:405` already holds a ternary whose two last branches return the same word [read]. A second language branch beside the label catalog is a second home for "which language".
- F2.6 I withdraw "own leaf, last, after an observation". The observation exists: `patchSeedSupports` adds drafts and revisions to every seo collection before fill (`S/test/client-acceptance.test.ts:189` [read]), and fill-local publishes after each PUT (`S/scripts/fill-local.ts:435-441` [read]). C's option stands.
  Missing fact for that leaf: `S/test/content-update.test.ts:183-186` says every other test in that file runs the seo-only seed "and prove production behavior". Those tests change meaning when the default changes, and the file belongs to launch-fleet's `first-boot-acceptance` leaf (E10). The leaf's done-criteria must name that suite.

## F3 kit-build
- F3.1 Against C's option (emit only when the project depends on `@tailwindcss/vite`). It adds a second config shape. Missing fact that affects mine: `A/kit/emdash/pattern-package.emdash.json` adds no Tailwind dependency, and convert-fit has no dependency check (grep `package.json|dependenc` in `convert-fit.ts` finds one comment, `:920` [read]). A project that removed Tailwind gets a failed import at build. That failure is loud, and the static kit package ships both packages (`A/kit/pattern-package.json:18-19` [read]). I keep "always", with no new check.
- F3.2 no disagreement.
- F3.3 Retag: B moves from 75 to 80. A's fact holds (E2): the static kit passes no quality, so 80 is the kit's value. 75 is one consumer's value and is recorded nowhere in the framework.
- F3.4 no disagreement.

## F4 production-compare
- F4.1 no disagreement.
- F4.2 no disagreement.
- F4.3 no disagreement.
- F4.4 no disagreement.
- F4.5 Both tags lack evidence. The crawl writes `404.html` today in both paths (`S/scripts/crawl-compare.ts:346,351` [read]) and the page-map gate passes today, though `A/scripts/verify-page-map.js` holds no `404` text at all (grep, 234 lines [read]). So something already exempts it, and the report's "wants an entry for the kit 404 page" is not explained by main. Tag both options "needs probe": run the gate once over a production crawl before choosing. Do not add a `--runtime` flag on the report's word.

## Off route candidate
- No disagreement with "no leaf here". Against C's "fix here incl. groups": the carve-out is a stated decision (`A/scripts/generate-emdash-block-map.ts:27-32` [read]) and E9 says no static site on main ships the section, so there is no fixture to prove a fix against.

## Split
- I withdraw 9 leaves. Five is enough, with two corrections.
- Real dependency missing from A's and C's lists: the script-capture fix and the Tailwind and stylesheet fixes can only be proved by the production compare. Under `astro dev` the duplicate script is stripped by `S/scripts/lib/normalize.ts:89-90` [read] and no CSS is read. compare-production must land before kit-config, and script capture belongs inside compare-production.
- #898 goes in the seed leaf (F2.6 above).
