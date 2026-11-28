# Brief: canonical-list-binding

## What

Add a projection kind to the shared prop parser `.claude/skills/_shared/libraries/binding-resolution/index.js` `propBinding`, beside `ref` and `literal`: a `binding.props.<prop>` value `{ "projection": "<name>" }`. Build one projection by script from the stamped page plan (`page-plan.yaml`): the office town list, the `geo_area` routes sharing the page's `office`, without the page's own town, each as an item `{ title: <name>, href: <route> }` in plan order. A `geo_area` page's own town is itself. A `geo_service` page's own town is the `geo_area` entry with the same `office` and `area`. A page plan flag on `extract-template-family.ts`, `derive-page-data.ts` and `build-entry.ts` carries the plan to the page derivation (`lib/page-data/derive.ts`), which writes the built list into the page data at the bound prop, so a section's heading and intro bind to writer sections and its collection binds to the list, in one page data file.

## Why

Thin town pages could not show nearby towns as tiles, because a section cannot take its heading from writer copy and its tiles from route data (Tamdoma/tamdoma-framework#818). The page plan is the town list's one home.

## Done-criteria

1. On `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml`, each `geo_area` route's built list equals the other `geo_area` routes of its office in plan order, each item `{ title: <name>, href: <route> }`.
2. On a hand-built page plan with a `geo_service` entry, its list equals the `geo_area` routes of its office without the `geo_area` entry of the same `office` and `area`.
3. A `related-links` section binding a writer heading and intro plus the office town projection on `items` derives page data holding the writer text and the built items. Derivation fails naming the page, section and prop for an unknown projection name and for a value carrying `projection` together with `ref` or `literal`, in write and check mode. In write mode it also fails for a projection-bound page with no page plan input and for one whose normalized route matches no `geo_area` or `geo_service` plan entry. Check mode with no page plan passes that section with its shown `items` counted as covered.
4. `build-entry.ts` given a page plan forwards it to the derivation, and its website lane over a fixture project whose composition binds the projection writes the built items into that page's data file.
