# Design: emdash-routes

## Binding decisions (forks/emdash-routes.md Taken and forks/blocks.md Taken W5, verbatim; operator approval of W5 2026-11-14T08:38:23Z, forks/signposts.md `## Needs`)


- Q1 1a literal-parent buckets (B,C,D after rebuttal; A switched from slash slugs). The conversion groups each converted family's members, and custom pages deeper than one segment, by the parent path of their `.page-map.json` route, outer slashes stripped once. Each group is one collection, pattern `<parent>/{slug}`, entry slug = the route's last segment; the root group uses `/{slug}`; kept 3-segment URLs are another parent. Groups of one family share its field plan. Collection names: a single-group family keeps its family slug; otherwise family slug, `_`, parent path through `toSchemaSlug`, deterministic from the page map; a clash or a name over 63 characters fails in the existing `validateSeed` or schema API. `build-seed.ts` takes pattern and slug from the page-map route. `route-families.ts` reads families from composition membership and page-map bindings instead of `src/pages/<family>/[slug].astro`; the converter removes the static `[...<param>].astro` files it replaces. `TEMPLATE_NO_ROUTE` gets a new condition: fork blocks, operator (signpost 4a).
- Serving: one root SSR handler `src/pages/[...route].astro`, a new kit pattern replacing the per-family entry-route copies and the root pages `[slug].astro` on rule-built conversions. It splits the request path into parent and last segment, takes the ordered candidate collections recorded for that parent (`pages` first at root), and calls `getEmDashEntry` per candidate until a hit, keeping errors, the hit's cache hint, the home-entry 404 rule and rendering as `pattern-emdash-entry-route.astro` does; never `resolveEmDashPath`. The conversion writes one `routeRules` entry per bucket pattern (`<parent>/[slug]`, root `/[slug]`) from the same bucket plan, same maxAge and swr as today. Legacy dir-family conversions keep today's writes. dev-build-astro `kit/README.md` and `kit/quickref.md` gain the handler placement next to the existing entry-route lines. Leaf proofs: SSR priority beside kept static pages, offer routes, `sitemap.xml.ts` and 404, and a local server run requesting every seeded route against `.page-map.json`. Signpost: 3a (one file, not one copy per parent) and 7a.
- Q2 served-route record: every conversion writes `src/emdash/route-collections.json` from its bucket plan (legacy dir families as `/<dir>/{slug}`, an empty map when nothing is served): each served collection with its literal pattern, grouped by parent in candidate order. The seeded `url_pattern`, the handler's candidates, the route rules and the sitemap all come from it. `pattern-emdash-sitemap-route.ts` `resolveEntryPath` resolves from the record only, so a null or edited database pattern does not change the sitemap, and a collection the record does not list is not served and is left out. The `/${collection}/{slug}` fallback is deleted. No new refusal. The record holds patterns, not entry URLs, so towns added later in an existing bucket resolve. Rejected: omit on null (drops served entries, B,C); fail the sitemap (a new refusal that takes the whole sitemap down); database pattern as a second source (can advertise what the handler never serves, B final check).
- Limits named in the leaf: a town page for a service with no bucket yet is a conversion step, not an editor action; a slug created later in two root collections serves the first candidate; an admin edit of a collection's pattern changes EmDash's native redirect, menu and preview URLs but not the handler or sitemap, so structural pattern changes need a re-conversion; multi-locale stays outside the converter's single-locale promise; already converted sites stay out. Off this chart: asking upstream EmDash for a rest placeholder.

Binding avoidance mechanisms carried into leaves: literal-parent buckets, never slash slugs (Q1); `getEmDashEntry` with errors and hints, never `resolveEmDashPath` (serving); route rules from the bucket plan (serving); one record for seed, handler, rules and sitemap (Q2).

- W5 (Q4; all; codes per C,D): under page-map classification in `dev-build-emdash/scripts/lib/route-families.ts`: (1) `TEMPLATE_NO_ROUTE` fires for a template whose family has no member in `.page-map.json`, detail and fix text updated; (2) `SSR_FAMILY_TEMPLATED` fires for a templated family whose bound dynamic route file is server-rendered; (3) `STATIC_FAMILY_NO_TEMPLATE` fires for a dynamic family route file (root `[...<param>].astro` or legacy `<family>/[slug].astro`) bound to members of no template family, storefront exceptions kept; dedicated CUSTOM and SECONDARY page files never trigger it. Legacy dir families keep today's conditions; the `convert.md` finding table changes with the code. Recommend yes. A no cuts the EmDash leaf and rule-built sites stay unconvertible, a scope question for the operator, not A's.

## Corrections at leaf drafting (A, 2026-11-14; for the leaf review)

- [C] Pattern spelling: the Taken text writes the bucket pattern as `<parent>/{slug}`. The seeded pattern carries a leading slash, `/<parent>/{slug}`. emdash 1.0.1 `compileUrlPattern` also accepts `bed-bugs/{slug}`, but that regex (`^bed-bugs/([^/]+)$`) never matches a request path, which starts with `/`. Slot B's P1 probe used leading-slash patterns and resolved every path.
- [C] 63-character limit: `validateSeed` does not check collection-name length (`validate-BttYU7NK.mjs:118` checks the regex only). The EmDash schema API does: `SchemaRegistry.createCollection` refuses a 64-character slug with `INVALID_SLUG` (probe 2026-11-14). Criterion 2 names the schema API as the refusal, with no new refusal in the converter.
- Sequencing: blocks W5 and leaf build-routes are both delivered (W5 approved 2026-11-14T08:38:23Z, build-routes closed), so this leaf has no blocked-by. The `CONVERT_UNFIT` gap named under blocks Sequencing ends when this leaf merges.

## Corrections after leaf review (A, 2026-11-14; slots/leaf2-review-{B,C,D}.md)

- [C] LR2-4 naming (B F1, C F2, D E-2): `toSchemaSlug` throws on `/` (`schema-slug.ts:9-14`). Each parent segment goes through `toSchemaSlug`, joined by `_`. A family's root group keeps the family slug. Collisions such as `a-b` against `a/b` (both `a_b`) fail in the existing seed duplicate check (`validate-BttYU7NK.mjs:119`, `build-seed.ts:614`). Probe: `services/termites` gives `services_termites`, and `a-b` and `a/b` both give `a_b`.
- [C] LR2-5 sitemap (B F3): the sitemap keeps the retained indexable static routes (`static-routes.json`, gate `SITEMAP_COLLECTION_COUNT_MISMATCH:static`). "Exactly the served entry routes" would break the existing storefront gate.
- [C] LR2-6 storefront key (C F3, D E-4): on a rule-built site the storefront family is keyed by its members' `data_file` folder (`src/data/products/`, `src/data/categories/`), as `build-seed.ts:579-582` already does for static routes. Its prerendered root rest file stays beside the SSR handler. Probe 2026-11-14 (astro 7.3.3 dev, output server): a prerendered `[...product].astro` served `/products/skillet`, the SSR `[...route].astro` served `/bed-bugs`, and the static `/about` stayed.
- LR2-7 owned surfaces (C F1, D E-1): `lib/convert-fit.ts`, `fill-local.ts` and `export.ts` read the old family shape. They join the leaf as criterion 5. The dev-build-astro `test/emdash-kit/` sitemap tests and the two wording files join owned surfaces.
- LR2-8 one plan (C F4): the bucket plan is one function on the route-family scan, which every step already reads (`convert.md:97`). The record is its run-time copy for the handler and sitemap. Membership comes from `family-membership.ts` `loadCompositions`, because `convert-shared.ts` `parseTemplateComposition` drops `pages[]`. Deep custom pages and `home` are stated in criterion 2.
- LR2-9 63 characters (D E-3): a name over 63 characters fails at seed apply on the first local server start (`apply-CDNV4JJ-.mjs:463` `createSeedCollection`, `registry-CzPJNu3H.mjs:7300` and `:8143` `INVALID_SLUG`), after the conversion's writes. `emdash seed --validate` checks only the regex. This is named as a limit, not a criterion, and the converter adds no refusal.
- LR2-10 real conversion (C F5): criterion 7's fixture comes from the documented conversion steps over a rule-built source, so a hand-assembled site cannot pass.
- LR2-11 query gate (C F6): `verify-emdash-queries.ts:255-256` reports `FETCH_IN_LOOP` for a `getEmDash*` call inside an iteration. The candidate walk is recursive, as `pattern-emdash-sitemap-route.ts:44` already does.

## Corrections after final check (A, 2026-11-14; slots/leaf2-final-check-{B,C,D}.md)

- LR2-4 revised (B, C, D): validating each segment alone refuses valid parents that start with a digit (`3d-printing`, `2024`). The family slug and the parent segments are joined with `_` first, and the whole name goes through `toSchemaSlug` once. The slash never reaches it, and the duplicate refusal stays.
- LR2-6 revised (B, C; D proposed the family key): current page assembly binds family data under `src/data/_approved/<family>/` (`page-assembly.md:245`; stage-10 recording `data_file: src/data/_approved/services/plumbing.json`). The storefront test therefore accepts an optional `_approved/` segment, both in the scan and in `build-seed.ts` `dataFamily`. D's family key was not taken because a storefront family has no template composition, so it has no family key.
- D carry note: storefront families never trigger `STATIC_FAMILY_NO_TEMPLATE` (W5 "storefront exceptions kept", `route-families.ts:213`).

## Standing design

- Proof forms: own tests in `dev-build-emdash/test/` (run by `test:emdash-conversion`) for criteria 1–6. Criterion 7 is the one local-server run. It uses the existing `startLocalEmDash` machinery that `crawl-compare.ts` and `import.test.ts` already use, because only a served request observes SSR priority beside static pages, the offer route, `sitemap.xml` and 404 together (fork Taken: "Leaf proofs").
- One record: seed, handler, route rules and sitemap read `route-collections.json`. No second source, no database pattern read for serving.
- No Cloudflare, deploy, import into a live target or paid call.

## Owned surfaces

- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts`, `scripts/build-seed.ts`, `scripts/write-profile.ts` (route files, route rules, the record), `scripts/lib/convert-fit.ts`, `scripts/fill-local.ts`, `scripts/export.ts`, `subroutines/convert.md` finding table and serving lines
- dev-build-astro `test/emdash-kit/` sitemap tests and seed fixture, `libraries/emdash-runtime-guide.md` entry-route line, `kit/emdash/pattern-emdash-astro-config.mjs` route-rule comment
- `.claude/skills/dev-build-astro/kit/emdash/` new root handler pattern and `pattern-emdash-sitemap-route.ts`
- dev-build-astro `kit/README.md` and `kit/quickref.md` EmDash entry-route lines
- Tests and fixtures under `.claude/skills/dev-build-emdash/test/`

## Exclusions

- A collection name over 63 characters fails at seed apply after the conversion's writes (LR2-9), named as a limit.

- Already converted sites and migrations (signpost 6a).
- Multi-locale (outside the converter's single-locale promise).
- An upstream EmDash rest placeholder (off this chart).
- Editor-created town pages for a service with no bucket yet. That is a re-conversion step, named as a limit.
- Making EmDash's native redirect, menu and preview URLs follow a pattern edit made in the admin. They follow the database pattern, named as a limit.
- `resolveEmDashPath` for serving.
