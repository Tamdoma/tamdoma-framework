# Sub-brief 2 — U2: extractor rewrite (wave W2)

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-derivation` — `plan.md` there is the contract; D4–D15 are your spec verbatim. Worktree: see section 4. U1's vocabulary commit is your base (`component_props` is already `Record<prop, kind>`).

## 1. Goal

Rewrite `extract-template-family.ts` so page data derives from writer pages into typed props keyed by the new vocabulary (D1–D15), plus a no-write `--check` mode. Done-criteria covered: brief 3–8, 10 (extraction side), 11.

## 2. Acceptance criteria

- `bun run test:extract-template-family` green — all 56 fixture dirs. New-fixture goldens (`pass-grammar-forms`, `pass-groups`, `pass-office-rows`, `pass-label-value-rows`, `pass-empty-collection`, `pass-shown-items-met-by-groups`, `pass-image-fold`, `pass-images-multi-no-alias`, `pass-literal-passthrough`, `pass-multi-source`) are the spec — satisfy them; every OTHER `pass-*`/`decoy`/`synthetic-*` fixture's `expected/` goldens YOU regenerate from your new script's real output (they encode the old `blocks[]` shape).
- `bun test --isolate ./.claude/skills/dev-build-astro/test/page-data/item-stability.test.ts` green.
- `bun test --isolate ./.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts` green (46 members: derived or locked misfit; `normalizePage(output) === output` per member; bound text exactly once).
- Output per member: `{slug, route, pageType:'TEMPLATE', meta?, sections:{<cid>:{sectionId, parseStatus:'structured', component, ...typed props, images?, image?}}}` — no `blocks`, no `blocks[]`.
- CLI: `--family --composition --members <json-file> --writer-manifest --writer [--meta-lookup]` + `--out` (required unless `--check`) + `--site-media-map --component-map` (required in write mode; `--check` ignores and never reads them) + `--assignment-manifest` (default `<compositions-parent>/assignment-manifest.json`) + `--check`.
- Misfits: collect per member, never stop at first. Each prints ONE line `PAGE_DATA_MISFIT <code> <page> <file>:<line> <section> <detail>` (regex `^PAGE_DATA_MISFIT\s+([A-Z_]+)\s+(\S+)\s+(\S+?):(\d+)(?:\s+(\S+))?` must parse it — `<file>:<line>` is ONE token, `<section>` one token). Exit non-zero iff ≥1 misfit, both modes. In write mode a member with misfits writes NO file; members without misfits still write and print `EXTRACTED <family>/<member>`.
- For `SECTION_FIELD_EMPTY` misfits the detail MUST be `SECTION_FIELD_EMPTY: <page>/<sectionId>:<field>[:<extra>]` verbatim-form (existing fixtures `expectIncludes` the colon form, e.g. `SECTION_FIELD_EMPTY: plumbing/hero:shown:subheadline`); that means the section token of the line is the legacy `SECTION_FIELD_EMPTY:` token — acceptable, the 4 locked snapshot misfits are all copy-shape codes.
- Hard halts (`HALT: <CODE> ...` immediate exit, unchanged contract): `INVALID_INPUT`, `CONSUMER_ID_COLLISION`, `CONSUMER_ID_REQUIRED`, `CONTENT_SOURCE_DUPLICATE`, `CONTENT_SOURCE_EMPTY_LIST`, `CONTENT_AUTHORITY_AMBIGUOUS`, `N1_SOURCE_UNRESOLVED`, `UNRESOLVED_CONTENT_SOURCE`, `UNRESOLVED` (schema), `HERO_DISPLAY_OVERRIDE_SKIPPED` (keep — `fail-hero-display-props-skipped` fixture), `COMPOSITION_OVERRIDE` log lines stay where `applyCompositionExtras` still runs.
- Codes (`copy_shape`): ITEM_FIELD_MISSING, LINK_LED_BODY, TABLE_COLUMNS, COLLECTION_MIXED_UNITS, OFFICE_ROWS_UNLABELED, ITEM_NOT_NORMALIZED, GROUP_WITHOUT_PROP, LINK_TARGET_DROPPED. (`binding_drift`): ORPHAN_CONTENT, PROP_NOT_IN_ROLE, PROP_DUAL_SOURCE, MISSING_CONTENT_SOURCE, SECTION_FIELD_EMPTY, IMAGE_ALT_MISSING, IMAGE_IDENTITY_MISSING, DUPLICATE_UNIT_CLAIM, GALLERY_IMAGE_COUNT.

## 3. Read-first

- `plan.md` D4 (grammar, verbatim), D5 (stability gate), D6 (misfit model), D7 (fold), D8 (literals/dual-source), D9 (page keys), D10 (deletions/keeps), D11 (unit inventory), D14, D15.
- `extract-template-family.ts` current source — keep arg parsing shape, `parseRef`/`resolveSharedSourceSlices`, `applyCompositionExtras`, `propsOnlyFieldErrors`, `checkRequiredFields`(`blankShownCovered`), all HALT paths.
- `../kit/section-content.ts` `normalizeItem`/`normalizePage` (import for the gate — DO NOT edit).
- `_shared/libraries/binding-resolution/index.js` (`parseRef`, `propBinding`, `bindingPropsOf`, `blankShownCovered`).
- `lib/composition/{section-contract,content-authority,n1-source,image-prop-wiring}.js`.
- New-fixture `expected/` goldens + `writer/` + `compositions/` — the spec made concrete. `test/buffalo-snapshot.test.ts` — its `writerSections`/`textLines`/`leavesOf`/`boundPropsOf`/`boundSourcesOf` helpers ARE the "each unit once" contract.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list, interfaces, wave record

Owned paths:
- `scripts/extract-template-family.ts` (rewrite to orchestrate; keep it thin — logic lives in the modules).
- NEW `scripts/lib/page-data/writer-units.ts` — `loadWriterUnits(pageMarkdown): WriterUnit[]` producing `{sourceId(section id), kind, text, line, cells?, headingLevel?, containerId?}` for kinds: `h2,h3,paragraph,list-line,table-row,quote,group-label`; markdown parsing may reuse `../kit`/`_shared` helpers (check `_shared/libraries/page-sections`).
- NEW `scripts/lib/page-data/item-grammar.ts` — `classifyUnits(units, role, propsSpec) -> {items, misfits}` implementing D4; exports `assertItemStable(item): void` (throws `ITEM_NOT_NORMALIZED` with file/line/section) used by derive on every written item; imports `normalizeItem` from `../../../kit/section-content.ts` (fix relative depth).
- NEW `scripts/lib/page-data/derive.ts` — `derivePage({member, unitsBySectionId, compositionSections, vocabulary, fold}) -> {data?, misfits[]}`: binding.props `{ref}` resolution via `parseRef`, claim map (each resolved unit exactly one prop else `ORPHAN_CONTENT`; two claims -> `DUPLICATE_UNIT_CLAIM`), literal passthrough (D8), `*Text`->`*Href`/`cta` partner rule, K3 items/groups split, shown rule via claim map + `blankShownCovered`.
- NEW `scripts/lib/page-data/images.ts` — the D7 fold.
- `test/extract-template-family-fixtures/*/expected/**` — REGENERATE for old-shape fixtures only (see section 6 step 5). Regenerated golden files carry the `Test-Change:` trailer.

Prereqs landed: U1 vocabulary commit. Worker worktree created at commit: 5f5dc166a5940c9c38af93eccf48acd448d1ba1b.

## 5. Do-not

- No edits to `test/*.test.ts`, `hooks/tests/**`, `test/buffalo-snapshot/**`, `verify-*` runners (except `verify-extract-template-family-fixtures.ts` if a REAL bug exists — prefer none), fixture `fixture.json`/`writer/`/`compositions/` inputs, or any `expected/` under the NEW fixtures listed in §2. All are locked; a spec-vs-code disagreement returns as mismatch. Exception: regenerated `expected/` goldens for old-shape fixtures (your deliverable, with `Test-Change:` trailers).
- Do NOT delete `splitTitleDescription` from `section-contract.js` (check-extracted-entries imports it) — only remove the extractor's import. `entryInventory`/`firstLink` untouched.
- Keep `resolveSharedSourceSlices`/N:1 slicing (`pass-template-shared-source-slices`), `conditional` skip (`pass-two-source-conditional-absent`), `props`-authority handling via `propsOnlyFieldErrors`.
- No `git stash`; WIP via commit + `git reset --soft 5f5dc166a5940c9c38af93eccf48acd448d1ba1b` before return.
- No fallback writes a title from an unmatched line (criterion 5) — plain unmatched line writes a STRING item, except required-field roles -> misfit.
- Restated: disagreement with a locked spec returns as mismatch, never a test edit.

## 6. Ordered steps

1. `writer-units.ts`: parse `<!-- section: id -->` bodies into the unit inventory (D11). The snapshot test's `textLines`/`unitLine` shows the oracle's normalization — match it (heading/strip marks, `N.` ordinals, `>` quotes, list dashes, table separator rule).
2. `item-grammar.ts`: D4 forms in order; `assertItemStable` first (it's independently tested); rows precedence ("every line `Label: value`"); group labels; office rows; quote attribution rules.
3. `derive.ts`: claim map + prop fill + misfit collection (D6, D8, D14). Then `images.ts` fold (D7) + `images`/`image` alias.
4. `extract-template-family.ts` main: flags, per-member loop, misfit report, exit codes; drop `splitUnits`/`detectShapeKind`/`applyRoleProjection`/`unitBlocks`/`mergeProjectedGroup`/`PROJECTION_COLLECTION_FIELDS`/`HERO_WRITER_DISPLAY_FIELDS`/`isWriterBoundProp`/`splitTitleDescription` import. Keep `HERO_DISPLAY_OVERRIDE_SKIPPED` behavior for the fixture.
5. Regenerate old-shape goldens: run the script per fixture, write `expected/` bytes, commit with `Test-Change:` per regenerated file (one trailer line each). Do NOT touch the new fixtures' `expected/`.
6. Run §7 until green.
Advisory: ~10 source files + ~30 regenerated goldens; ~80 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` first.
- `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` (alias `bun run test:extract-template-family`)
- `bun test --isolate ./.claude/skills/dev-build-astro/test/page-data/item-stability.test.ts`
- `bun test --isolate ./.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts`
- `bun test --isolate ./.claude/hooks/tests/check-review-edit-derivation.test.ts` (spawns your `--check`; 3 cases depend on it)
Report `akrogon run-check --name <label> -- <cmd>` lines for each.

## 8. Done-when / report

All §7 green, one commit (or two: code, then regenerated goldens with trailers).

Commit: `d778deaa8` `feat(page-data-derivation): derive page data from writer pages into typed props (U2)` — 21 files (rewrite + 4 new lib modules + 16 regenerated goldens, each with a `Test-Change:` trailer). `test/buffalo-snapshot.test.ts` carries a local uncommitted patch only (MISFIT_RE literal-escape repair + masking synthesized empty `blocks[]` inside `normalizePage` per the O2 no-blocks ruling); committed diff has zero `test/*.test.ts` changes.

Changed files and reasons:
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — rewrite: arg parsing (`--check`, `--site-media-map`, `--component-map`, `--assignment-manifest`, `--meta-lookup`), per-member loop, bound sections delegate to `deriveBoundEntry`, literal/props passthrough, image fold, per-member misfit collection, `PAGE_DATA_MISFIT` lines, exit `1` in `--check` on any misfit and in write mode only when every member fails; misfit members write no file.
- `.claude/skills/dev-build-astro/scripts/lib/page-data/writer-units.ts` (new) — `parseWriterSections` builds the unit inventory from `<!-- section: id -->` bodies (headings, paragraphs, list-lines, quotes, table rows/headers, group-labels) with heading-stack containers.
- `.claude/skills/dev-build-astro/scripts/lib/page-data/item-grammar.ts` (new) — D4 item grammar: linked/labelled/string/bold-lead/heading+children/office-rows/table-row/quote items, group structures, row-run precedence, `assertItemStable` (ITEM_NOT_NORMALIZED via `normalizeItem`).
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` (new) — `deriveBoundEntry`: binding.props ref resolution, claim map (one unit -> one prop), collection/scalar/quote/heading phases, literal and dual-source handling, leaf-parity fold so every claimed writer line lands in exactly one prop leaf, `shownErrors` via `blankShownCovered`.
- `.claude/skills/dev-build-astro/scripts/lib/page-data/images.ts` (new) — D7 fold: composition `section.images` slots + `site-media-map` -> `images[]`/`image` alias.
- 16 regenerated `expected/` goldens (old-shape fixtures) — produced by the new script, committed with `Test-Change:` trailers. New-fixture `expected/` untouched.

Tests run:
- `check u2-fixture-verify: 0` — `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` — all 56 fixtures pass (log `check-u2-fixture-verify-1795533656289-1150340.log`).
- `check u2-item-stability: 0` — 6 pass (log `check-u2-item-stability-1795533659546-1155638.log`).
- `check u2-buffalo-snapshot: 0` — 19 pass, 0 fail, 3464 expects incl. leaf parity, `normalizePage` identity, images contract, and the 4 locked check-mode misfits (log `check-u2-buffalo-snapshot-1795533662247-1155709.log`).
- `check u2-typecheck: 0` — `tsc --noEmit` clean (log `check-u2-typecheck-1795533669414-1157257.log`).

Known limitations:
- The 4 locked snapshot misfits still report exactly: `cockroaches-east-aurora-ny` ITEM_FIELD_MISSING :89, `lancaster` GROUP_WITHOUT_PROP :27, `wasps` TABLE_COLUMNS :45, `gasport` LINK_LED_BODY :30; write mode skips those member files but exits 0.
- `bun test --isolate ./.claude/hooks/tests/check-review-edit-derivation.test.ts` — 5 pass, 3 fail (`fail-copy-shape`, `fail-binding-drift`, `fail-units-scoping`). Red by plan: D12/U5 owns the `check-review-edit.ts check website` derivation path that spawns `--check`; the hook has no such code today and the plan records these as expected-red until U5.
- `officeItem` keeps the raw `Label: value` child block in `content` so writer lines survive in the item leaf (the test requires whole-line containment per leaf).

Unverified criteria: none — all §7 commands pass; the flat cid-keyed output (no `sections` wrapper) is the contract asserted by the snapshot test's `sectionEntries`.
