# Brief: section-lists

## What

The `related-links` and `service-area-grid` roles keep their link lists when a site converts to EmDash. A `related-links` section fed by the canonical `related-page-routes` dataset gets the rows of its own page. Conversion stops when any section's static link is not in the fields it maps.

This leaf consumes section-identity's resolver and its named stop for `dataSource` sections, and replaces that stop for `related-links` with `related-page-routes`.

## Why

Tamdoma/tamdoma-framework#1068. The block map lifts both roles' item fields to the top level and drops their links, on the belief that menus or code refill the list. Nothing does, so the blocks carry only their headings. The composition rules make `related-page-routes` a main source of related links, and the seed never reads that dataset.

## Done-criteria

1. In the generated kit block map, `related-links` holds heading, intro and an `items` repeater with title, content, href, label, id, slug and isFeatured, where only `items` and each row's `href` are required. `service-area-grid` holds eyebrow, headline, subhead and an `items` repeater with title, href, county and links, all optional. Every other row equals the base revision. `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check` passes.
2. A static `related-links` section with writer rows converts in memory, through the installed EmDash value check and the runtime adapter, to props whose `items` equal the static rows in order. Title, href and Markdown content are kept, and a row without content stays without it. The same holds for an offer collection.
3. A static `service-area-grid` section with title and href rows converts the same way with equal rows.
4. A `related-links` section with `dataSource` projection `related-page-routes` converts with the rows of the dataset that belongs to its own route, on two pages of one nested template route whose datasets differ, converted by the real seed script. Order, id, slug, label, href and isFeatured, true and false, reach the props. The section's framing props from the composition reach the fields the row declares. For an offer the dataset comes from the offer's own data folder.
5. Conversion stops and names the page, projection and file when that dataset is missing, is not a non-empty array, or has a row without a string id, slug, label or href, or with an isFeatured that is not a boolean.
6. Any other pair of role and projection still stops by name, in conversion and in the read-only fit check. That includes `related-page-routes` on a role other than `related-links`, and `county-grouped-cities` on `service-area-grid`.
7. For every role, the hero included, conversion stops when a link in the section's static data is not in the mapped fields, counting repeats, and the error names the page, section id and link. This is shown for a county row with a nested city list, a town list bound under a prop the row does not declare, and a grid with its own CTA link. The committed conversion fixtures raise no such stop.
8. Every new field and sub-field has an English and a Croatian kit label.
