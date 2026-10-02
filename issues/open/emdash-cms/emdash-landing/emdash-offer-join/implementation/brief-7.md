# Brief 7 (R1): block registry, entry SEO and one test fix for add-offer

## 1. Goal
Plan I10 (M1, SEO, M2), D8, D11. Waves 1-3 are on your base. Make a new offer render and match its static page.

## 2. Numbered acceptance criteria
1. The `routes` step registers the new offer's block types in `src/emdash/block-registry.ts` inside the same one commit as the route files. For each section of the offer's composition, the registry gets `<toSchemaSlug(offer_slug)>_<toSchemaSlug(row.blockType)>: <Component>` mapped to the section's `src/components/<comp>.astro`, imported the same way `build-seed.ts` `renderRegistryFromMap` does (reuse `toCompImportName`, move it to a lib if it is private, keep `build-seed` output byte-identical). Existing keys and imports stay untouched, the `hero` key is not changed, an already-present key is not duplicated (idempotent on resume). A missing component file throws `BLOCK_RENDERER_MISSING` before any write, the code `build-seed.ts` uses.
2. Real proof: after `routes`, `GET /<offer>` on the real hub returns HTML that contains the offer's section content (not an empty body) and the hub log has no `no component registered for block type`. Add that as a test in `add-offer-publish.test.ts`. Remove the registry workaround from `test/helpers/offer-hub-publish.ts` (the harness registers the two block types in its baseline commit today) so the test proves the real step.
3. `createDraftEntry` sets the entry SEO for the offer the way `fill-local.ts` does for the first offer (find how it applies `.emdash/seo-plan.json` / `ctx.seo`: route, field and shape). Reuse that path. If `EmDashApi` lacks the needed method, add the smallest typed method to `scripts/lib/emdash-api.ts` with the route and body shape taken from `fill-local.ts`, plus a request-shape test in `test/unit/emdash-api.test.ts`. No DELETE.
4. Test: the approved static side built by the publish harness carries a meta description, the draft entry carries the same SEO, and `previewCompare` passes (today the harness static pages omit the description). The changed-block test keeps failing with `PREVIEW_MISMATCH`.
5. `test/add-offer.test.ts` "an unknown mode word exits 1 with UNKNOWN_MODE" uses `bogus` instead of `publish`. No other change to that file.
6. Existing tests stay green: `add-offer.test.ts`, `add-offer-publish.test.ts`, `unit/`, `build-seed.test.ts`, `write-profile.test.ts`, `fill-local.test.ts`.

## 3. Read-first list
`scripts/add-offer.ts` (routes step, `createDraftEntry`, `loadOfferSource`), `scripts/build-seed.ts` lines 222-262 and 525-590, `scripts/fill-local.ts` (SEO apply), `scripts/lib/offer-routes.ts`, `offer-content.ts` (`ctx.seo`), `scripts/lib/emdash-api.ts`, `test/add-offer-publish.test.ts`, `test/helpers/offer-hub-publish.ts`, `plan.md` D8, I10. `/home/ivan/.claude/skills/implement-issue/ponytail.md`. All paths under `.claude/skills/dev-build-emdash/`.

## 4. Change list and interfaces
Owned: `scripts/add-offer.ts`, `scripts/lib/offer-routes.ts` or a new `scripts/lib/offer-registry.ts`, `scripts/build-seed.ts` (only to share the moved helper), `scripts/lib/emdash-api.ts` (only if SEO needs a method), `test/add-offer-publish.test.ts`, `test/helpers/offer-hub-publish.ts`, `test/add-offer.test.ts` (criterion 5 only), `test/unit/emdash-api.test.ts` (only with a new method), new unit test for the registry function. R2 runs beside you and owns `scripts/end-offer.ts`, `test/end-offer.test.ts`, `test/helpers/offer-hub-end.ts`: do not touch them. Keep every existing export signature.

## 5. Do-not, reasons and exceptions
- Do not add DELETE, retries or fallbacks. Do not weaken a comparison to pass. Reason: a real difference must stop the run. Exception: none.
- Do not change `build-seed.ts` output: its tests guard it. Exception: none.
- Never open, print, append to or write `.env` or `.env.*`. Use `$TMPDIR`. Stop every dev server you start.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A.

## 6. Ordered steps
1. Failing test for criterion 2 (blank page without the registry step), then the registry function and its unit test, then wire into the routes step.
2. SEO (criteria 3, 4) test first, then code. 3. Criterion 5. 4. Run the changed tests, each real-server file once.
Advisory size: 7 files, under 100 turns.

## 7. Commands
`bun install --frozen-lockfile` first. Then `bun test ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts ./.claude/skills/dev-build-emdash/test/add-offer.test.ts --timeout 900000`, then `bun test ./.claude/skills/dev-build-emdash/test/unit ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-emdash/test/write-profile.test.ts ./.claude/skills/dev-build-emdash/test/fill-local.test.ts --timeout 900000`, then `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`, and the strict typecheck of your changed files with the `skills:typecheck` flags. Record wall times.

## 8. Done-when, evidence and report
All criteria proven, pasted output. Commit only your chunk, plain message, no co-author or attribution line, return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands, results, wall time>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
