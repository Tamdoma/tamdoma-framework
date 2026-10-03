# Brief 2 (U2): share offer mapping and route writing with the first-offer conversion

## 1. Goal
Plan D4 and D8 (route part). `add-offer` must use the same offer mapping and route-file rules as the first-offer conversion. Move that existing logic out of `build-seed.ts` and `write-profile.ts` into two libs, keep both scripts' behavior identical, and make the route writer able to emit the `index.astro` shape. Wave 1, no prerequisites.

## 2. Numbered acceptance criteria
1. `scripts/lib/offer-content.ts` exports the offer mapping now private to `build-seed.ts`: building an offer's schema plan (collection + block types + fields via `mapSectionsToSchema`, group `OFFER_GROUP`, `urlPattern "/"+slug`, SEO supported) and building the offer's entry data from `src/offers/<slug>/data/pages/<slug>.json` plus its composition (`buildPageEntry` and what it needs: content context, image tracking, repeater and row field mapping, hero title, SEO), and the media plan list (`MediaImage`, images with `where` and alt). `build-seed.ts` imports and calls them. Exported names: `planOfferCollection`, `buildOfferEntry`, `offerMediaPlan`; keep other helper names as they are in `build-seed.ts`.
2. `scripts/lib/offer-routes.ts` exports `offerRouteWrites(input)` returning the files to write for one offer (route file and variant route file from the kit patterns `pattern-emdash-offer-route.astro` and `pattern-emdash-offer-variant-route.astro`, `[OFFER_SLUG]` replaced, site URL pinned the way `write-profile.ts` does with `pinSiteUrl`), the two `routeRules` lines, and the static page files to delete. Input names the shape: `{slug, shape: "flat" | "index", staticOrigin}`. `flat` writes `src/pages/<slug>.astro` (today's first-offer shape, byte-identical output). `index` writes `src/pages/<slug>/index.astro` with every `../emdash/`, `../layouts/`, `../components/` import deepened by one `../` so it resolves. Variant route is `src/pages/<slug>/v/[variant].astro` in both shapes. `write-profile.ts` calls `offerRouteWrites` with `flat`.
3. Behavior unchanged: `test/build-seed.test.ts`, `test/write-profile.test.ts`, `test/unit/block-mapping.test.ts`, `test/route-fidelity.test.ts`, `test/fill-local.test.ts` keep passing with no edits to them (fill-local uses a real EmDash and may take minutes; run it last).
4. New unit tests: `test/unit/offer-content.test.ts` (slug pair `spring-sale` + role `body-prose` gives collection `spring_sale` and block type `spring_sale_body_prose`; the plan has group `Offers`, supports `seo`; an offer entry built from `test/landing` has the hero fields and one block; media plan lists the hero image) and `test/unit/offer-routes.test.ts` (`flat` output equals what `write-profile.ts` produced before: compare to the kit pattern text with `[OFFER_SLUG]` replaced; `index` output has deepened imports and resolves the same targets; both shapes list the two routeRules lines; delete list names `src/pages/<slug>.astro`, `src/pages/<slug>/index.astro` and `src/pages/<slug>/v/[variant].astro` only when they exist as inputs).
Use `.claude/skills/dev-build-emdash/test/landing/` as the offer source.

## 3. Read-first list
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts`: lines 281-465 (`ContentContext`, `trackImage`, `mapRepeaterItems`, `mapRowFields`, `blockSlugFor`, `heroTitle`, `seoFor`, `buildPageEntry`), 496-560 (offer plan in `main`), 640-652, 780-860 (media plan).
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` lines 520-560 and `pinSiteUrl`.
- `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts`, `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-route.astro`, `pattern-emdash-offer-variant-route.astro`, `schema-slug.ts`.
- `.claude/skills/dev-build-emdash/test/landing/` (offer fixture) and `test/build-seed.test.ts`, `test/write-profile.test.ts`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
- Move (cut and paste, no rewrite) the offer-mapping functions to `scripts/lib/offer-content.ts` and the offer route generation to `scripts/lib/offer-routes.ts`. Export only what `build-seed.ts`, `write-profile.ts` and the later `add-offer.ts` need. Page-collection mapping that also serves non-offer pages stays shared: if `buildPageEntry` serves both pages and the offer, the lib exports it for both callers.
- Edit `scripts/build-seed.ts` and `scripts/write-profile.ts` to import them.
- Add the two unit test files.
- Owned paths: `scripts/build-seed.ts`, `scripts/write-profile.ts`, `scripts/lib/offer-content.ts`, `scripts/lib/offer-routes.ts`, `test/unit/offer-content.test.ts`, `test/unit/offer-routes.test.ts`. No shared test resource (fill-local starts its own temp site on its own port).
- `add-offer.ts` (wave 2) will call: `planOfferCollection({offerSlug, sections, blockMap, labels})`, `buildOfferEntry(...)`, `offerMediaPlan(...)`, `offerRouteWrites({slug, shape: "index", staticOrigin})`. Make these callable without the CLI args object.

## 5. Do-not, reasons and exceptions
- Do not change any generated output of the first-offer flow: its tests and live launches depend on it. Exception: none.
- Do not refactor beyond the move: the diff must stay a move plus the `shape` option. Exception: none.
- Do not duplicate logic into a second copy: the point is one rule owner. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
Reasons and exceptions above stay attached to each exclusion.

## 6. Ordered steps
1. Run the existing tests named in criterion 3 on the untouched code (green baseline, note times).
2. Write the two new unit test files (red, imports missing).
3. Do the move; rerun criterion 3 tests and the new tests.
4. Run the changed-tests command.
Advisory size: 6 files, under 30 turns.

## 7. Commands
`bun test ./.claude/skills/dev-build-emdash/test/unit/ ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-emdash/test/write-profile.test.ts ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` then `bun test ./.claude/skills/dev-build-emdash/test/fill-local.test.ts --timeout 900000` then `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`. Run `bun install --frozen-lockfile` first in your worktree.

## 8. Done-when, evidence and report
All criteria proven, pasted output, `git diff --stat` showing a move. Commit only your chunk and return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
