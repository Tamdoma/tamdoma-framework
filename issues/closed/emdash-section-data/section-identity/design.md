# Design: section-identity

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

Interpretation for this leaf: criteria 1 to 5, 7 and 8 take steps in the kept `.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts`. The fit-check half of criterion 7 takes a step in the kept `.claude/skills/dev-build-emdash/test/convert-fit.test.ts`. Criterion 6 calls the exported record function from `offer-content.test.ts`, and the report quotes both call sites in `fill-local.ts`, which hold no pairing of their own. Criterion 8 can be one recorded run of `build-seed.ts` on a temporary copy of `.claude/skills/dev-build-emdash/test/fixture`, before and after (charting proof P3 shows that it runs offline). Each step uses a different heading per section, because a block count passes with the wrong text. Each step needs a keep reason under the keep rule, otherwise it stays a recorded run outside the worktree. No new test file, full suite, EmDash boot, browser or network run. The deleted files `build-seed.test.ts`, `fill-local.test.ts` and `content-update.test.ts` do not come back.

## Leaf architecture

Skill paths are under `.claude/skills/`.

Owned surfaces:
- `dev-build-emdash/scripts/lib/offer-content.ts`: `CompositionSection` gains the fields the resolver reads (`binding.consumer_id`, `consumer`, `conditional`, `dataSource`, list forms of `content_source` and `content_mapping`). One resolver replaces both lookup expressions in `buildPageEntry`. `buildPageEntry` raises the missing-data stops as `CodedError` and sets `_key` to the resolved id. The ordinal goes. One exported function decides a `dataSource` section. In this leaf it refuses every projection.
- `dev-build-emdash/scripts/fill-local.ts`: both entry-map loops in `main` push the whole record that one exported function builds from the route, data file, collection, entry id and returned blocks. The function makes every `{key, section_id}` pair. `collectSectionIds`, the `block-N` fallback and the `_type` fallback go. A returned block without a string `_key` stops, because a guessed pair sends an edit to the wrong block. `fill-local.ts` runs `main` on import, so the function lives in a module a test can import, such as `offer-content.ts`.
- `dev-build-emdash/scripts/lib/convert-fit.ts` `compositionFindings`: reports the `dataSource` refusal through the same function, with a finding code and fix text beside `ROLE_UNMAPPED`.
- `dev-build-emdash/subroutines/convert.md`: the sentence that says missing keys are skipped silently, and the finding table.
- The two kept tests named above.

Resolver order (literal): non-empty `binding.consumer_id`, `consumer`, `content_source`, `content_mapping`. A list counts only when it holds exactly one source. Nothing after a miss. A section with a `dataSource` is decided before the resolver runs.

States the change alters and who relies on them:
- The block `_key` was `<type>-<slug>-<n>`. EmDash requires it to be unique in the field (`node_modules/emdash/src/schema/block-values.ts` `normalizeBlocksData`), and extraction refuses two sections with one id (`CONSUMER_ID_COLLISION` in `dev-build-astro/scripts/extract-template-family.ts`), so no duplicate check is added here. `dev-build-emdash/scripts/content-update.ts` finds a block by `section_id` and then by live `_key`. Both are now the same value and its code does not change.
- The entry map keeps its file format. Maps of already converted sites keep their old pairs and still read.
- `buildOfferEntry` and `add-offer.ts` reach the same `buildPageEntry`, so an offer gets the same stops.
- The hero is stored in page fields, not a block. `content-update.ts` addresses it as `sectionId: "hero"`. That stays. `planContentFixes` looks for a block with that id first, so a block with the id `hero` would take the page's edits. `buildPageEntry` refuses one, the canonical id of a later `dataSource` section included.
- A hero without data gives an entry without `heading`, which the kit row requires and EmDash refuses at create. Today that shows up late. Now the hero stops at its missing data, conditional or not. Pages whose composition has no hero section are unchanged.
- Sections whose row has no block type (`blockType: null`) make no block today and keep making none. They are not looked up.
- Compositions can name a `sectionRole` through a legacy form. `sectionRole` is unchanged.
- Callers choose the `sections` container of a page document before they call `buildPageEntry`. That choice is unchanged.

Open for the plan: the error code names for a missing entry, a section without identity and the `dataSource` refusal. Use one style with the existing `ROLE_UNMAPPED` and `CONTENT_SHAPE_INVALID`.

Exclusions:
- The list rows of `related-links` and `service-area-grid`, the canonical dataset and the lost-link rule belong to section-lists. Until it lands, a site with a `dataSource` section cannot convert. That stop is intended.
- Already converted sites are not migrated (signpost 3a).
- Two hero sections on one page, the choice of page container and content-update are unchanged.
