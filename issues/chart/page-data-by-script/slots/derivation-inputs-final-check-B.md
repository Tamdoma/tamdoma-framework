# Final-shape check, slot B (page-data-by-script, derivation-inputs, 2026-11-24)

Read: slots/derivation-inputs-final-shape.md. Checked on framework main cd021adb3d and Buffalo's working tree, read only. Every break below was read or run by me today unless it says "not observed".

Result: C4 holds. C1, C2, C3, C5, C6, C7, C8 and C9 each have at least one concrete break. None reopens a rejected option.

## C1 kind from the vocabulary

- B1. "Literal props pass through" is false for `image`. All 10 Buffalo `image` bindings are `{literal: "/.spec/shared/business/media/…"}` strings. The components want an object (`SectionHeroCenteredImage.astro` requires `image: SectionImage`), and the committed data holds an object with a `/media/` `src`. Passed through, the derived file holds a `.spec` identity string. Two things then fail: the component gets a string, and `rewriteDataFiles` rewrites that string, so "publish finds nothing in derived files" is no longer true. Fix: image props are not literals for C1. The image fold in C8 owns them.
- B2. `dev-build-astro/test/emdash-kit/adapters.test.ts` reads `component_props as readonly string[]` for `faq`, `client-gallery` and `body-prose`. It fails when the list becomes a name-to-kind map. Owed rewrite in the same leaf (signpost 5a).
- B3. One Buffalo section binds two collection props to one ref: `templates/location-sanborn.json`, role `child-listing`, component `comp-section-services-grid`, props `items` and `groups`. The taken rule "two collection forms in one section halt" would stop that family (6 members) in the snapshot. Decide before handoff which units feed which prop.
- Holds: the three renames do not hit `NARRATIVE_FIELD_PATHS_BY_ROLE` in `section-contract.js`. Its registered paths are `body` under `section-intro`, `items[].description` under `child-listing` and three `blocks[].content` paths. Rename `required_fields: ['links']` under `related-links` in the same edit, because `generate-emdash-block-map.ts` reads it.

## C2 one item rule, `splitTitleDescription` deleted

- B4. `listItems` writes text items or `{title, content}`. Buffalo's committed data holds item shapes it cannot write, and the components read them:

| Component | Item keys in committed data | Items |
|---|---|---|
| `comp-section-faq` | `question`, `answer` | 347 |
| `comp-section-location-details` | `label`, `value` | 102 |
| `comp-section-testimonials` | `quote`, `attribution` or `author`, `source` | at least 132 |
| `comp-section-office-directory` | `name`, `address`, `hours`, `phone`, `phoneHref`, `rating` | 6 |
| `comp-section-tv-appearances` | `heading`, `href`, `linkText` | 12 |
| `comp-section-process-steps` | `title`, `body` | 351 |

  "The only item rule" covers list lines. The final shape names no rule and no field names for question pairs, quotes, label and value rows or office rows. Fix: state the item field names per role (the vocabulary's sub-fields are the natural home) before the leaf is written.
- B5. The helper is still live for the landing lane. `check-extracted-entries.js` uses it in the block commented "The extractor splits list lines into fields of one item", which credits `{title, description}` items. `advertising-landing-page.md` still dispatches `dev-extract-batch` and `data-extraction-finalize`, and offer data is not derived. Dropping the import removes that credit on landing runs. Not observed on a real landing run. Fix: say whether the landing lane keeps the helper until it leaves agent extraction.
- Holds: only two files import the helper, `extract-template-family.ts` (the script being rewritten) and `check-extracted-entries.js`.

## C3 body need from Props, judged by `propsMisfit`

- B6. Main's loader reads no item need from a named item type. I ran `loadComponentProps` on `interface Props { items?: Question[] }` with `Question { question: string; answer: string }` declared above it. It returned `items` with no `itemFields`. The inline form `{ question: string; answer: string }[]` returned `itemFields: question, answer`. Every typed item type on Buffalo is named (`Question`, `Review`, `Office`, `Appearance`, `FeatureItem`). So the done-criterion "`componentPropsFor` reads every component" can pass while the rule judges nothing. Fix: add to the done-criterion that `SectionFaq.astro` `items` returns `question` and `answer`.
- B7. Once B6 is fixed, B4 turns into halts. With `{title, content}` items, `faq` (10 sections), `office-directory` (2) and `tv-appearances` (1) lack their required members.
- B8. "Where component files exist" is not true at the first run. The second correction of forks/page-data-design.md has `phases/content-extraction.md` run the derivation, in `development-data-extraction`. `local-business-website.md` marks `development-component-build` as `parallel-with: development-data-extraction`. Consequence: either the judge is skipped in the data phase, so one script behaves two ways and the misfit shows only after page assembly, or the data phase halts on unreadable components. Fix: the derivation phase runs after component build.
- B9. `propsMisfit` is not in the `module.exports` of `candidate-binding.js`. Small: export it, or move it beside the resolvers in `binding-resolution`.

## C4 status units through `units[]`

Holds. Buffalo's manifest has 131 units and 0 missing files. One dependency on C5: a status unit that leaves the secondary set must be skipped in `family-membership.ts` at the line that skips `generated` today, or it fails `UNASSIGNED_PAGE`.

## C5 route-to-kind function from `generate-status-pages.mjs`

- B10. The module cannot be imported as it is. It calls `main()` at the top level with no guard, and `main` exits 2 when `--project` or `--forms` is missing. An import from the derivation or from `family-membership.ts` ends the importing process. Fix: a main guard, or a small module that the generator, the derivation and family membership all import.
- B11. `/404` can be a writer unit. `arch-create-ia/kit/contracts.md` "pageType Values" lists "404 page | CUSTOM". The function gives it kind `not-found`, so C5 takes it out of membership, C6 has no binding for it and C7 keeps seeding it. Buffalo has no 404 unit, so the snapshot holds. Fix: say that the function covers `thank-you` and `form-error` only, or that a 404 unit gets the status binding.
- Holds: a `_shared` script importing from a skill folder has precedent (`check-site-design.ts` imports from `dev-render-satellite`).

## C6 status binding with `homeHref`

- Holds on Buffalo's sources. Both writer pages have an H1, two paragraphs, one link line, then `## Call Us` with two bullets. `shared/meta-lookup.json` has `/thank-you` and `/form-error`. The derived `thank-you.json` gains `homeHref: "/"`, which the committed file lacks. That is harmless.
- B12. Nothing on main reads `homeHref` (0 hits in `dev-build-astro`). `page-assembly-finalize.md` "Step 8: Emit Status Pages" tells the builder the panel renders `data.hero`, `data.block` and `data.home`. A panel built from that text sends "Try the form again" to `/`. Fix: the panel text changes in the same leaf.
- B13. `block` assumes a second section. `write-content/subroutines/units/custom-page.md` "Status pages" fixes the word count and the hero, not the sections. Buffalo's second section comes from its own `secondary-form` stem. Buffalo's `StatusPanel.astro` requires `block` and calls `data.block.body.split`. A one-section status page gives no `block` and the panel throws at build. Fix: the binding halts naming the page, or `block` is optional in the panel contract.

## C7 generator halts for root status routes

- B14. `dev-build-astro/test/lead-trigger/run.js` has a case that expects `src/pages/thank-you.astro` in the generator's `written` list. Three of its four fixture projects (`distinct-ga4`, `formspark-wired`, `owned-none`) have no `thank-you.json`. I did not trace which project that case runs on. If it is one of the three, the halt fails the test and a fixture edit is owed in the same leaf.
- B15. Nothing plans the two routes. `arch-create-ia` and `arch-create-wireframe` have no rule for them (census, not re-checked), and Buffalo's own page plan has none. So any site with a form and no planned rows halts at Step 8, at finalize, after every page is assembled. The fixture line covers the snapshot only. Fix: an IA rule that plans both rows when a form exists lands before or with C7. Without it C7 turns a default into a late halt, which the #826, #834 and #835 locks rule out.

## C8 removed page-data writes

- B16. `image-prop-wiring` Step 5 also serves the landing lane. `advertising-landing-page.md` dispatches `data-extraction-finalize`, and its "Finalize order" note places `phases/image-prop-wiring` there. Offer data is agent-extracted and not derived. C8 dropped the word "website" that the merged notes had. Removed outright, offer data has no image writer, and the satellite adapter (Step 3) loses its only write-back. Fix: the write is removed for the website lane only.
- Holds: clearing by unit file list builds no stale page. `page-assembly.md` has `getStaticPaths` inline the resolved members, not glob a folder. A removed unit's data file stays on disk, which is litter and not a break.
- Holds: the media and team removals. No blueprint binds their inputs, the landing blueprint included.

## C9 hand-edit routes go to the source

- B17. The routes are scoped to the Astro root, so this is more than a wording change.
  - `targeted/apply-site-annotations.md` "Step 2: Map Route And Source Owner" maps each target to an owner "under `output_path`: route data, Astro component/page, or Svelte island". Its evidence rule says `edit_evidence.paths` name Astro source owners only and must be in the round's `touched_files`.
  - `targeted/apply-change.md` takes `repair.path` relative to `output_path` and says not to require `writer_content_path`.
  - Writer pages and compositions live under `.spec/`, outside `output_path`.
  - Consequence: C9 needs new inputs on these routes and a changed evidence rule for site review rounds. Not observed: whether `hooks/pretool/declared-output-window.ts` blocks a write outside the declared outputs.
- B18. `targeted/missing-fields` is a `dev-extract-batch` repair unit. The taken Q6 removes extraction units for the website lane, so the route has no website dispatcher left to repoint. It is deleted there and kept as is for the landing lane.

## Most important

1. B4, B6 and B7 are one gap: the final shape has no item field names. Today the body rule is silent (B6). Once it works, it halts 13 good Buffalo sections (B7).
2. B10 stops the importer on the first run.
3. B15 and B16 break lanes outside the snapshot: every form site with no planned status rows, and landing pages.
