This round settles what the client can change on a page and how pages, families and chrome land in EmDash. The conversion script (runtime-shape 2a) needs this schema fixed first. Framework paths are relative to `.claude/`; EmDash docs are `docs/src/content/docs/...`, read 2026-09-29.

### 1 · Which sections may the client add, remove or reorder, and what stays locked?

EmDash's `blocks` field is the operator's "repeater section": an ordered list of typed blocks that "editors add and reorder", each type rendered by one Astro component through `<Blocks components>` (`guides/blocks.mdx:8, 86-90, 152-159`; `reference/field-types.mdx:538-576`). The picker offers `allowedTypes` in order, up to 100. The framework already types every section by role with fixed props (`_shared/schemas/section-shape-contract.ts:3-129`, 13 roles), so the block types are known before any project starts.

Research: better-than-training · `field-types.mdx:574-576` (no reference, json, slug or nested blocks), `blocks.mdx:86` (removed types retire), `design-create-compositions/kit/contracts.md:74-76` (`dataSource` sections render inventories) · a blocks field answers the operator's question; inventory sections cannot be blocks · shaped 1a.

- **1a (recommended)** One `sections` blocks field per page entry. `allowedTypes` lists the content roles (section-intro, body-prose, list-items, callout, faq, stats, process-steps, cta, client-gallery). The hero is a typed field group on the entry itself, not a block, so every page has exactly one and it cannot be deleted. Inventory sections (related-links, child-listing, service-area-grid) and forms are rendered by the template outside the blocks list.
- **1b** Everything in blocks, hero included, with `minItems: 1`. Nothing stops a client deleting the hero or adding a second one, and raising `minItems` later needs a content migration (`field-types.mdx:571`).
- **1c** Field-only editing, no blocks (B map). Every section is a fixed field on the page. The client cannot add a section, which the operator asked for.

Pitfalls: block type slugs are permanent, so kit table names must be final before the first seed; inventory sections are not editable and the model checkpoint must say so per page; block image fields have no alt input (GH #2943), so alt text must arrive in the seed.

### 2 · How do pages, families, chrome and the homepage map to collections, menus, settings and widget areas?

EmDash has collections, menus resolved by `urlPattern`, site settings with custom keys, and widget areas (`guides/menus.mdx`, `guides/site-settings.mdx:32-55`, `guides/widgets.mdx:8-10`). There is no singleton type (GH #2631); the controls are `admin.quickCreate: false` and `hidden` (`themes/seed-files.mdx:195-199`). The static site has custom pages, families under `src/data/<family>/`, and `src/data/shared/{navigation,site-chrome,meta-lookup}.json` (`prep/shared-data-prepass.md:31-37`).

Research: better-than-training · `templates/marketing-cloudflare/seed/seed.json` (`pages` collection, one blocks field, home fetched by slug), `seed-files.mdx:195-199` · the documented shape for this case · chose 2a.

- **2a (recommended)** One `pages` collection for the homepage and every custom page, routable with `urlPattern: /{slug}`, hero fields plus `sections` blocks, `supports: [drafts, revisions, seo]`. The homepage is the entry with slug `home`, with `admin.quickCreate: false` so the dashboard does not invite a second one. One collection per template family with its typed fields plus the same `sections` field. Navigation becomes menus `primary` and `footer`. Header, footer, logo and contact become site settings custom keys. `meta-lookup.json` becomes per-entry SEO. No widget areas in iteration one.
- **2b** One collection per page. Every new page is a schema change and the client cannot add a page.
- **2c** Homepage in its own `hidden` collection. Hides the page clients edit most.

Pitfalls: a second `home` entry is still possible, so the template fetches by slug and ignores extras; family `urlPattern` must match the static routes or redirect-continuity breaks; settings hold scalars and media, not lists, so multi-column footers need a widget area later; slugs cannot be renamed after the first seed (`concepts/content-model.mdx`).

### 3 · Where does rich text inside repeated items go?

Repeater rows allow scalars, `text`, `select` and `image`, never Portable Text (`field-types.mdx:530`). FAQ answers, step descriptions and list-item descriptions are repeated items (`section-shape-contract.ts:43-69`) parsed today as short paragraphs by `parseFaqs`, `parseNumberedSteps`, `parseBoldLeadList` (`dev-build-astro/kit/contracts.md:36-55`).

Research: better-than-training · `field-types.mdx:530, 576`, parser registry above · parsed item text is plain prose with at most a link · chose 3a with a mechanical exception.

- **3a (recommended)** Item text is a `text` sub-field in a repeater inside the block (`faq` block = heading + repeater of question/answer). If any item carries markup beyond a single link, the script emits that section as one block per item (`faq_item` with a `portableText` answer). A string test, no model.
- **3b** Always one block per item. A ten-question FAQ becomes ten sibling blocks the client must keep together, and long pages approach the 100 cap.
- **3c** Fixed slots (`answer_1` to `answer_n`) as Portable Text fields on the block. Brittle and un-addable.

Pitfalls: links inside `text` need a minimal link pass in the component; the kit map needs both `faq` and `faq_item` rows from day one; changing `text` to `portableText` later is a breaking block version (`blocks.mdx:166-174`).

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check
1a locks little: a client can delete a page's only CTA. `minItems` and allowed types are the only guards EmDash offers; anything stricter is a plugin the simplicity constraint forbids. Against 2a, widget areas are the EmDash-native footer; deferred only to keep the first seed small. Against 3a, the markup test changes which component renders a section, a visible difference the model checkpoint must show. B's map preferred field-only editing (1c); the operator's request to add sections settles that. No other peer disagreement is known to this slot.
