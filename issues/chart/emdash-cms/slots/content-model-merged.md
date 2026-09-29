This round settles what the client can change on a page and where each kind of content lives in EmDash. The conversion script needs this fixed first. Docs paths are the EmDash docs clone, read 2026-09-29.

### 1 · Which sections may the client add, remove or reorder, and what stays locked?

EmDash's `blocks` field is the "add a section again" feature. It is an ordered list of typed blocks that editors add, reorder and delete, and each block type is rendered by one Astro component (guides/blocks.mdx:8,86-90,152-159, field-types.mdx:538-576). The framework already types every section by role with fixed props (_shared/schemas/section-shape-contract.ts:3-129). EmDash has no rule like "only one of this block per page".

Research: operator · INTAKE last message, clients must be able to add an existing section again, so field-only editing is out (B,C). Better-than-training · field-types.mdx:569-576 (no per-type count rule, no reference/json/slug/nested blocks), design-create-compositions/kit/contracts.md:74-76 (inventory sections read `dataSource`) · hero moved out of blocks, inventory sections and forms stay fixed (A,B,C).

- **1a (recommended, A,B,C)** Content sections (intro, prose, list, callout, FAQ, stats, steps, CTA, gallery) live in a blocks field the client can add to, reorder and delete from. The hero is a set of fields on the page itself, so every page has exactly one and it can't be deleted. Forms and sections built from the page list (related links, child listings, service-area grid) are placed by the template, with their text still editable. A page normally has one `sections` field. Where the approved design puts a fixed section between content sections (prose, form, FAQ), the template gets one blocks field per region around it (B).
- **1b** Everything is a block, including the hero. A client can delete the hero or add a second one. A later guard must repair pages that already break it (B).

Pitfalls: block type names are permanent after the first import, so the kit table names must be final (C). A role can have several visual variants, so the mapping declares field types and variant per component, not just the role (B). A block with no matching Astro renderer silently disappears (blocks.mdx:152), so the conversion check must prove every block type has a renderer (B). Block image fields have no alt-text input (GH #2943), so alt text must arrive in the import (C). Clients can delete a page's only CTA.

### 2 · How do pages, families, chrome and the homepage map into EmDash?

EmDash has collections, menus, fixed site settings (General: title, tagline, logo, favicon; Social; SEO, site-settings.mdx:12-16) and widget areas. There is no singleton type. The dashboard's "quick create" button can be turned off per collection (themes/seed-files.mdx:195-199). The official marketing template stores the homepage as a `pages` entry fetched by slug (templates/marketing-cloudflare/seed/seed.json, C).

Research: better-than-training · site-settings.mdx:8-16 (settings have fixed keys, so C's "custom keys" claim did not hold), seed-files.mdx:195-199, marketing template seed (C), GH #2450 (0.29.0, homepage routing, B) · chose the template's shape plus one shared entry for contact (A,B,C).

- **2a (recommended, A,B,C)**
  - One `pages` collection holds the homepage and every custom page, with hero fields, a `sections` field, drafts, revisions and SEO. The homepage is the entry with slug `home`, routed to `/`.
  - Each template family (services, locations) gets its own collection with its typed fields plus the same `sections` field.
  - Navigation becomes the `primary` and `footer` menus.
  - Logo, site name, favicon, social and default SEO use native settings.
  - Header, footer text and structured contact details (phone, address, hours) go in one `site` entry in a visible `site` collection with quick create off and `routable: false`, so it has no public URL (seed-files.mdx:194-196). A hidden collection would drop it from the sidebar, so clients couldn't find it (B,C). Per-page meta becomes each entry's SEO panel.
  - No widget areas in iteration one (A,C). B would allow them where they fit. Footer columns can come from structured fields.
- **2b** The same, plus custom protection so the homepage and `site` entries can't be deleted. This makes those mistakes impossible, but it is extra code whose behavior must be proven first.

Pitfalls: entry slugs are unique per collection but editable (packages/core/src/api/handlers/content.ts:1396-1422,1539-1551, B). A client renaming `home` would break `/`, so the template finds the homepage by the entry ID the import records, not by slug. Family URL patterns must match the static routes, or redirect continuity breaks. Collection and field names can't change after the first import. Every shared value (menus, `site` entry, settings) needs cache tags, or edits there won't clear cached pages (1a lock). Multi-column footers need widget areas later.

### 3 · Where does formatted text inside repeated items go?

Repeater rows (FAQ answers, step and list descriptions) accept plain `text`, not EmDash rich text (field-types.mdx:530). Today these items hold short paragraphs, sometimes with a link or a list (dev-build-astro/kit/contracts.md:36-55,104-110).

Research: better-than-training · field-types.mdx:497-530,576, kit/contracts.md:104-110 (the framework already parses Markdown in these fields) · B and C split on the fallback.

- **3a (recommended, A,B)** Store item text as Markdown in a plain text box and render it with the existing Markdown parsing. There is one path for every FAQ and list. Clients type `**bold**` or `[link](url)` by hand.
- **3b (C)** Plain text box by default. If any item carries markup beyond a single link (bold, a list, or several links), the script turns that section into one block per item with a rich-text editor. Clients get a visual editor for those items, but the same FAQ can look different in the dashboard from site to site, and the items need a grouping rule to keep their heading and layout together (B).
- **3c** Always one block per item. A 10-question FAQ becomes 10 separate blocks that need a grouping rule to keep their heading and layout, and long pages near the 100-block limit.

Pitfalls: changing a field from text to rich text later is a breaking block version (blocks.mdx:166-174). Links inside text need the component's Markdown pass.

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check
- 3a vs 3b is the one open disagreement. A,B favor one path with Markdown typing. C favors a visual editor where content needs it, at the cost of two shapes.
- C's round claimed settings take custom keys. The docs list fixed keys only (C conceded), so contact details moved to the `site` entry.
- Rebuttals (slots/content-model-rebuttal-{B,C}.md) corrected: fixed-section regions (B), visible `site` collection (B,C), homepage by ID not slug (B), grouping cost (B), 3b trigger wording (C).
- 2b is the only way to make the homepage undeletable. It adds custom code, which conflicts with the simplicity constraint.
