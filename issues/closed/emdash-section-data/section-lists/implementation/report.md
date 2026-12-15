# Implementation report: section-lists

Base (AKROGON_BASE, origin/main at last refresh): `87f930a20bb713f26bddbd636bdc64eb46d366a9`
Committed head: `6522378e1b84908b133c719d24bf8f7d667e470f`
Refresh: fetched `origin` before coding and again before verify. `origin/main`, the merge base and `AKROGON_BASE` were `87f930a20b` both times, so the branch never moved and no rebase ran. Prior base = new base, prior head = new head at every refresh.

## Changed files

Planning commit `59bf80be09` (already on the branch): kept steps in `block-map.test.ts`, `adapters.test.ts`, `offer-content.test.ts`, `convert-fit.test.ts`.

- `4c6792ac7d` contract, generator, regenerated `block-map.json`, en/hr labels, boolean sub-field in `block-mapping.ts`: both roles gain an `items` repeater, `TEXT_ONLY_ROLES`/`ROLE_LEAF_DROPS` and the text-only branch are gone, a collection declaring `required` requires exactly those leaves, `isFeatured` is a boolean leaf and `id`/`slug` are strings.
- `a5f5f820c9` conversion: `pageRouteSlug` exported from navigation; `isSupportedDataSourcePair` in `offer-content.ts` (imported by `convert-fit.ts`, which reports only refused pairs); `buildPageEntry` gains trailing `pageRoute`/`offerSlug`, `buildOfferEntry` passes `"/"+offerSlug` and the slug, the three `build-seed.ts` calls pass `comp.page`, `route.route` and the `routeByDataFile` result; related-page-routes dataset read with row checks (`RELATED_PAGE_ROUTES_INVALID`), block id from binding or canonical `consumerId` with the `hero` stop (`SECTION_ID_INVALID`), framing from the section's literal props filtered by the row; lost-link multiset rule (`SECTION_LINK_LOST`) on hero, writer blocks and dataSource blocks; `convert.md` documents the supported pair and both stops with fixes.
- `9dc95b99fd` one wrong-expectation correction in the planned criterion 4 step (see below).
- `8232be7e28` generator scalar fields refuse a boolean leaf loudly, keeping top-level field types `text|string|image|repeater`; emitted map unchanged.
- `6522378e1b` `.claude/test-growth/section-lists.md` census reason naming `.claude/skills/dev-build-astro` and `.claude/skills/dev-build-emdash`.

## Wrong-expectation correction

The planned criterion 4 step expected stored block items to carry camelCase `isFeatured`. The real run on that head received `is_featured` (the stored schema slug), which the brief puts in the props only after the adapter folds it back, and which the planned adapter step and seed extract both assert. Corrected the stored expectation to `is_featured` in its own commit `9dc95b99fd` with a `Test-Change:` trailer. No other assertion changed.

The throwaway joined-record script `criteria-record.ts` in this leaf folder also expected props without the `Version` field. Normalized EmDash blocks carry `_version`, which `foldFields` folds to a `Version` prop on every block (pre-existing adapter behavior). Added `Version: 1` to the script's expected props with a comment; items and framing equality is unchanged.

## Proof by criterion

All kept-step runs below are on committed head `6522378e1b` unless a break row says otherwise.

| Criterion | Command | Result |
|---|---|---|
| 1 | `bun test --isolate block-map.test.ts adapters.test.ts offer-content.test.ts convert-fit.test.ts` (four files) and `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check` | `53 pass, 0 fail`; `block-map: ok`. Golden rows assert both repeaters and every other row equals base. |
| 2, 3, 4 (joined) | `akrogon run-check --name criteria-record -- bun <leaf>/criteria-record.ts` | `record ok` (writer, grid and canonical props equal after installed EmDash `normalizeBlocksData` and `blockToSectionProps`). Log: `implementation/check-criteria-record-1797333009824-2896760.log` |
| 2, 3, 4, 5, 6, 7 (kept) | same four-file `bun test` run | `53 pass, 0 fail`, including the writer, grid, dataset, malformed-dataset, unsupported-pair, lost-link and fit steps. |
| 4 (caller) | `akrogon run-check --name criteria-seed -- sh -c 'bun build-seed.ts --project <fixture copy> ... && bun <leaf>/criteria-seed-extract.ts <fixture copy>'` on a fresh `criteria-seed-setup.ts` copy | `build-seed: ok`, `seed-extract ok` (north-town and south-ville each carry only their own route dataset). Log: `implementation/check-criteria-seed-1797333012391-2897121.log` |
| 8 | label catalog test inside the four-file run, plus deliberate break below | passes on the finished tree. |

Deliberate breaks for the three never-red steps, each run once through `akrogon run-check` on head `9dc95b99fd` and reverted before committing (working tree clean after each):

- Break labels: removed `isFeatured` from `en.json`, ran `block-map.test.ts` -> `en.json missing isFeatured`, catalog test failed. Log: `implementation/check-break-labels-1797332898968-2889871.log`
- Break pair: `isSupportedDataSourcePair` returned `true`, ran `offer-content.test.ts` -> unsupported-pairs step failed (`RELATED_PAGE_ROUTES_INVALID` instead of `DATASOURCE_SECTION_REFUSED`). Log: `implementation/check-break-pair-1797332904168-2890100.log`
- Break hero: disabled the hero dataSource refusal, ran `offer-content.test.ts` -> identity hero step failed. Log: `implementation/check-break-hero-1797332908258-2890559.log`

`akrogon verify` first ran red on `9dc95b99fd` in 12s: `skills:typecheck` failed on the generator scalar branch and `check:test-census` had no reason file for the two areas (log `implementation/check-cheap-1797332927206-2891117.log`). Both causes were in this diff; fixed by `8232be7e28` and `6522378e1b`. Final verify:

```text
verify cheap: 0
verify leaf 6522378e1b84908b133c719d24bf8f7d667e470f: green
```

Wall time: final `akrogon verify` 11s. Targeted test runs about 1s each; recorded runs a few seconds each. No command was sized minutes or hours except verify, whose size was unknown and is recorded here.

## Known limitations

No live EmDash boot, admin screen or rendered page was run; the design excludes them. The joined record exercises the installed EmDash `normalizeBlocksData` directly and the seed run validates through `build-seed` on a fixture copy offline. Already converted sites are not migrated (excluded by design).
