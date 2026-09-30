# Content model

## Question
Q1. Which sections may clients add, remove or reorder on a page, and what stays locked (one hero per page, forms, sections built from the page inventory)?
Q2. How do pages, template families (services, locations), shared chrome (header, footer, contact) and the homepage map to EmDash collections, menus, settings and widget areas, given EmDash has no singletons (GH #2450, #2631)?
Q3. Where does rich text inside repeated items go, since repeater rows cannot hold Portable Text (field-types.mdx:535)?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Merged round with rebuttals: `../slots/content-model-merged.md`. Peer rounds `../slots/content-model-{B,C}.md`, rebuttals `../slots/content-model-rebuttal-{B,C}.md`.
- `blocks` field: editors add, reorder and delete typed blocks, max 100, rendered by `<Blocks components>` (field-types.mdx:538-580, guides/blocks.mdx). Blocks cannot hold reference, json, slug or nested blocks.
- 13 section roles with fixed content props: `_shared/schemas/section-shape-contract.ts:3-129` (C). Mapping is a versioned kit table. A new component needs one approved row (B,C).
- Inventory sections (related-links, child-listing, service-area-grid) stay code-rendered (C).
- B map: code-owned layouts with field-only editing. A,C maps: pages+blocks mirroring composition-data-v1.
- Entry image fields have no alt-text input (GH #2943).

## Taken
Operator 2026-09-29, verbatim: "1a - hero and footer are fixed, everything else can be edited. Whatever is in the src/data | 2a | 3a |"
- 1a as refined by the operator: hero and footer are fixed in place (their text stays editable). Every other section that comes from `src/data` is a block the client can add again, reorder and delete. Reading applied: forms and inventory sections become blocks too. The block stores only its `src/data` fields (heading, intro), and the component still renders form behavior and inventory items from code and collections. This removes the per-region split from the merged 1a. Foreclosed: 1b (movable hero).
- 2a: `pages` collection for homepage and custom pages, homepage found by the entry ID recorded at import. One collection per template family. Menus for navigation. Native settings for logo, site name, favicon, social and default SEO. One visible, non-routable `site` entry with quick create off for header, footer and contact details. No widget areas. Foreclosed: 2b custom delete protection.
- 3a: repeater item text is Markdown in a plain text field, rendered by the existing Markdown parsing. Foreclosed: 3b per-item blocks, 3c always per-item blocks.

Revision, operator 2026-09-29 (media 1a): logo and favicon stay site files rendered by the kit, because EmDash serves SVG from media only as a download (media/image-endpoint.ts:59-70). Native settings keep site name, tagline, social and default SEO. The Logo and Favicon settings stay empty.

## Probes
- S3 admin manifest (2026-09-29, deployed version `3a59decf` and local dev, EmDash 1.0.1). After import, the admin sidebar showed only `offer_a`, and opening `/_emdash/admin/content/pages` showed "Collection "pages" not found". The DB had all 3 collections. The local manifest (`GET /_emdash/api/manifest`) listed only `offer_a` and `offer_b`, so it reproduces locally.
  - Cause: `buildManifestCollections` (`core/src/api/handlers/manifest.ts:138-191`) wraps the whole collection loop in one `try/catch` that only `console.debug`s. `dbFieldDescriptor` calls `value.charAt(0)` on every `validation.options` entry (`:365`). The seed's `pages.day_pair` stored options as `{label, value}` objects, the call threw a TypeError, and `pages` plus every collection after it in the loop (`site`) disappeared from the admin with no visible error. The seed validator and seed apply both accepted that shape.
  - Rule for L6 and L7 (hardens the S1 readable-values rule): select and multiSelect options in any seed or schema write are a plain string array. The kit's seed check fails on any non-string option before seed apply, and the conversion's verification reads `GET /_emdash/api/manifest` as admin and requires every collection slug from the seed to be present.
  - Probe repair: the `day_pair` validation was rewritten in D1 to `{"options":["mon","tue"]}`.
- S4 Kit reads and IDs. Local (2026-09-30). Identity: dev admin session and API tokens on copies of the probe fixture served by `astro dev` on 127.0.0.1, and `wrangler dev --local` for the built Worker. Versions: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro 7.3.5, wrangler 4.143.1, bun 1.4.2, Playwright 1.63.0. All tokens were revoked afterwards (list read-back empty) and the servers stopped.
  - `getEmDashEntry("pages", <ULID>)` finds the entry. `entry.id` is the slug, and the ULID is `entry.data.id`.
  - `getEmDashCollection("pages", {limit, cursor})` returns `{entries, nextCursor, hasMore, cacheHint}`, and `nextCursor` is `undefined` on the last page. REST list `GET /_emdash/api/content/{collection}` omits the `nextCursor` key on the last page.
  - `Astro.locals.emdash.db` is undefined for anonymous visitors (500 on `selectFrom`). `getDb()` from `emdash/runtime` works for everyone. Listing collections with `has_seo=1` and `routable=1` from `_emdash_collections` worked through it.
  - Seed entries that have a slug get new ULIDs, so the seed ids are not kept. The slugless `site` entry keeps id `site`. Conversion maps entries by slug.
  - `.emdash/seed.json` takes precedence over `seed/seed.json` and the `package.json` `emdash.seed` path.
  - `dev-bypass?token=1&content=0` makes a site with the schema and no entries, but it still creates the seed's menus and redirects.
  - Select options stored as `{value, label}` objects break the admin manifest (verification S6). This confirms the rule: plain string arrays only.
  - Rule for L6: project code reads the database through `getDb()` from `emdash/runtime`, never `Astro.locals.emdash.db`. Code that needs the ULID reads `entry.data.id`.
