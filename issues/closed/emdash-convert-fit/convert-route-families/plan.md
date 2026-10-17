# Plan: convert-route-families

debate: no — synthesized directly from brief and design.

## Acceptance criteria (from brief, verbatim scope)

1. A site with a `shop/[slug].astro` that has `prerender = false` and no `shop` template converts with that file byte-unchanged, and no `shop` collection, seed entry, route cache rule or export entry exists. Shown failing on the base revision first (the base overwrites the route).
2. A site with a `shop` template whose `shop/[slug].astro` has `prerender = false` is refused before any write, with the finding naming the family, the route and the template, listed together with any other fit findings.
3. A static `[slug]` family with no template, and a template with no matching route, are each a finding naming the family. The SSR family in criterion 1 and this static family are separate fixtures.
4. A site-owned SSR `src/pages/[slug].astro`, and a family or page path equal to the offer slug passed to write-profile, are each a finding before any write. The offer case is proven at write-profile, since launch-preflight has no offer.
5. A static family with a template converts as today: its entry route, collection schema, seed entries, route cache rule and export entries match the base revision's output for the current fixture.
6. `products` and `categories` routes are adapted as today and get no collection.
7. A kept static route that imports BaseLayout converts when the converter adapts it and the route is in `.page-map.json`; when either is not true it is a finding naming the route.
8. With the classification deliberately broken so it marks an SSR family as a collection, write-profile's staging step refuses the write naming the file, and nothing is written.
9. The convert route doc describes how families are classified and each finding's fix.

## Decisions

- **D1 — One scan module owns the classification.** New `scripts/lib/route-families.ts` exports `scanRouteFamilies(projectDir, compositionMapsDir, offerSlug)`. It reads `src/pages/` and `templates/*.json` (via `loadTemplateCompositions` from convert-shared; parse-failed files are excluded — `compositionFindings` already reports them), reads each family route's frontmatter for `export const prerender = false`, and returns families, the root `[slug]` decision, the drop-about decision, the converter write set, the data-import skip set, adapted kept routes, and findings. `predictedWritePaths` is deleted from convert-shared; the scan's `converterWrites` set replaces it (only consumer was `importFindings`).
- **D2 — SSR is read first and means kept.** A `src/pages/<dir>/[slug].astro` whose frontmatter declares `export const prerender = false`, is unreadable, or has a `prerender` value the reader cannot evaluate counts as SSR (A's rule). SSR + no template = kept untouched (`kept_ssr`); SSR + template = finding. Static + template = `collection`; static + no template outside products/categories = finding; products/categories = `storefront` regardless of templates. Family↔template match: `toSchemaSlug(dir) === templateType`. Template types `products`/`categories` are never "template with no route" findings.
- **D3 — find order inside `collectConvertFitFindings`.** The scan runs once; its findings append after `importFindings`. `importFindings(projectDir, offerSlug, skip)` takes the scan's `skipDataImports` set: predicted converter writes, every file under storefront dirs, adapted kept routes (their post-rewrite `src/data/shared` imports must not trip the rerun scan), and every SSR `src/pages/**` file (kept routes keep their data imports). Call sites of `collectConvertFitFindings` do not change.
- **D4 — Kept static route rule.** Candidates: every `src/pages/**.astro` that is not in `converterWrites`, not under a storefront dir, not an adapted storefront route, and not SSR. A candidate imports "a replaced file" when one of its import specifiers' basename is `BaseLayout.astro`, `Header.astro`, `MobileNav.astro`, `Footer.astro`, or `worker.ts`... (chrome + layout only; worker.ts is not a component import — excluded). Such a candidate converts iff `canRewriteStaticRoute(source)` (the `rewriteStaticRoute` null-guards extracted: imports BaseLayout and has a `<BaseLayout ... title=...>` match) AND its project-relative path appears in some `.page-map.json` entry's `sources`. Otherwise it is finding `KEPT_ROUTE_IMPORT_DROPPED`. On rerun, files already in `.emdash/written-hashes.json` are treated as converted, not kept candidates.
- **D5 — Collision rule.** Every `src/pages/**` path in `converterWrites` (always-written routes, root `[slug]`/`about.astro` when applicable, every collection family's `[slug].astro`, offer `writes` from `offerRouteWrites` when `offerSlug` non-null) that exists on disk with prerender false or unreadable is finding `ROUTE_OVERWRITES_SSR`. Independently, when `offerSlug` is non-null, an existing `src/pages/<offerSlug>.astro` file or `src/pages/<offerSlug>/` directory is finding `OFFER_URL_TAKEN` (a family or page path at the offer's URL; today silently skipped at the old `write-profile.ts:529`). Offer checks run only when `offerSlug` is non-null, so only write-profile can produce them, never launch-preflight.
- **D6 — write-profile reads the scan once and writes a record.** After the (now-clean) fit check, write-profile re-runs `scanRouteFamilies` (cheap, read-only) and drives its family loop, root `[slug]` decision, `dropAbout`, `routeRules`, and the storefront `rewriteStaticRoute` loop from it. `STATIC_FAMILIES` leaves this file. It then writes `.emdash/route-families.json`: `{version:1, families:[{dir,slug,kind}], adaptedRoutes:[...], pagesRouteWritten:boolean}` — unhashed, not in the written-ledger, rewritten each run.
- **D7 — fill-local and export read the record, not their own rule.** `fill-local.ts` replaces the `STATIC_FAMILIES` check with: `toSchemaSlug(dataFile family)` looked up in the record's families — `kind==="collection"` maps to that collection slug, anything else skips the entry. `export.ts` `computeWrittenPaths`: a family dir listed in the record pushes `[slug].astro` only for `collection`/`storefront` (variant + offer page only for `collection`); a dir absent from the record keeps today's variant/offer checks (offer-shaped dirs are not families). Missing/malformed record → `EXPORT_FAILED` / `FILL_INPUT_MISSING`; the record is validated on read (version 1, array shape, kind enum) before use (systemic 4a). This answers the design's open question: a record the writer produces, checked by its readers — no recompute, no new CLI input.
- **D8 — Staging backstop.** `put` gains: for any rel under `src/pages/` where the file exists on disk, read prerender — `false` or unreadable throws `CodedError("SSR_WRITE_REFUSED", <rel>)` at staging time, before the disk-write loop. The reader is the same helper the scan uses.
- **D9 — `rewriteStaticRoute` moves to `lib/route-families.ts` with a split `canRewriteStaticRoute(source)` predicate.** `rewriteStaticRoute` calls it, so the fit-time verdict and the write-time verdict cannot diverge. `convert-shared.ts` loses `predictedWritePaths` and `STATIC_FAMILIES` (its only users move here).
- **D10 — Finding codes.** `SSR_FAMILY_TEMPLATED`, `STATIC_FAMILY_NO_TEMPLATE`, `TEMPLATE_NO_ROUTE`, `ROUTE_OVERWRITES_SSR`, `OFFER_URL_TAKEN`, `KEPT_ROUTE_IMPORT_DROPPED` (findings) and `SSR_WRITE_REFUSED` (thrown backstop).

Design/brief note: the design's collector wording ("appends its findings, including the collision checks") is satisfied by D1+D3+D5 — one scan produces the family findings and collision findings; the collector appends them in existing order.

Known limitation (preserved, per skill rule): a kept SSR route may still import `BaseLayout`/chrome files the conversion replaces; the conversion keeps the file byte-unchanged per criterion 1 and does not adapt its imports — the route survives at SSR under `output: 'server'` but renders with the new layout contract. Not a finding under the locked scope (the kept-route rule is static-only by design).

## Read-first paths

- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — collector, `Attempt`, finding shape, `importFindings` skip logic.
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` — composition loaders, `predictedWritePaths`, `STATIC_FAMILIES`.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — family loop, root `[slug]` decision, `put`, `rewriteStaticRoute`, disk-write loop.
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts:264-280, 529-535, 566-575` — template iteration, `static-routes.json`.
- `.claude/skills/dev-build-emdash/scripts/fill-local.ts:45, 484-510` — `STATIC_FAMILIES` skip in page-entry-map.
- `.claude/skills/dev-build-emdash/scripts/export.ts:35, 128-180` — `computeWrittenPaths`.
- `.claude/skills/dev-build-emdash/scripts/lib/offer-routes.ts` — `offerRouteWrites` writes map.
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts:230-270` — `.page-map.json` consumption.
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts`, `test/helpers/index.ts` (`copyFixture`, `applyNegative`), `test/negative/write-profile/<CODE>/{files,delete.txt}`.
- `.claude/skills/dev-build-emdash/subroutines/convert.md` — finding table to extend.
- `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts` — `toSchemaSlug`.

## Interfaces

```ts
// scripts/lib/route-families.ts
export type RouteFamilyKind = "collection" | "storefront" | "kept_ssr";
export interface RouteFamily { dir: string; slug: string; kind: RouteFamilyKind; route: string; template: string | null }
export interface RouteFamilyScan {
  families: RouteFamily[];
  pagesRouteWritten: boolean;
  aboutDropped: boolean;
  converterWrites: Set<string>;     // posix project-rel paths conversion writes/removes
  skipDataImports: Set<string>;     // src/** paths importFindings must not flag
  adaptedRoutes: string[];          // kept static routes write-profile rewrites
  findings: FitFinding[];           // D10 codes
}
export function scanRouteFamilies(projectDir: string, compositionMapsDir: string, offerSlug: string | null): RouteFamilyScan;
export function canRewriteStaticRoute(source: string): boolean;
export function rewriteStaticRoute(source: string, routeFile: string, projectDir: string, siteTitle: string, staticOrigin: string | null): string | null;
export function existingRouteIsSsr(absPath: string): boolean; // file missing -> false; unreadable/prerender-false/unreadable-value -> true
```

`write-profile.ts` calls `scanRouteFamilies` after the fit check and writes `.emdash/route-families.json` (D6 shape). `put` calls `existingRouteIsSsr` for `src/pages/**` rels and throws `SSR_WRITE_REFUSED`.

## Waves

Tests, overlays, preload and plan.md are committed in this pass (owner: slot A). Workers implement product code only.

**Wave 1**
- U1 — owns `scripts/lib/route-families.ts` (new), `scripts/lib/convert-shared.ts` (drop `predictedWritePaths`, `STATIC_FAMILIES`). Lands the scan, prerender reader, `canRewriteStaticRoute`, moved `rewriteStaticRoute`, D10 finding texts. Prerequisite: none.

**Wave 2** (prerequisite: U1; shared test resource: `test/fixture` + `test/negative/write-profile/` overlays — read-only for all)
- U2 — owns `scripts/lib/convert-fit.ts` (compute scan, append findings, `importFindings` skip switch) and `scripts/write-profile.ts` (scan-driven loops, `put` backstop, record write, `rewriteStaticRoute` call site).
- U3 — owns `scripts/build-seed.ts` (family plans + recordSections iterate collection families; static-routes prefix check stays), `scripts/fill-local.ts` (record lookup replaces `STATIC_FAMILIES`), `scripts/export.ts` (record-driven `computeWrittenPaths`).
- U4 — owns `subroutines/convert.md` (classification description + six new finding rows) — needs only D10, no landed prerequisite beyond U1's codes; included here to keep waves ≤3.

U3 depends on the D6/D7 record contract pinned above, not on reading U2's diff; the JSON shape is verbatim in this plan.

## Criterion → observation mapping

| # | Boundary | Before → after | Failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | real `write-profile` run on fixture + SSR_FAMILY overlay; `build-seed` on the converted copy | SSR shop file overwritten (base: proven, recorded below) → byte-unchanged; `/shop/[slug]` absent from astro.config and `computeWrittenPaths`; build-seed collections `["pages","locations","site"]`, no shop content | regression of #186 item 4: SSR route destroyed, phantom collection | `akrogon run-check --name 'wp-route-families' -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'route-families'` and `... build-seed.test.ts -t 'route-families'` | minutes | classification, predictedWritePaths/converterWrites, seed collection logic |
| 2 | same runner, SSR_FAMILY_TEMPLATED overlay (adds templates/shop.json AND press static family) | exit 1 CONVERT_UNFIT naming family+route+template alongside STATIC_FAMILY_NO_TEMPLATE; hashTree unchanged | refused conversion writing entry route over SSR template family | same wp run-check | seconds | finding order, tree-immutability of refusal |
| 3 | STATIC_FAMILY_NO_TEMPLATE overlay (press/[slug].astro + templates/stores.json) | exit 1, both `STATIC_FAMILY_NO_TEMPLATE` (press) and `TEMPLATE_NO_ROUTE` (stores) name their family | collections inferred from directory names alone | same | seconds | family↔template match rule |
| 4 | SSR_ROOT_SLUG overlay (`src/pages/[slug].astro` prerender=false); OFFER_URL_TAKEN overlay (`src/pages/spring-sale.astro` + `--offer-slug spring-sale`) | exit 1 `ROUTE_OVERWRITES_SSR` / `OFFER_URL_TAKEN`; writes nothing | root `[slug]` overwrite (the #186 bug shape at root); silent offer skip at old :529 | same | seconds | converterWrites set, offerRouteWrites paths |
| 5 | converted fixture equality: `src/pages/locations/[slug].astro` === kit entry pattern transform (`pinSiteUrl` + `[COLLECTION]`→`locations`); seed collections/content equal base assertions | identical to base output for the fixture | classification changing existing conversion output | same (folded into T1/T8 + existing happy-path assertions) | minutes | entry-route pattern, seed schema |
| 6 | existing happy-path assertions (products/categories adapted, no collection) + T1 verifies `seo={seo}` in products route | unchanged storefront behaviour | storefront wrongly becoming collections or skipped | same | minutes | storefront set, rewriteStaticRoute loop |
| 7 | KEPT_ROUTE_ADAPTED overlay (team.astro + .page-map.json row) → converts, `seo={seo}`; KEPT_ROUTE_DROPPED overlay (legacy.astro Header-only, hidden.astro unmapped) → `KEPT_ROUTE_IMPORT_DROPPED` naming both | kept routes either adapted + mapped or refused | converted site silently 500s on kept routes using dropped imports | same | seconds | canRewrite verdict, .page-map sources check |
| 8 | SSR_FAMILY overlay + `bun --preload test/preload/ssr-family-as-collection.ts` forcing shop→collection | `put` throws `SSR_WRITE_REFUSED` naming `src/pages/shop/[slug].astro`; hashTree unchanged | the backstop only existing on paper — a broken classification writing over SSR | same | seconds | put guard, classification breakage |
| 9 | doc assertion: convert.md contains classification paragraph and every D10 code row | doc misses new finding codes/fixes | operators can't fix findings the tool emits | same | seconds | doc updates with code changes |

Base-revision evidence for criterion 1 (recorded, run on base 251f9e4e9 = current HEAD before this leaf): fixture + `src/pages/shop/[slug].astro` (`export const prerender = false`) → `bun scripts/write-profile.ts` exits 0, `wrote: src/pages/shop/[slug].astro`, diff shows the site's SSR source replaced by the kit `getEmDashEntry` entry route, and astro.config.mjs gains `'/shop/[slug]': { maxAge: 300, swr: 86400 }, // shop`. The leaf's T1 asserts the opposite end-state.

## Red-run records

Recorded before any product code (test files + overlays + preload committed first):

- `check wp-route-families: 1` — `implementation/check-wp-route-families-1792143120509-3514917.log`, 9/9 route-families tests red: criteria 2/3/4/6-conversion-converts (exit 0 where refusal expected), criterion 1 (`wrote: src/pages/shop/[slug].astro` in output), criterion 7 (`<BaseLayout seo={seo}` absent from kept team route), criterion 8 (preload module path `scripts/lib/route-families.ts` does not exist), criterion 9 (no `prerender` or new codes in convert.md).
- `check bs-route-families: 1` — `implementation/check-bs-route-families-1792143165500-3518799.log`, criterion 1 seed-half red: base write-profile replaced the SSR shop route with the kit `<Layout seo={seo}>` entry route (76-line diff).
- Pre-existing helper repair: `profileArgs` in build-seed.test.ts was missing `--composition-maps` (write-profile's fit check now requires it since convert-fit-check); added so every build-seed test's write-profile setup runs. `no redirect map` went 2 → 0 after the fix.

## Implementation notes

2026-10-16 check.repair: extend the existing replaced-file import check to root and collection `[slug]` routes, allowing their composition-backed components, as design “Fork: fit scope” explicitly assigns this leaf those dropped-behaviour checks (review B-F2).

2026-10-16 corrections appended at implement:

- D6/D7 refined: no `.emdash/route-families.json` record is written. build-seed's `seed/seed.json` collections already are the classification result (validated by `emdash seed --validate` inside build-seed): `fill-local.ts` replaces `STATIC_FAMILIES.has(toSchemaSlug(family))` with `!slugToId.has(toSchemaSlug(family))` to skip unmapped data families, and `export.ts` `computeWrittenPaths` re-runs `scanRouteFamilies` (cheap, read-only) — family dirs present in the scan push `[slug].astro` only for `collection`/`storefront`, and dirs absent from the scan keep today's variant/offer checks (offer dirs are not families). No new file, no reader check needed.
- The `route-families keeps an SSR family route byte-unchanged` test's `.emdash/route-families.json` assertion is adjusted by A at implement end to assert `computeWrittenPaths` output only (the record no longer exists).
- Wave grouping: U4 (doc) has no landed prerequisite — it runs in wave 1 beside U1; U2 and U3 share wave 2 on the U1-landed lane.
- `convert-shared.ts` (drop `predictedWritePaths`, `STATIC_FAMILIES`) moves to U2: its only consumer was `convert-fit.ts`, which U2 already owns.
- U3's fill-local change: `toSchemaSlug(dataFile family)` must map through `seed/seed.json` collection slugs; storefront data families keep being skipped by non-membership, never by name.
- `convert-fit.ts` scans each `src/pages/**` file's imports once for the kept-route candidate list; reuse `importSpecifiers` and `basenameOf`-equivalent logic already in the file.
- Do not touch `collectConvertFitFindings` call sites or `ConvertFitInput` — launch-core.ts stays verbatim.
- `predictedWritePaths` is deleted, not kept in parallel; `converterWrites` in the scan replaces it and keeps the about-drop rule identical (hasPagesData || data-backed about.astro).
- Existing test requiring a fixture adjustment at implement time: `blog collection appears only with templates/blog.json` adds a template with no matching route — under the new classification that state is refused at write-profile before build-seed runs; A writes `src/pages/blog/[slug].astro` into that test's fixture after the waves land so the collection branch still proves out.

## Affected docs

- Agent doc: `.claude/skills/dev-build-emdash/subroutines/convert.md` — classification paragraph + six finding rows (U4). Human doc: none.

## Open limitation

Kept SSR routes can import the replaced BaseLayout/chrome files; they stay byte-unchanged and serve under the server output, but render against the new layout contract. Documented in convert.md; not a finding (locked scope keeps the check static-only).
