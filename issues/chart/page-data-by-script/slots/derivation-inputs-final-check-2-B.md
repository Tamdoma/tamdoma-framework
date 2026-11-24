# Final-shape check round 2, slot B (page-data-by-script, derivation-inputs, 2026-11-24)

Read: slots/derivation-inputs-final-shape-2.md. Checked the [R2] lines only, on framework main cd021adb3d and Buffalo's working tree, read only. Break codes continue from round 1 (B1 to B18).

Result: four breaks (B19, B20, B21, B22) and two smaller gaps (B23, B24). Every other [R2] line holds.

## [C1]

- Image props from the C8 fold: holds.
- Names from a census, not a blanket rename: holds. One constraint from `section-contract.js`: it throws at load when a name in `fields` has no `field_roles` entry, so every added name needs a role in the same edit.
- Owed list: holds. `section-field-roles.test.ts`, `SHORT_LEAVES` and `label-expectations.ts` all exist under those names. `scan-section-shape-alignment.ts` reads only `writer_pattern`, so it is not owed.
- `location-sanborn` probe: holds.

## [C2]

- B19. The form list misses the lone-link line. Buffalo's writer pages hold 288 list lines of the form `- [Alden](/locations/buffalo-ny/alden)`. Committed data holds them as `{href, label}` or `{href, title}`. `SectionServiceAreaMap.astro` and `SectionServicesGrid.astro` read the link through `itemHref` in `section-content.ts`, which returns nothing for a text item. Under "no declared form becomes a text item" these items lose their link. Fix: add the lone-link form to the census list. It writes a title-only record, so word the ban as "no fallback writes a title", not "no title-only item".
- B20. The census has no single answer for sub-field names. Committed items of one component carry several names for the same part:
  - `comp-section-services-grid`: `title` or `label`, `description` or `body`.
  - `comp-section-feature-blocks`: `heading` or `title`, `content`, `description` or `body`.
  - The walk's `listItems` writes `title` and `content`. The vocabulary declares `items[].title` and `items[].description`.

  Whichever name is picked, two things follow. `NARRATIVE_FIELD_PATHS_BY_ROLE` in `section-contract.js` registers `items[].description` under `child-listing` and throws at load if that path leaves `fields`. Four components read members directly and need exactly their names: `SectionFaq.astro` (`question`, `answer`), `SectionTestimonials.astro`, `SectionOfficeDirectory.astro` (`name`, `href`), `SectionTvAppearances.astro` (`heading`). Fix: the census picks the name the walk's component reads, per role, and edits the narrative registry in the same leaf.
- `splitTitleDescription` kept for `check-extracted-entries.js`: holds. `finalize/coverage.md` "Step 4: Verify Content Coverage" still runs the checker on website runs. Its list credit block only matches items with string `title` and `description`, and skips when none match. Derived items cause no finding there.

## [C3] withdrawn

- B21. The probe fails for four components. `SectionFaq.astro` renders `entry.question` and `entry.answer` and has no text-item branch. `SectionTestimonials.astro`, `SectionOfficeDirectory.astro` and `SectionTvAppearances.astro` read their members the same way. Under [C2] a line that matches no form becomes a text item, and these four render it blank. Nothing halts:
  - The derivation has no check.
  - The Props fit in coverage Step 4 reads no item members from a named type (B6).

  So a wrong item shape is still first seen in the browser for these four roles, which is the #837 class. Fix without a body check: a role that declares item sub-fields halts on a line that matches none of its forms, naming section and line. A text item is allowed only where the role declares none. This needs no component read, so B8 stays out of the chart.

## [C5]

- Shared module with no side effects: holds. One constraint: "Step 8: Emit Status Pages" runs the generator with `node`, so the module must be plain JS that node imports.
- `/404` keeps today's handling: holds, if the `generated` skip stays in `family-membership.ts`. `family-resolver.test.ts` has two cases on it, "generated 404 census entry is excluded" and the markerless-404 case. The round 1 text "replaces the `generated:` mark" no longer applies to it.
- B22. The `status` bucket has no reader in Step 4. Step 4 runs `check-extracted-entries.js`, which does not call `family-membership.ts check`. It takes secondary units from `--secondary <composition_maps_path>/_secondary-units.txt` and sends every other unit to the composition branch, which looks for a composition in the unit's `context_paths`. A status unit taken out of the secondary set has no composition. Fix: the checker imports the same route-to-kind function and checks status units against the fixed binding, or skips them. The Step 4 scope sentence ("every `custom`, `families`, and `secondary` unit") gains `status`.
- Holds: no test I searched pins the key set of the check output. "Step 4.1: Hero Data Gate" accepts `data.hero`, so status data passes it.

## [C6]

- `homeHref` in the Step 8 panel text: holds.
- B23. The one-section halt holds on Buffalo (both pages have two sections). It halts a page the writer rule allows: `custom-page.md` "Status pages" fixes the word count and the hero, not a second section. Fix at the producer in the same leaf: that block says a status page has a second section.

## [C7] withdrawn

Holds. The generator leaves an existing data file untouched (its self-test case I), so a derived file wins wherever a unit exists.

## [C8]

- Website lane only: holds. `image-prop-wiring.md` already branches on `offer_slug` and keeps the satellite adapter in "Step 3: Resolve Sources".
- `offer-scoping/run-fixtures.ts`: holds. It asserts three strings in `media-asset-integration.md` (`offer_slug`, `src/offers/<slug>/data/`, `public/offers/<slug>/media/`). The update is owed as written.

## [C9]

- B24. Admitting source paths is half of the evidence change. In `apply-site-annotations.md` every `edit_evidence.paths` member must be in `touched_files`, `touched_files` is bounded to the Astro root, and `affected_files` goes to `review_deploy` as the exact files to ship. Under [R2] the hand edit is in `.spec/` and the changed site file is the derived data file. If the round lists only the source path, `review_deploy` does not ship the change, and an `absent` literal can stay in the derived file unchecked. Fix: the round lists the source path and every derived file the build entry rewrote. Not traced: the runner code that checks `edit_evidence` on site rounds.
- `targeted/missing-fields`: holds.
- `dev-build-emdash` `targeted/apply-change` left as is: holds as a recorded follow-up. Its text says "pre-import truth is `src/data`", so a hand edit there is lost at the next derive until the follow-up lands.

## Most important

1. B21: with [C3] withdrawn, four components render a text item blank and nothing halts. The halt belongs in the grammar, per role.
2. B19: 288 lone-link lines lose their link unless the form list gains that form.
3. B22 and B24: the status bucket and the source-path evidence each miss their second reader.
