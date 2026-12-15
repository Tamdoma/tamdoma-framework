# section-data

## Question

Q1. Which identity does the seed use to find a section's data, for hero and for blocks, and what happens when that data is missing?

Q2. How does an edit find its block after conversion (block key, page-entry-map.json, fill-local pairing)?

Q3. How do writer lists for `related-links` and `service-area-grid` reach the block, and what happens to a list shape the block cannot hold?

Q4. What happens to a section fed by `dataSource`, per projection?

Q5. How is the work split into leaves, and what proves each?

### Carries

- Signposts 2a (fix at the cause, prefer removing a rule or a second copy, stop loudly on what cannot be carried), 3a (new conversions only), 4a (steps in kept tests and in-memory pipelines, distinct values per section, no browser or boot proof).
- Opening map P11 to P20 and rebuttal R4 to R7: issues/chart/label-period-coverage/slots/merged/map.md.
- `child-listing` packing and the template `sections` container are settled and merged (issues/chart/emdash-listing-links). Not reopened.
- Operator, 2026-12-12: "For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."
- Operator, 2026-12-10: "what's the problem? Why is my CPU burning?" (no full test suite while charting)

## Findings

- Batches section-data-notes-1, section-data-rebuttal-1 and section-data-final-check-1: slots/merged/section-data-notes-1.md (skipped batches, seat letters). The final form is M1 to M19 as corrected by R1 to R8, M20 and the final check.
- The resolver rule ran in memory on every kept dev-build-emdash fixture with page data, every passing extraction fixture that commits expected data, and six pages of two real client sites: no missing section, no duplicate key. The two-instance, shared-source and multi-source fixtures each gave one block per section (cta-top and cta-bottom, service-body and intro-again).
- The no-lost-link rule (M20) ran on the same inputs: no stop on any fixture, two stops on client pages. Both were real buttons the seed drops today (secondaryCtaHref on a cta, footerCtaHref on a listing).
- The row change ran in a scratch copy of main 3ba1df6bcf: only the related-links and service-area-grid rows of block-map.json change. Red: the two goldens in block-map.test.ts and its label catalog test. Green: adapters, offer-content, block-mapping, section-field-roles, scan-section-shape-alignment and fidelity-role-source.
- Dissent: B defended joining unlabelled slices by heading (D1a) and three leaves (D5) in the blind notes and did not repeat either in the rebuttal. None stands.

- Leaf review leaf-review-1 (slots/merged/leaf-review-1.md) corrected the decision twice: a hero without data always stops (EmDash refuses an entry without the required heading), and a block may not take the id `hero` (content-update looks for a block before the page fields).

## Charting proofs

- P1, 2026-12-15, free, local, in memory. Installed EmDash 1.0.1 `normalizeBlocksData` (`node_modules/emdash/src/schema/block-values.ts`), then `blockToSectionProps`, on the proposed rows. Writer link rows with and without content, canonical rows with id, slug, label, href and is_featured true and false, and title and href town rows all pass and keep their values. A missing href, a repeated block _key and a links array under a string sub-field are each refused with the path. Identity: none. Version: emdash 1.0.1, framework main 4b52ec7220. Cleanup: scratch scripts deleted after the chart. Limits: no live EmDash instance, admin rendering or rendered page.
- P2, 2026-12-15, free, local, in memory. The resolver and the no-lost-link rule as temporary edits in a scratch copy of main 3ba1df6bcf, run through `mapSectionsToSchema` and `buildPageEntry` on the inputs listed under Findings. Cleanup: scratch copy deleted after the chart. Limits: client pages with legacy compositions could not be mapped and prove nothing.

- P3, 2026-12-15, free, local. Command: `bun .claude/skills/dev-build-emdash/scripts/build-seed.ts --project <scratch copy of dev-build-emdash/test/fixture> --composition-maps <copy>/inputs/composition-maps`, with the repo's node_modules linked into the copy. Identity: none. Version: framework main ae591244de, emdash 1.0.1. Result: `build-seed: ok`, seed files for pages, locations and site written, with no boot, login or network. Cleanup: scratch copy deleted after the chart. Limits: no fill, live EmDash or rendered page.

## Taken

A's picks under Full autopilot, 2026-12-15, not operator words. Decided by signpost 2a (fix at the cause, remove before adding, stop loudly on what cannot be carried), 3a, 4a and the evidence above.

Q1 (identity and missing data). One resolver gives a section's data key, for the hero and for every block: a non-empty `binding.consumer_id`, else `consumer`, else the single `content_source` or `content_mapping` (a one-item list counts as one). It never tries a second key after a miss, and the role is no longer a key. A block section marked `conditional` with no data is skipped. A hero section with no data always stops, because the page needs its heading. A conditional block section stops instead of being skipped when the page data holds a key that starts with its source plus `--` and that no other section of the page resolves to, because then the source was present. Every other missing key, missing identity or value that is not an object stops with the file, page, role and key. Rejected: the mapping first (the defect), the role as a key (it can take another section's data), rebuilding slice keys from headings (a copy of extraction's algorithm for inputs no current composition has), the strict content-authority parser for writer sections (it refuses ids that valid unbound sites use).

Q2 (edits). A block's `_key` is its section's data key. fill-local writes each live block to the entry map as `{key: _key, section_id: _key}`, for pages and offers, through one function. A block never takes the id `hero`, because edits use that id for the page fields: such a section stops. `collectSectionIds`, the generated ordinals, the pairing by position and the `_type` fallback go. The map format and its reader stay. Rejected: a separate key file (a second copy of one fact).

Q3 (writer lists). `TEXT_ONLY_ROLES`, `ROLE_LEAF_DROPS` and their branch go. `related-links` and `service-area-grid` get an `items` repeater like every other list role. A collection that names its required leaves requires only those, so a related link needs `href` alone. The grid's items gain `title` and `href` in the section shape contract, because its own component contract already allows that form. After mapping any section, every link in its static data must be present in the mapped fields, counted with repeats. A lost link stops conversion with the page, section key and link. That one rule covers county lists, a list bound under an unlisted prop, a grid's CTA and later shapes, with no list of roles. Rejected: packing county groups (no contract names the nested shape or the prop), three separate role checks (one rule covers them).

Q4 (dataSource sections). A `dataSource` section never reads the page's sections. `related-links` with `related-page-routes` gets its `items` from the dataset of the consuming route, checked row by row when it is read. Any other pair of role and projection stops by name, also in the read-only fit check before any write. Rejected: stopping every dataSource section (the contract tells new sites to use this one), guessing a prop for the county list.

Q5 (leaves). Two: section-identity, then section-lists, blocked by the first because it replaces the first leaf's stop for related-page-routes at the same lookup. Rejected: a third leaf for the dataset alone (one function, one row use, a full extra review and merge cycle).

Traps avoided: a block count that passes with the wrong content (proofs use distinct values), and a guard stacked on a silent loss (the causes are removed, and the one added rule covers what has no contract to carry it).

Brought back on purpose: none.
