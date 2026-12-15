# Design: section-lists

## Binding decisions, verbatim

### Signposts (issues/chart/label-period-coverage/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-15, not operator words: 1a 2a 3a 4a.

1a by speed (standing value) and the observed cost in #1066. 2a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code that is causing these problems?". 3a by evidence: the stored-type limit and the 2026-12-14 decision. 4a by the operator's standing words quoted in Q4. Rejected: 1b and 1c (no outcome gain), 2b (the loss returns), 3b (live access, reopens a settled decision), 4b (slow runs).

Traps avoided: 1a small settled fixes idling behind open decisions; 2a a guard stacked on a silent loss; 3a breaking stored block types; 4a proofs that pass by count while the wrong content is seeded.

Nothing dropped.

### section-data (issues/chart/emdash-section-data/forks/section-data.md `## Taken`)

A's picks under Full autopilot, 2026-12-15, not operator words. Decided by signpost 2a (fix at the cause, remove before adding, stop loudly on what cannot be carried), 3a, 4a and the evidence above.

Q1 (identity and missing data). One resolver gives a section's data key, for the hero and for every block: a non-empty `binding.consumer_id`, else `consumer`, else the single `content_source` or `content_mapping` (a one-item list counts as one). It never tries a second key after a miss, and the role is no longer a key. A block section marked `conditional` with no data is skipped. A hero section with no data always stops, because the page needs its heading. A conditional block section stops instead of being skipped when the page data holds a key that starts with its source plus `--` and that no other section of the page resolves to, because then the source was present. Every other missing key, missing identity or value that is not an object stops with the file, page, role and key. Rejected: the mapping first (the defect), the role as a key (it can take another section's data), rebuilding slice keys from headings (a copy of extraction's algorithm for inputs no current composition has), the strict content-authority parser for writer sections (it refuses ids that valid unbound sites use).

Q2 (edits). A block's `_key` is its section's data key. fill-local writes each live block to the entry map as `{key: _key, section_id: _key}`, for pages and offers, through one function. A block never takes the id `hero`, because edits use that id for the page fields: such a section stops. `collectSectionIds`, the generated ordinals, the pairing by position and the `_type` fallback go. The map format and its reader stay. Rejected: a separate key file (a second copy of one fact).

Q3 (writer lists). `TEXT_ONLY_ROLES`, `ROLE_LEAF_DROPS` and their branch go. `related-links` and `service-area-grid` get an `items` repeater like every other list role. A collection that names its required leaves requires only those, so a related link needs `href` alone. The grid's items gain `title` and `href` in the section shape contract, because its own component contract already allows that form. After mapping any section, every link in its static data must be present in the mapped fields, counted with repeats. A lost link stops conversion with the page, section key and link. That one rule covers county lists, a list bound under an unlisted prop, a grid's CTA and later shapes, with no list of roles. Rejected: packing county groups (no contract names the nested shape or the prop), three separate role checks (one rule covers them).

Q4 (dataSource sections). A `dataSource` section never reads the page's sections. `related-links` with `related-page-routes` gets its `items` from the dataset of the consuming route, checked row by row when it is read. Any other pair of role and projection stops by name, also in the read-only fit check before any write. Rejected: stopping every dataSource section (the contract tells new sites to use this one), guessing a prop for the county list.

Q5 (leaves). Two: section-identity, then section-lists, blocked by the first because it replaces the first leaf's stop for related-page-routes at the same lookup. Rejected: a third leaf for the dataset alone (one function, one row use, a full extra review and merge cycle).

Traps avoided: a block count that passes with the wrong content (proofs use distinct values), and a guard stacked on a silent loss (the causes are removed, and the one added rule covers what has no contract to carry it).

Brought back on purpose: none.

### Standing design

/home/ivan/.akrogon/releases/24cf04db548c690d1a1d4250d26e94bee70a8eb1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: criterion 1 is the generator's `--check` plus the kept `.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts`. Its golden rows for the two roles assert the loss today, so they are false expectations to change with a `Test-Change:` line. Criterion 8 is that file's label catalog test. Criteria 2 to 5 and 7 take steps in the kept `.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts`, and the boolean leaf through the adapter takes a step in `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` only if no kept step reaches it. The fit-check half of criterion 6 takes a step in `.claude/skills/dev-build-emdash/test/convert-fit.test.ts`. The joined run of criteria 2 to 4, from static data through installed EmDash `normalizeBlocksData` to `blockToSectionProps`, can be one recorded run through `akrogon run-check`. Criterion 4's route half is proven on the caller, not only on `buildPageEntry`: a recorded run of `build-seed.ts` on a temporary copy of `.claude/skills/dev-build-emdash/test/fixture` (charting proof P3 shows that it runs offline) with a nested template route whose slug differs from its route name, such as `/services/plumbing`. Each step needs a keep reason. No new test file, full suite, EmDash boot, browser or network run.

## Leaf architecture

Skill paths are under `.claude/skills/`.

Owned surfaces:
- `_shared/schemas/section-shape-contract.ts`: `related-links` items gain `label`, `id`, `slug` and `isFeatured` beside title, content and href. `required: ['href']` stays. `service-area-grid` items gain `title` and `href` beside county and links. Keep each row's `fields` and `field_roles` in step with its items.
- `dev-build-astro/scripts/generate-emdash-block-map.ts`: remove `TEXT_ONLY_ROLES`, `ROLE_LEAF_DROPS`, `dropsLeaf` and the text-only branch of `roleFields`. In `leafRequired`, a collection that declares `required` requires exactly those leaves, and one that declares none inherits as today. `isFeatured` is a `boolean` leaf. `id` and `slug` are strings. Rewrite the header paragraph about the carve-out. Regenerate `kit/emdash/block-map.json` with the script.
- `dev-build-emdash/scripts/lib/block-mapping.ts`: the sub-field type union and its checks accept `boolean`.
- `dev-build-emdash/scripts/lib/offer-content.ts`: the dataset read, the pair decision and the lost-link rule. `mapRepeaterItems` keeps a boolean value as it is.
- `dev-build-emdash/scripts/build-seed.ts`: its three `buildPageEntry` calls pass the page's full route, which is `comp.page` for custom pages, `route.route` for rule-built families and the `routeByDataFile` result for the others. The entry slug is not the route: `/services/plumbing` needs `related-page-routes--services-plumbing.json`.
- `dev-build-astro/scripts/lib/navigation/index.js`: add the existing `pageRouteSlug` to `module.exports`. Do not write a second copy of it. This file is hand-written source with no TypeScript twin. The `.ts`-only rule in the root CLAUDE.md is about `.claude/hooks/` and `.claude/workflow/scripts/`, so it does not apply here.
- `dev-build-astro/kit/emdash/labels/en.json` and `hr.json`: labels for the new slugs.
- `dev-build-emdash/scripts/lib/convert-fit.ts`: reports only pairs the decision function refuses.
- `dev-build-emdash/subroutines/convert.md`: the supported pair and the lost-link stop, with its fix. For a block fed by writer data, the fix is the existing second-design steps in the same file: a new role and row in `block-map.project.json`, the section switched to that role, and its `content_source` kept on the original key. A row cannot reuse a kit role (`loadMergedBlockMap` refuses it). Those steps do not fit a hero or a canonical `related-links` section. There the operator removes the extra link from the static page or reports the missing kit field.
- The kept tests named above.

Dataset rules (literal):
- File: `related-page-routes--<pageRouteSlug(consuming route)>.json`, in `src/data/shared/`, or in `src/offers/<slug>/data/` for an offer (`dev-build-astro/subroutines/prep/shared-data-prepass.md`, `offer_slug`). The route picks the file, not the variant written in the composition, because one template serves many routes (`dev-build-astro/subroutines/phases/page-assembly.md`, Route projection consumption).
- Row: string `id`, `slug`, `label` and `href`, optional boolean `isFeatured`.
- Block id: the section's non-empty `binding.consumer_id`, else the canonical id from `consumerId` in `dev-build-astro/scripts/lib/composition/content-authority.js`, which is right for `dataSource` sections.
- Fields: the composition section's literal props are the framing, the dataset is `items`, and only fields the row declares are kept.

Lost-link rule (literal): a link is a non-empty string value under a key that ends in `href`, in any letter case, at any depth of the section's static data. Compare the values with those under such keys in the mapped fields, counting repeats. A value that is left over stops conversion. It runs on every role, for the hero and for blocks, where the mapped fields are built. A link inside Markdown text is not such a key and is covered by the text itself.

States the change alters and who relies on them:
- Stored block shape: both block types lose their lifted top-level fields and gain `items`. `mapSectionsToSchema` writes the schema for pages and offers from the same rows. `adapters.ts` `foldFields` already turns repeater rows and `is_featured` back into props, so the adapter needs no edit (charting proof P1).
- `links` stays a string sub-field. EmDash refuses an array there with its path, and the lost-link rule does not fire for it because the array is copied whole.
- A related-links list with a plain text row stops at the existing repeater shape check. It was dropped in silence before.
- Other readers of the contract (`dev-build-astro/scripts/lib/page-data/derive.ts`, `dev-build-astro/scripts/lib/composition/section-contract.js`, the render coverage `data-extractor.ts`) look for other leaf names. Charting ran section-field-roles, scan-section-shape-alignment and fidelity-role-source green with the new items.
- Real sites can now stop on a second CTA button or a listing's footer button. Both were dropped in silence. That stop is intended.

Routes (literal): an offer's route is `/<offer slug>`, set in `buildOfferEntry`, which `add-offer.ts` uses too. In the family loop the route can be undefined. A `related-page-routes` section on such a page stops and names the data file.

Exclusions:
- Any packing of county groups, and the prop name for `county-grouped-cities`, `service-family-routes` and `location-family-routes`. They stop by name.
- New kit fields for a second CTA or a footer CTA.
- Already converted sites are not migrated (signpost 3a).
- Generating or repairing the dataset belongs to the dev-build-astro prepass.
