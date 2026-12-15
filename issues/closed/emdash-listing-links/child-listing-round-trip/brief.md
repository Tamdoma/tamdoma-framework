# Brief: child-listing-round-trip

## What

The `child-listing` role leaves the EmDash text-only carve-out (`TEXT_ONLY_ROLES` and `ROLE_LEAF_DROPS` in `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts`). Its block-map row becomes heading, intro, an `items` repeater (title, content, href), outro and a `groups` repeater (title, content, href, then heading), every field and sub-field optional. Conversion (`.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts`) packs a static section's `groups[].items[]` into `groups` rows, writing the heading on each group's first row only, before the existing per-leaf checks. The runtime (`.claude/skills/dev-build-astro/kit/emdash/adapters.ts`, `pattern-emdash-sections.astro`, the two offer route patterns) unpacks `groups` rows back into `groups[{heading, items[]}]` in order, only for block type `child_listing` or exactly `<collectionSlug>_child_listing` on an offer route, which passes its collection slug to Sections. The en/hr kit labels name the new fields, and the `groups` label says a heading starts a group and a blank heading continues it. The generator header states the child-listing rule.

## Why

Tamdoma/tamdoma-framework#1064. The carve-out lifts child-listing item leaves to top-level fields and drops hrefs. `mapRowFields` then finds no top-level title or content, so a converted services section reaches the component with only its heading: no names, links, groups or featured rows. Nothing on the EmDash path refills the list. EmDash 1.0.1 has no json block field and no nested repeater, so groups need a one-level encoding.

## Done-criteria

1. The generated kit block map's `child-listing` row holds heading, intro, `items` (title, content, href), outro and `groups` (title, content, href, heading), none required. The `related-links` and `service-area-grid` rows are unchanged from the base revision. `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check` passes.
2. A static child-listing section with flat `items`, converted in memory through the real block map, `buildPageEntry` and `blockToSectionProps`, renders props whose `items` equal the static items in order. Each row keeps its title and href exactly, and its content is present only where the static row has it.
3. A static child-listing section with `groups` round-trips the same way to `groups[{heading, items[]}]` equal to the static groups in order. This holds for two adjacent groups with the same heading (still two groups), a featured row with content beside a pill row without, and a section holding both `items` and `groups`. It holds for block type `child_listing` and for an offer collection's `<collectionSlug>_child_listing`.
4. A block whose type is not `child_listing` and not the current offer route's `<collectionSlug>_child_listing` keeps today's props even when it has a `groups` repeater with `heading` rows. This covers a project type such as `regional_child_listing`.
5. Rendering a `child_listing` block whose first `groups` row has no heading fails with an error naming the block and the invalid listing, and renders no partial list.
6. Both offer route patterns (`pattern-emdash-offer-route.astro`, `pattern-emdash-offer-variant-route.astro`) pass their collection slug to Sections, and Sections passes it with each block to the unpack. In the route files the conversion generates for an offer and its variant (`lib/offer-routes.ts` output), both calls carry the slug, and the slug equals the schema slug that `mapSectionsToSchema` gives the offer's block types.
7. The installed EmDash 1.0.1 `validateBlockFields` accepts the child-listing block type the conversion plans, bare and offer-prefixed. Every new field and sub-field slug has an en and an hr kit label.
