# Brief: template-section-source

## What

In `.claude/skills/dev-build-emdash/scripts/build-seed.ts`, the routed-template loop and the legacy data-dir family loop pass the page's section container to `buildPageEntry` as its `dataSections`. The container is the document's `sections` object when that is an object, otherwise the document root. This is the rule `collectSectionIds` in `scripts/fill-local.ts` already applies to the same files. Custom pages keep today's `doc.sections` read.

## Why

Tamdoma/tamdoma-framework#1064 (map: issues/chart/emdash-listing-links/slots/merged/map.md P2). dev-build-astro's template extraction writes each section under `sections[<id>]` (for example `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-groups/expected/src/data/locations/harrison.json`). Both template loops pass the whole document as `dataSections`, so `buildPageEntry` finds no section source and every section on such a page, a location page's services listing included, yields no block.

## Done-criteria

1. Seeding a converted site whose template page data holds its sections under `sections` (the shape of the pass-groups `harrison.json`) produces, for that page's entry, one block per mapped non-hero section whose existing lookup key (`content_source ?? content_mapping ?? role`) names a key under `sections`, in composition order, carrying that section's mapped scalar fields. The same result holds on the routed-template path (a rule-built site such as `test/fixture-root-routes`) and on the data-dir family path (a site such as `test/fixture`, whose `locations` bucket has no route list). On the base revision the same input produces no blocks for that entry.
2. Seeding a site whose template page data holds its sections at the document root (the shape of `.claude/skills/dev-build-emdash/test/fixture-root-routes/src/data/services/ants.json`) produces the same entries and blocks as on the base revision.
3. The hero fields of a sections-form template page's entry come from its `sections.hero`, the same way a custom page's do.
