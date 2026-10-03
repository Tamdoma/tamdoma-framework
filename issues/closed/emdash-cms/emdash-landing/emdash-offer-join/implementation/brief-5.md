# Brief 5 (U5): routes, preview compare, publish and served checks

## 1. Goal
Plan D8, D11, D12, D15, I7. Extend `scripts/add-offer.ts` with the `routes` and `publish` steps and CLI modes. Wave 3, runs beside U6 (which owns `end-offer.ts`). U1, U2, U4 are on your base.

## 2. Numbered acceptance criteria
1. `writeOfferEntryId` writes `offers[toSchemaSlug(slug)]` into `src/emdash/entry-ids.json` with the entry id from the receipt (step `entry_id`), keeps every other key and the existing first offer's id byte for byte, and on resume requires the same id: a different id throws `ENTRY_ID_CONFLICT` and writes nothing. No id is written twice.
2. `add-offer-routes` writes through `offerRouteWrites({slug, shape: "index", staticOrigin, existingFiles})` from `lib/offer-routes.ts`: `src/pages/<slug>/index.astro` and `src/pages/<slug>/v/[variant].astro` from the kit patterns (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-route.astro`, `pattern-emdash-offer-variant-route.astro`), the two `routeRules` lines in `astro.config.mjs`, and it deletes the static page files the result lists. Apply `deletes` before `writes` (a path can be in both, plan I6). Everything goes into ONE commit through `commitExactFiles({project_root, files, message})` from `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` (route files, deleted static files, `astro.config.mjs`, `entry-ids.json`), step `route_commit` records the commit sha. A resumed run with the commit done makes no second commit.
3. A test asserts no file under `src/components/` or `src/layouts/` of the project calls `Astro.cache.set` after the run (`Astro.cache.set` is allowed only in route frontmatter).
4. `previewCompare` (D11): `api.previewUrl(collection, id)` returns a relative url. Resolve it against the hub base url and load the offer route and each variant route with the same `_preview` value in headless Chromium (Playwright, trace on, no video). Each response must carry `cache-control: private, no-store`. Capture each with `capturePage` and compare it with the approved static capture through `comparePages(emdash, approved)` from `lib/compare.ts`, unchanged. The approved side is the static build of the same routes from the pre-run commit. Any issue throws `PREVIEW_MISMATCH` before publish and keeps both captures and the trace in `<evidence-dir>/preview-compare/`. On success write `preview-compare.json` (routes, `_preview` value redacted to its first 6 chars, capture paths, `ok: true`). Step `preview_compare`.
5. `publishEntry` (D12): `getEntry` for the current `_rev`, then `publish(collection, id, rev)`. Evidence records entry id, `_rev` and `updated_at` and never `published_at`. Step `publish`. A resume after a done `publish` step does not publish again (read the entry back and require it published).
6. `servedChecks` (D12): anonymous `GET /<slug>` and each variant path return 200 and match the static capture. Every running offer's routes (every other collection route in the offer group from `existingOfferRoutes` plus the hub's other served routes you can list from the manifest or `entry-ids.json`) return 200 and match the `captureSite` taken before the run (`captures_before` in the receipt, from U4), compared with `compareSites` with the new offer's own routes declared as additions (`DeclaredAdditions`, see `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`). Poll up to 60 s per route. Write `served-checks.json`. Step `served_checks`. Store the after-captures in `captures_after`.
7. CLI modes `routes` and `publish` added to the existing lookup table: `bun add-offer.ts routes|publish --project --workspace --offer --site-url --evidence-dir [--composition-maps]` with the same flags U4 uses (read `cliMain` in the file). `routes` needs the receipt to hold `draft_entry` and `entry_id` done, else a named error. `publish` needs `route_commit` done, else a named error. `publish` runs `preview_compare`, `publish`, `served_checks` in that order and stops at the first failure. Both write the receipt after every step and resume from it.
8. Everything U4 exports keeps its signature. Reuse its helpers (`readReceipt`, `writeReceipt`, `recordReceiptStep`, `isDone`, `verifyReceipt`, `createHubApi`, `loadOfferSource`, `existingOfferRoutes`, `manifestSlugs`). Add no second receipt reader or API factory.
9. Tests in `test/add-offer-publish.test.ts` (new), real EmDash from `test/helpers/offer-hub.ts` (read-only for you). Put any harness helper you need in the new file `test/helpers/offer-hub-publish.ts`. Each test fails for one named reason: route files generated from the kit template with `entryIds.offers[toSchemaSlug(slug)]`; the no-`Astro.cache.set` assertion; first offer's id unchanged in `entry-ids.json`; stop after the entry-id write then resume writes the same id and no second one; `ENTRY_ID_CONFLICT` on a changed id; preview compare with one matching and one changed block (the changed block stops before publish and both captures stay in the evidence folder); publish records `_rev` and `updated_at`; served checks pass for the new offer and the running offer on the fixture. Timeout 900 s per test.

## 3. Read-first list
- `.claude/skills/dev-build-emdash/scripts/add-offer.ts` (all of it), `lib/offer-routes.ts`, `lib/compare.ts` (`capturePage`, `comparePages`), `lib/emdash-api.ts`, `test/add-offer.test.ts`, `test/helpers/offer-hub.ts`.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-route.astro`, `pattern-emdash-offer-variant-route.astro`, `schema-slug.ts`, `local-dev.ts`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`captureSite`, `compareSites`, `DeclaredAdditions`), `repo-provision.ts` (`commitExactFiles`).
- `.claude/skills/dev-build-emdash/subroutines/add-offer/add-offer-routes.md` and `add-offer-publish.md` (the docs for your CLI modes).
- `plan.md` D8, D11, D12, I5-I9. `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
Edit `.claude/skills/dev-build-emdash/scripts/add-offer.ts`. New `test/add-offer-publish.test.ts` and `test/helpers/offer-hub-publish.ts`.
Owned paths: those three. Shared test resource: your own local EmDash per test (own copy, own port). U6 runs beside you and edits only `scripts/end-offer.ts`, `test/end-offer.test.ts` and `test/helpers/offer-hub-end.ts`. Export new functions with the plan names: `writeOfferEntryId`, `previewCompare`, `publishEntry`, `servedChecks`, plus the step runners the CLI needs.
The approved static capture: the hub's fixture project is built from static sources first. Build the static site of the same fixture routes (the pre-conversion sources, `astro build`, serve `dist` locally with a minimal static server) and capture the offer routes from it. If building the static side for `autumn-promo` is not possible in the fixture, return a mismatch with the exact reason, do not weaken the compare.

## 5. Do-not, reasons and exceptions
- Do not edit `emdash-api.ts`, `offer-content.ts`, `offer-routes.ts`, `build-seed.ts`, `write-profile.ts`, `fill-local.ts`, `end-offer.ts`, `test/helpers/offer-hub.ts`, `test/add-offer.test.ts` (its tests must keep passing unmodified) or any `dev-cf-workers-deploy` file. Reason: other units and later waves depend on their shape. Exception: a real defect you prove with a failing test and report, with the smallest fix, no interface change.
- Do not add DELETE, retry or fallback code. Exception: none. Do not weaken a comparison to make it pass: a real difference stops the run.
- Do not deploy, push or touch any remote. The deploy phases belong to `dev-cf-workers-deploy`.
- Never open, print, append to or write `.env` or `.env.*`. Fixtures use the dev-bypass token.
- If Playwright Chromium cannot launch in this environment, say so with the error and return a mismatch. Do not mock the browser.
- Use `$TMPDIR` and delete leftovers. Stop every dev server you start.
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.
Reasons and exceptions above stay attached to each exclusion.

## 6. Ordered steps
1. `writeOfferEntryId` and the `routes` step with their tests (red, then green).
2. Static-side build helper and `previewCompare` with the match and changed-block tests.
3. `publishEntry`, `servedChecks`, CLI modes.
4. Run changed tests. Run each real-server file once.
Advisory size: 3 files, under 100 turns.

## 7. Commands
`bun install --frozen-lockfile` first. Then:
`bun test ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts --timeout 900000`
`bun test ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/unit --timeout 900000`
`AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`
Strict typecheck on your changed TypeScript files with the `skills:typecheck` flags in `package.json`. Record wall time of each real-server run.

## 8. Done-when, evidence and report
Every criterion proven, pasted output. Commit only your chunk with a plain message, no co-author or attribution line, and return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands, results, wall time>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
