# Leaf review, issue website-url-blocks (slot D)

Findings only. Main at `c511720e62`, read 2026-11-14. Paths under `.claude/skills/` unless stated. Wide greps ran through a read-only helper (marked h). I opened the lines my findings rest on. No probe, no paid or model call, no scratch left.

## emdash-routes

### E-1. Owned surfaces miss files the leaf must change

Criterion 6 (a real converted site, served) cannot be met inside ownership.

- `dev-build-emdash/scripts/fill-local.ts:470-485` maps every `.page-map.json` entry to an entry as collection = `toSchemaSlug(<first folder under src/data>)` and slug = data file name. Under buckets the collection is the bucket name and the slug is the route's last segment. The result is `FILL_LOCAL_FAILED` ("no <collection>/<slug> entry for route"), or a silent `continue` at `:478` that leaves the page out of `page-entry-map.json`.
- `dev-build-emdash/scripts/lib/convert-fit.ts:868-872` lists the replaced files as `src/pages/[slug].astro` and `family.route`, both with `pattern-emdash-entry-route.astro`.
- `dev-build-emdash/scripts/export.ts:140` and `:156-171` list `src/pages/[slug].astro` and scan `src/pages/<dir>/[slug].astro`.
- `dev-build-astro/test/emdash-kit/sitemap-builder.test.ts:17` builds `/${collection}/${slug}`, and `test/emdash-kit/site/seed-setup.json` holds the patterns (h). Criterion 5 changes the sitemap they test, and ownership covers only `dev-build-emdash/test/`.
- Stale wording outside ownership (h): `dev-build-astro/libraries/emdash-runtime-guide.md:27` ("one copy per routable collection at its URL pattern"), `kit/emdash/pattern-emdash-astro-config.mjs:51-52`.
- `convert.md:97` says write-profile, build-seed, fill-local and export all read the one classification. The design names two of the four.
- Fix: add `fill-local.ts`, `export.ts`, `lib/convert-fit.ts`, the dev-build-astro `test/emdash-kit/` files and the two wording files to owned surfaces. Add a done-line: the entry map names every converted route.

### E-2. Criterion 2's collection name cannot be built as written

- `toSchemaSlug` only swaps `-` for `_` and throws `SCHEMA_SLUG_INVALID` on anything outside `^[a-z][a-z0-9_]*$` (`dev-build-astro/kit/emdash/schema-slug.ts:11-17`). A two-segment parent has a slash. The fixture's kept `/services/termites/amherst-ny` has parent `services/termites`, so "the parent path through `toSchemaSlug`" throws.
- The root group's name in a multi-group family is not stated. "Family slug, `_`, parent path" with an empty parent gives `service_`. Criterion 3 says "`pages` first at root", which implies the root group keeps the bare family slug.
- Fix: state both in criterion 2: the slash maps to `_`, and the root group keeps the family slug.

### E-3. The 63-character refusal is real but late ([C] 2, answer to point 3)

- The readiness limit says the seed-apply path is not traced. Traced: `node_modules/emdash/dist/apply-CDNV4JJ-.mjs:463` calls `registry.createSeedCollection`, and `registry-CzPJNu3H.mjs:7300` calls `validateSlug`, which refuses over 63 at `:8143`. The probe tested `createCollection`, but both reach the same check.
- It fires when the seed is applied, on the first server start in fill-local. write-profile and build-seed have written everything by then. `build-seed.ts:607-614` runs `emdash seed --validate`, which checks the regex only (`validate-BttYU7NK.mjs:118`).
- So a too-long name is not a refusal "before any write" like `CONVERT_UNFIT`. A test for it needs a server start.
- The name-clash half is sound: `validate-BttYU7NK.mjs:119` reports a duplicate collection slug and `build-seed.ts:614` raises `SEED_VALIDATE_FAILED`.
- Fix: criterion 2 says where the long name fails (seed apply, after the conversion's writes), or drops that sentence and names it under limits.

### E-4. "Storefront exceptions are kept" has no key on a rule-built site

- Today the exception is a folder name: `STATIC_FAMILIES = products, categories`, tested with `STATIC_FAMILIES.has(dir)` (`route-families.ts:37`, `:213`) and with `isUnderStorefrontDir` (`:397`). `export.ts:165-167` uses the folder too.
- A rule-built site has no `src/pages/products/` folder. The URL Rule puts products at `/products/<slug>` (`arch-create-ia/kit/contracts.md`, Patterns per Scope), served by a root rest file.
- Criterion 1 does not say what marks a storefront family there: the template type, the rest file's param, or the route's first segment. The fixture has `/products/skillet` and criterion 6 does not say whether it converts or stays static.
- Fix: name the key in criterion 1, and say in criterion 6 which the product route is.

### E-5. Corrections [C] 1 and the rest

- Leading slash: sound. My earlier probe matched `/botox/{slug}` against request paths.
- Recordings: none touched. No transcript loaded `dev-build-astro/kit/quickref.md`, `kit/README.md` or `convert.md`. The one hit (schema-spine `producer-ecommerce`) is a grep result line inside the transcript, not a load (h, spot-checked).

## block-changes

### B-1. Criterion 4's pass case does not match what finalize writes

- The pass case is "the same `sources` and the same `data_file`". It exists for a status page override bound once by a batch and once by finalize.
- The two producers write different values for that page:
  - Batch: `sources` = route file plus data file plus template, sorted. `data_file` = the page data JSON (`dev-build-astro/subroutines/phases/page-assembly.md:206`, `:404`).
  - Finalize: `sources` = "the project page file plus the `STATUS_PAGE_REPAIR` note". `data_file` only "when a route-mirrored project data file exists", otherwise null (`subroutines/finalize/page-assembly-finalize.md` Step 11, `:313-325`).
- So the legitimate double binding differs in both fields and the writer would fail a correct build. The qualifier came from my own final check. I did not read Step 11 then.
- No stored map shows the case either way: 195 `.page-bindings.json` and `.page-map.json` files, 520 entries, no route appears twice (h).
- Two fixes, both smaller than the exemption:
  - Producer: finalize Step 11 adds no binding for a route a batch already bound. Then any shared route is two owners and the writer needs no pass case. Adds `page-assembly-finalize.md` to owned surfaces. This is stricter than the approved W4 wording, so it goes to the operator.
  - Or keep a pass case keyed on what both bindings do share: the same `src/pages` file in `sources`, and at most one of the two has a non-null `unit_id`.

### B-2. Criterion 5 names a test

- "One test runs both over the same cases" is a proof form. The design also fixes four cases.
- Restate as the result: the kit writer and the shared function give the same answer for a route with and without trailing slashes, and neither folds case or `.html`.

### B-3. Criterion 3 limit to name

- `.page-map.json` is written only at `astro:build:done` (`kit/pattern-astro-config-template.mjs:79`), and the EmDash config has no page-map writer (`kit/emdash/pattern-emdash-astro-config.mjs:8`, h). The check sees the routes of the last static build only. Pages added since, or in the CMS, are not seen. One line under the brief's limits covers it.

### B-4. Corrections [C]

- Helper inline plus one shared function: sound. The writer is loaded by `require('./page-map-writer.cjs')` from the site's own config and both TS files already import `_shared/scripts/offer-routes` (`family-membership.ts:33`, `reserve-offer.ts:18`).
- W4 timing: sound as worded. Not re-run by me.
- Writer copies: the three test copies are byte-identical to the kit file today (h, sha256), and no test compares them. Leaving them is safe. The finalize prose that says "byte-identical" refers to site copies.
- Recordings: none touched. No transcript loaded `rules/architecture.md` (h). `hooks/tests/batch-library-map.test.ts:82` lists the file by path only.

## Carried and excluded decisions

Every Taken line of both forks is carried or excluded. Nothing is carried wrongly except the pass case in B-1 and the name rule in E-2.

## Most important

E-1 and B-1. Without E-1 the leaf cannot finish its own criterion 6. With B-1 as written, a correct site with an overridden status page fails its build.
