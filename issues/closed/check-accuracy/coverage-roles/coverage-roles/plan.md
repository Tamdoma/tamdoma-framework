# Plan: coverage-roles

## Acceptance criteria (from brief, verbatim mapping)

1. A page whose data carries image metadata (`slot`, `src`, `alt`, `source`, `treatment` and its children) and whose rendered page shows all its copy passes render coverage with no finding for any metadata field.
2. A label-and-body value rendered as separate label and body elements passes. Deleting the body while keeping the label fails.
3. Deleting an ordinary visible paragraph, or a short visible typed value, from the rendered page fails.
4. A component-specific prop the composition records as shown under a noncanonical name, such as `headingLine1` or `categoryLabel`, passes when rendered and fails when its rendered text is deleted.
5. Deleting secondary-page prose from the rendered page fails.
6. A data field outside the copy projection and not classed as link, asset or structure is reported by its path as unclassified, never dropped from coverage.
7. Every field path of the section vocabulary carries exactly one role (copy, link, asset or structure) in the one shape authority, and the extracted-entries check can read the same roles.
8. The recorded real build and render coverage run of the composition spine still passes.

## Decisions

- **D1 (Q: expected-copy projection)** — `data-extractor.ts` rebuilds the expected set as a classified leaf walk of each data file. Every scalar leaf gets a coverage path `entry.leaf` (repeaters collapsed to `[]`); its role resolves in this order:
  1. Section-entry detection: a record with a string `sectionId` inside `sections` or at file root is an entry; `sectionId`, `parseStatus`, `component` and `blocks[].shape` are `structure`.
  2. `SectionImage` member detection: a record carrying `src` and `alt` (canonical `{slot, src, alt, source, treatment?, caption?}` per `dev-build-astro/kit/contracts.md:299-317`, including the singular `image` alias) gives `slot/src/alt/source/treatment.*` the `asset` role; other members fall through.
  3. Vocabulary path role: the leaf path is looked up against `field_roles` of the entry's declared role(s), then of every other role (same storage key, different declared role, e.g. spine `items[].service` under a `body-prose` entry). `link`, `asset`, `structure` class the leaf; `copy` plus every remaining leaf under a bound entry is copy.
  4. Composition coverage: for each data-file entry the map's `binding.consumer_id`/`consumer` key binds the entry; every leaf scalar under a bound entry is copy unless rules 1–3 classed it otherwise, and literal `binding.props` values under `binding.shown` join the expected set even when absent from the entry.
  5. Archetype secondary prose: under an archetype stem (`nonindexable-archetypes.json` segments + `404`), leaf scalars under `SECONDARY_PROSE_KEYS` (`eyebrow/title/lead/heading/body`) are copy.
  6. Anything left is `unclassified`: reported by path (`routeReport.unclassified[]`), fails its route, and is never matched or dropped.
- **D2 (Q: composition source)** — `CoverageContext` gains `composition_maps_path`, resolved from `inputs.composition_maps_path` on the test-verify handoff, then the producer handoff's `inputs`/`outputs` (first existing path, like `project_path` today). Absent → `MISSING_INPUT` naming `composition_maps_path`; the path is never discovered by filesystem search. Map resolution: `custom/<stem>.json` first, then every `templates/*.json` whose `pages[]` contains the data file's stem (basename without `.json`). A covered file with no matching map leaves its entries unclassified per D1-6.
- **D3 (Q: role representation)** — Each vocabulary entry gains `field_roles: { '<path>': 'copy'|'link'|'asset'|'structure' }` keyed exactly by `fields` (the open question's choice: `fields` stays a string array so `section-contract.js`, `extract-template-family.ts`, `generate-emdash-block-map.ts` and the `scan-section-shape-alignment` fixture copies need no parse changes). `section-contract.js`'s loader validates `field_roles` covers every `fields` element exactly once with a valid role — one authority, no second registry. Role table: all copy except `blocks[].shape`=structure, `ctaHref`/`links[].href`/`items[].href`/`items[].links`=link, `images[].slot`/`images[].media_path`=asset.
- **D4 (Q: unclassified reporting)** — `ParagraphStatus` stays the shared `SentenceStatus`; unclassified fields are not paragraphs. `RouteReport` gains `unclassified: string[]` (coverage paths) and `RenderCoverageReport` gains `unclassified`; a route fails on `missing_count > 0 || unclassified.length > 0`. `ExpectedFixture`/`verify-fixtures.ts` gain optional `unclassified` (count) checking.
- **D5 (Open: label/body relation)** — No global punctuation strip, no word-bag. `toTypedParagraph` computes `pair` when a string value holds exactly one `": "` with non-empty sides and a label side ≤ 80 chars containing no `.!?`; `matchSentence` checks `pair` only after the normalized substring match fails, requiring both re-normalized parts as corpus substrings (the matcher keeps the relation: deleting the body while the label stays fails). `WriterSentence` gains `pair?: [string, string]`; only render-paragraph typed values set it.
- **D6 (Q: which stage-12 fixtures)** — Real good case stays the recorded spine stage-11/12. Synthetic labelled variations live in `composition-spine.test.ts` stage-12 as project-overlay + dist-copy helpers (no second `astro build`): canonical `SectionImage` merge (C1), `{service:"Same-day", price:"Within 2 hours: parts stocked"}` pair (C2), `headingLine1`/`categoryLabel` shown props (C4), archetype `thank-you` secondary prose (C5), unclassified top-level `slogan` (C6). The build's project overlay supplies `composition-maps/templates/service.json` (copy of recorded `stage-10/inputs/composition.json`) and a third page-map/dist entry for the archetype variant.
- **D7** — Existing `TYPED_SKIP_KEYS`/`SECONDARY_PROSE_KEYS` skip-list mechanism is deleted (design lock: skip-list growth rejected). `collectContentStrings` keeps `content`-reference dereferencing; prose paragraphs still come only from `content`-keyed copy strings (blocks content, archetype prose); every other copy leaf is a typed paragraph (typed stays matched below `MIN_PROSE_CHARS`, matcher.ts:8).
- **D8** — `callout` vocabulary `required_fields` in the `.md` table reads `[]`; the live `.ts` hero row carries `required_fields: ['heading']` plus `eyebrow`,`subheadline` — the `.ts` is authoritative; the `.md` table gains `field_roles` and is regenerated to match.

## Read-first

- `.claude/skills/_shared/schemas/section-shape-contract.ts`, `section-shape-contract.md`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/{data-extractor,handoff,coverage-core,types}.ts` + `verify-fixtures.ts`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{matcher,normalizer,types}.ts`
- `.claude/hooks/tests/composition-spine.test.ts` stage-11/12 helpers (`spineBuild`, `spineCoverage`, `droppedScalarBuild`) and `fixtures/composition-spine/recordings/stage-10/inputs/`
- `.claude/skills/dev-build-astro/kit/contracts.md` SectionImage (:295-322) and entry shape (:13-44)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`, `check-extracted-entries.js` `collectValues`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`

## Interfaces

- `SectionShapeEntry.field_roles: Record<string, SectionFieldRole>`; `export type SectionFieldRole = 'copy'|'link'|'asset'|'structure'`.
- `WriterSentence.pair?: [string, string]` (raw sides, re-normalized at match time).
- `CoverageContext.composition_maps_path: string`; `RouteReport.unclassified: string[]`; `RenderCoverageReport.unclassified: string[]`.
- `extractDataFiles(projectPath, compositionMapsPath)`; map shape consumed: `contentArea.sections[].{binding.consumer_id|consumer, shape|content_atoms[].role, binding.props, binding.shown}` (template-composition-v1); `composition-v1` sections without `binding` contribute their `consumer`/`shape` only.

## Waves

Wave 1 (1 unit):
- U1 `section-shape-contract.ts` + `section-shape-contract.md` + `section-contract.js` loader validation: add `field_roles` per D3, `SectionFieldRole` export, doc table/field-role section. Readers (`extract-template-family.ts`, `generate-emdash-block-map.ts`, scan-section-shape-alignment inlined fixtures) unchanged-function.

Wave 2 (2 units, both need U1's `field_roles`/`SectionFieldRole`):
- U2 `render-paragraph-coverage` product code: `handoff.ts` (composition_maps_path per D2), `types.ts` (D4 + context field), `data-extractor.ts` (classified walk per D1/D7), `coverage-core.ts` (unclassified aggregation), `mockup-paragraph-coverage/scripts/lib/{types,matcher}.ts` (D5).
- U3 `verify-fixtures.ts` + every `kit/fixtures/*`: add `composition-maps/` map per fixture (template map, consumers = entry keys, shown = rendered prop keys), `expected.json` `unclassified` support, runner handoff wiring.

Wave 3 (1 unit, needs U2+U3):
- U4 `composition-spine.test.ts` stage-12 synthetic variants per D6 + `spineCoverage` handoff `composition_maps_path` + stage-11 overlay composition map; `test-verify/subroutines/verify/render-coverage.md` halt-code line adds `MISSING_INPUT` for `composition_maps_path`.

Doc impact: `section-shape-contract.md` (field_roles column/section), `render-coverage.md` subroutine (one line for the new MISSING_INPUT); no agent files affected.

## Criterion proofs (test → evidence)

- C1 — new stage-12 case `spineCoverage` on overlay: `status pass`, no paragraph/`unclassified` text matching `composition|media-manifest|image-manifest|objectFit`. Command: `akrogon run-check --name spine-roles -- bun test ./.claude/hooks/tests/composition-spine.test.ts`. Size: minutes (one astro build). Rerun: any extractor/contract change.
- C2 — new stage-12 case: pair passes built overlay; `price`-body deleted from dist copy → `fail` with MISSING on the pair. Same command.
- C3 — existing stage-12 `a scalar the page drops turns the spine red` (fail on `<dd>` strip) proves typed deletion; ordinary-paragraph deletion proven by existing fixture `fail-dropped-paragraph-nonfirst-route` via `verify-fixtures.ts`. Command for fixtures: `akrogon run-check --name render-fixtures -- bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`. Size: seconds.
- C4 — new stage-12 case: overlay composition `binding.shown`/`props` gains `headingLine1`, `categoryLabel`; pass on built overlay, fail when rendered text removed. Same command as C1.
- C5 — new stage-12 case: archetype overlay page (`src/data/_approved/pages/thank-you.json` + dist page + page-map entry); pass, then body deleted from dist → fail. Same command.
- C6 — new stage-12 case: overlay data gains top-level `slogan` → `fail`, route `unclassified` contains `slogan`. Same command.
- C7 — new `hooks/tests/section-field-roles.test.ts`: every `fields` element has exactly one `field_roles` entry with a valid role; `loadSectionShapeContract` in `section-contract.js` returns the role map (D3 consumer API the extracted-entries leaf reads). Command: `akrogon run-check --name field-roles -- bun test ./.claude/hooks/tests/section-field-roles.test.ts`. Size: seconds.
- C8 — existing stage-12 `typed payloads verify from built HTML` (pass) + stage-11 build tests, same command as C1, now with `composition_maps_path` supplied.

## Implementation notes

2026-10-17 (check.fix): `pass-data-comments-emphasis` held a never-rendered root `cta` record. Under locked C6 every field is either classified or reported unclassified and both outcomes fail a pass fixture, so the container cannot exist there; removed it (the never-rendered negative case is now covered by the stage-12 nested-unclassified case added in repair). Executable check: `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` lists every fixture PASS.

2026-10-17 (check.repair): Update the library INDEX contract and the render-coverage finding/repair mapping for required composition input, shared roles and unclassified paths, as required by brief C6 and design's unclassified-finding consumer contract (review-A F1/F2).

2026-10-17 (implement): D1's classification order gains step 0 — file-root `meta.*` and root scalars `slug`/`route`/`pageType`/`id` are `structure` (page envelope, never copy). Without it `meta.title` (present in every fixture and real page) reads unclassified and fails every run. Refines D1 ordering only; the locked three-source projection and unclassified-fail rule are unchanged. D4's `ExpectedFixture.unclassified` is a count, matching `skipped_files`/`skipped_paragraphs` convention.

## Planned red tests (written this pass, committed before product code)

- `composition-spine.test.ts`: six new stage-12 cases (C1, C2 pass/fail, C4 pass/fail, C5 pass/fail, C6 fail-unclassified) — red today: `source`/`treatment` currently surface as MISSING paragraphs, pairs fail normalization, unclassified reporting does not exist. `Test-Change` trailer on the commit.
- `section-field-roles.test.ts` (new file): C7 assertions — red: `field_roles` absent.
- Existing `verify-fixtures.ts` fixtures stay green only after U3 supplies maps; before U2+D2 the spine cases alone carry the red.

Red evidence recorded (run-check logs):

- `check spine-roles: 1 implementation/check-spine-roles-1792270062032-40100.log` — C1 red (`Expected "pass", got "fail"`: `source`/`treatment` typed values surface as MISSING), C2 pass-side red (same: pair `Within 2 hours: parts stocked` MISSING under colon normalization), C6 red (`plumbingReport.unclassified` undefined). C4/C5 pass green pre-change — they are regression guards the new projection must keep passing, noted as such.
- `check field-roles: 1 implementation/check-field-roles-1792270059085-39131.log` — C7 red, all four assertions fail: `field_roles` absent on every entry and `FIELD_ROLES_BY_ROLE` unexported.
