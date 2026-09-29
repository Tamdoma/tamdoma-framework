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
