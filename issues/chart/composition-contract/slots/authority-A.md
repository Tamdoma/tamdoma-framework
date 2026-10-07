# authority: A view (written before reading B)

HEAD 09f8b8047, inspected 2026-10-06.

## Surface
- composition-v1 per-section authority: exactly one of `content_source` (one writer section ID) or `dataSource` (canonical inventory). design-create-compositions/kit/contracts.md:69, rule 13 at :314. `mediaSource` and `propsSource` are explicitly not content authorities (:75-76).
- Orphan rule 19 (:320), Gate 11 (finalize/composition-validator.md:244-252), fixture validator `validateOrphan` (scripts/verify-composition-rules-fixtures.js:80-110) all read one string per section.
- N:1 path: dev-build-astro kit/contracts.md Section C (:70-90) slices an H3 unit per consumer by props.eyebrow/heading, key `<source>--<slug>`. Halts `N1_SOURCE_UNRESOLVED` (phases/content-extraction.md:217, scripts/verify-composition-coverage.js:352). Page assembly reads `data.sections[key]` and says every resolved-composition section has an entry (phases/page-assembly.md:203).
- `required_fields` is [] for most roles (section-shape-contract.ts:6-116). Only stats, cta, related-links, faq-like `items`, and hero have any.

## D1 · 1:N (one component, several written sections)
- 1a (recommended): `content_source` accepts a string or an ordered array of section IDs. One field stays the only writer authority. Extraction is unchanged: each written section keeps its own entry under its own ID. Page assembly gives the component the entries in array order. Orphan, Gate 11 and coverage read the array. Pitfall avoided: no invented combined key, no second field, unit IDs stay intact for coverage.
  - Rule: a source ID inside an array on a page may not also be an N:1 sliced source on that page (HALT, names both sections). Keeps the two paths from mixing.
- 1b: Stopsol `merged_sources` beside `content_source`, blocks appended to the first entry. Two authority fields (the lock), and the second section's heading/structure is lost inside another entry.
- 1c: one discriminated `source` field replacing content_source/content_mapping/dataSource. Cleanest model, but renames a field every composition, template and script reads. Larger than the problem.

## D2 · Props-only section (takes nothing from the writer)
- 2a (recommended): an explicit third authority, `"content_source": null` is not used. Add `propsOnly: true` to the exactly-one set (content_source | dataSource | propsOnly). Validator requires the component's declared props for its shape to be present in `props`. Extraction writes no entry and the section is not an N:1 consumer. Page assembly passes props only. Pitfall avoided: the composer says it, the build does not guess.
- 2b: Stopsol implicit rule (props cover required_fields means no slice). With required_fields [] on most roles it marks every role as props-satisfied, so a forgotten writer source passes silently.
- 2c: keep content_source on the band and add a matching props.heading. Fakes a writer link and breaks when copy changes.

## Effects on other forks
- shape-acceptance: unaffected by D1 (each entry keeps its own shape detection), but array entries can carry different shapes, so the component must declare which shape each position takes.
- role-fields: D2 needs "props satisfy the role" to mean something. That depends on role-fields deciding who must produce eyebrow/CTA.
- family-membership: independent.
- Image ownership (fog) is settled by media-delivery media-copy 3a.

## Leaf work (either recommended pair)
contracts.md fields + rules 13 and 19, composition-validator Gates 2/11, verify-composition-rules-fixtures.js, design-create-compositions build/page-composition instructions, dev-build-astro Section C, content-extraction Step 3, verify-composition-coverage.js, page-assembly :203 wording. Fixtures: two-source component, props-only stats band beside a real consumer of the same writer section, array+N:1 collision HALT, forgotten writer source still HALTs.
