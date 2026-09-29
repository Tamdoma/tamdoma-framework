This round settles what clients can rearrange, where shared content lives, and how repeated rich text stays intact. Live rendering, Cloudflare caching and deterministic conversion remain locked. `docs/` below means the supplied EmDash documentation clone. Framework paths are relative to this repository.

### 1 · Which sections can clients add again, remove or move?

Yes, an approved Astro section can appear in EmDash's block picker. Its fields hold content, while its Astro component keeps the design. That does not require exposing every section as a movable block.

Research: operator · `issues/chart/emdash-cms/INTAKE.md`, latest message, read 2026-09-29 · clients must be able to add an existing section again, so field-only editing no longer satisfies the request. Better-than-training · `docs/guides/blocks.mdx:86,90,146` and `docs/reference/field-types.mdx:569-576`, read 2026-09-29 · allowed types control the picker, but documented validation has no per-type cardinality rule, so one hero needs a different representation.

- **1a (recommended)** Allow approved body sections inside template-defined editable regions. Clients add, delete, repeat and reorder those sections. Keep the hero in separate editable page fields, and retain fixed positions for forms and inventory-derived sections. Their displayed copy remains editable, but form behavior stays in code and inventory items come from their source collections. This uses native blocks without custom placement rules.
- **1b** Allow every approved section to move, including heroes, forms and inventory sections. Add application validation for required sections, duplicates and placement. This offers more freedom but creates rules the native picker cannot enforce alone.

Pitfalls: A role is not necessarily one visual component. `.claude/skills/_shared/schemas/section-shape-contract.ts:3-20` lists field paths and props, not EmDash field types. The mapping must declare field types and preserve each approved component variant. Missing production renderers silently omit content (`docs/guides/blocks.mdx:152`), so conversion must verify complete renderer coverage.

### 2 · How should pages, families, shared chrome and the homepage be stored?

Use separate collections where templates need different fields, such as services and locations. A homepage route and a shared-content record can have fixed identities without being true singletons. The remaining choice is whether those records must be protected against deletion and duplication.

Research: better-than-training · `docs/guides/site-settings.mdx:8-16`, `docs/guides/widgets.mdx:8-30`, and [EmDash #2450](https://github.com/emdash-cms/emdash/issues/2450), read 2026-09-29 · settings cover specific identity fields, widgets offer shared content, and the issue describes explicit homepage routing. This supports composing existing features instead of building a new settings editor. The issue reports version 0.29.0, so it alone does not prove a 1.0.1 defect. GitHub returned 404 for #2631 during this check.

- **2a (recommended)** Use Pages for custom pages and the homepage, plus collections for distinct template families. Route the designated homepage record explicitly to `/`. Use menus for navigation and native settings for supported identity fields. Store structured contact details in one designated, non-routable shared-content entry. Use widget areas only for suitable shared prose or menu areas. Accept normal collection editing for designated records. This needs no custom admin interface.
- **2b** Use the same storage model, with custom enforcement protecting designated records and their identities from deletion or duplication. Choose this if those mistakes must be impossible. It adds an enforcement mechanism whose API and editor behavior must be verified before handoff.

Pitfalls: Naming a record “home” does not make it undeletable. Fixed identities require matching preview URLs. Native settings are not arbitrary contact fields, and the widget named Component exposes built-in widgets, not arbitrary Astro components (`docs/guides/widgets.mdx:30`). Shared values also need cache dependencies under the locked runtime design.

### 3 · How should clients edit rich text inside repeated items?

A FAQ answer may contain links or lists. Converting it to plain text loses approved content. Native repeaters support text areas, but not Portable Text.

Research: better-than-training · `docs/reference/field-types.mdx:497-530,574-576` and `.claude/skills/dev-build-astro/kit/contracts.md:104-110`, read 2026-09-29 · repeater text can preserve Markdown, and the framework already requires Markdown parsing. This adds a simpler option than flattening rich items into blocks.

- **3a (recommended)** Keep repeated items as native repeaters, storing rich descriptions as Markdown text. Declare their format in the mapping and reuse the existing parsing path. This preserves content with few moving parts, but clients edit Markdown in a text area.
- **3b** Represent each rich item as a block with Portable Text. Preserve section grouping through an explicit renderer convention. Clients get visual rich-text editing, but grouping, ordering and the 100-block limit require care.

Pitfalls: Neither nested repeaters nor nested blocks solve this. Flattening items without preserving their parent section changes headings, wrappers and layout.

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check

The simplest recommendations trade unrestricted placement, singleton protection and visual rich-text editing for less custom code. If those editor guarantees are required, choose the corresponding alternatives explicitly. No peer disagreement is asserted in this blind round.
