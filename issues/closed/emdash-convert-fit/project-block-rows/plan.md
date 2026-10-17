# Plan: project-block-rows

Slot A synthesis. `debate: no`, so this plan integrates brief and design directly; convert-fit-check is merged on this branch and its collector (`lib/convert-fit.ts`, `collectConvertFitFindings`) is the leaf's other half.

## Decisions

- D1. One loader `loadMergedBlockMap(compositionMaps: string): BlockMapRow[]` in `scripts/lib/block-mapping.ts`. It reads the kit `block-map.json`, then reads `<compositionMaps>/block-map.project.json` only when present, validates every project row, and returns kit rows plus project rows. On any violation it throws `CodedError` with code `BLOCK_MAP_INVALID` and a detail naming `<compositionMaps>/block-map.project.json` and the colliding source (`kit block-map.json` row role or block type, the other project row, or the malformed field). Rejected when any of: role equal to a kit role, `toSchemaSlug(blockType)` equal to a kit block slug or another project block slug, duplicate project role, row failing the `BlockMapRow` shape, `blockType === null`. Project rows are additions only; kit rows and `mapSectionsToSchema` last-row-wins build stay unchanged because merged roles are unique by construction.
- D2. Callers swap the inline kit read for the loader, keeping their existing `--composition-maps` value: `build-seed.ts:236` uses `loadMergedBlockMap(args.compositionMaps)`; `add-offer.ts:250` local `loadBlockMap` becomes `loadMergedBlockMap` so `loadOfferRegistryEntries` (`:255`) and `loadOfferSource` (`:261`) both see merged rows. No new inputs; `CodedError` propagates as today.
- D3. The fit collector runs the same load inside `attempt`: in `convert-fit.ts`, `compositionFindings` takes `input.compositionMapsDir` and `input.offerSlug`; a failed merged load becomes one finding per real cause, each with `code` `BLOCK_MAP_INVALID`, `path` the project rows file, `detail` the thrown detail, `fix` "fix block-map.project.json: <cause>". Other checks continue; the collector never throws (file doc comment: unreadable input becomes a finding).
- D4. Same-role finding `ROLE_COMPONENT_FORK` in `compositionFindings`: each visited section is grouped by the registry key build-seed writes — `"hero"` for hero sections, `toSchemaSlug(row.blockType)` for page/template sections, `toSchemaSlug(offerSlug) + "_" + toSchemaSlug(row.blockType)` for sections of the custom composition whose `page` equals `"/" + offerSlug` (offerSlug null → every custom file groups unprefixed). A group holding ≥2 distinct `component` values emits one finding: `path` the first composition file, `detail` naming the role(s) and every component, `fix` the convert route. Per-registry-key grouping keeps a page component plus an offer-collection component under the same role unrefused (two keys, both render on base — matches the brief's "not a finding" clause). Offer awareness inside `compositionFindings` is the correct grouping key, not a call-site or input change.
- D5. Open question in design (`offer-content.ts:250-251` silent skip on an absent `content_source` key): resolved **no finding**. That skip is the seed boundary, not the fit check; flagging a wrong `content_source` would need the project's `sections` data keys in the collector, an input the leaf does not own. Recorded as a limitation in the convert doc: the seed keeps only sections whose `content_source` key exists in the page data, so the "build it" steps must point at a real key.
- D6. Criterion 2 boundary: `loadOfferSource` (schema mode's source load) and `loadOfferRegistryEntries` (routes mode's registry build) called in-process on a copied composition-maps dir — the real entry points of both modes without the EmDash hub. The hub suite (`test:emdash-offer-join`) stays in merge checks unchanged.
- D7. Verification keeps the leaf's own tests only; no extra merge_checks beyond configured `verify`/`merge_covers: cheap`.

## Read first

- `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` — `BlockMapRow`, `toSchemaSlug` use, `mapSectionsToSchema` last-row-wins at `:135`
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — kit read `:236`, `recordSections` registry-key build `:513-528`, offer prefix `:525`
- `.claude/skills/dev-build-emdash/scripts/add-offer.ts` — `loadBlockMap` `:250`, `loadOfferRegistryEntries` `:253`, `loadOfferSource` `:259`, `runAddOfferSchema` `:606`, `runAddOfferRoutes` `:728`
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `collectConvertFitFindings`, `compositionFindings` `:285`, `readBlockMapRows` `:275`, `attempt`/finding shape
- `.claude/skills/dev-build-emdash/scripts/lib/offer-registry.ts` — offer-prefixed registry keys
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` — `content_source ?? content_mapping ?? role` `:248`, hero `:232`
- `.claude/skills/dev-build-emdash/subroutines/convert.md` — finding table, run order
- `.claude/skills/dev-build-emdash/subroutines/add-offer/add-offer-schema.md`, `add-offer-routes.md`
- Tests: `test/build-seed.test.ts` (`seedArgs`, `setupProject`, `applyNegative`), `test/convert-fit.test.ts` (`collect`, `runWriteProfile`), `test/write-profile.test.ts` (`baseArgs`, negative fixtures), `test/unit/block-mapping.test.ts`
- `learnings/LESSONS.md` — fixture-temp and env-pin lessons; scratch under `os.tmpdir()` as existing tests do

## Interfaces

```ts
// scripts/lib/block-mapping.ts (new export)
export function loadMergedBlockMap(compositionMaps: string): BlockMapRow[];
// throws CodedError("BLOCK_MAP_INVALID", "<file>: <cause naming both sources>")

// convert-fit.ts compositionFindings (signature change)
function compositionFindings(projectDir: string, mapsDir: string, offerSlug: string | null): { findings: FitFinding[]; homeComponents: Set<string> }
```

New finding codes: `BLOCK_MAP_INVALID` (project rows file refused), `ROLE_COMPONENT_FORK` (two components under one registry key). No changes to `FitFinding`, `collectConvertFitFindings` inputs, `BlockMapRow`, or any kit file.

## Waves

Shared test resource note: all three units mutate the shared test fixture tree `test/fixture/` in scratch copies only — no shared live state. Wave split is by owned paths.

**Wave 1**

- U1 — Project-row loading and seed path.
  Owns: `scripts/lib/block-mapping.ts` (new export), `scripts/build-seed.ts`, `scripts/add-offer.ts`, `test/build-seed.test.ts`, `test/unit/block-mapping.test.ts`, `test/add-offer.test.ts`, plus new test input files under `test/` (a copied fixture helper writes `block-map.project.json`; no edit to committed fixture dirs).
  Lands first: no prerequisite; the loader must exist before U2's collector swap.
- U2 — Fit collector: merged-map findings + `ROLE_COMPONENT_FORK`.
  Owns: `scripts/lib/convert-fit.ts`, `test/convert-fit.test.ts`, `test/write-profile.test.ts`, new negative fixture `test/negative/write-profile/ROLE_COMPONENT_FORK/`.
  Lands first: U1 (imports `loadMergedBlockMap`). Disjoint paths with U1 → shares wave 1? No: U2's collector needs U1's export to compile under `bun test`. → **Wave 2**.

Revised, final grouping:

- **Wave 1**
  - U1 — `loadMergedBlockMap` in `block-mapping.ts`; swap `build-seed.ts:236` and `add-offer.ts:250`; prove criteria 1, 2, 3, 5, 6. Owns: `scripts/lib/block-mapping.ts`, `scripts/build-seed.ts`, `scripts/add-offer.ts`, `test/unit/block-mapping.test.ts`, `test/build-seed.test.ts`, `test/add-offer.test.ts`.
- **Wave 2**
  - U2 — `convert-fit.ts` merged-load findings (D3) and `ROLE_COMPONENT_FORK` grouping (D4); prove criterion 4. Owns: `scripts/lib/convert-fit.ts`, `test/convert-fit.test.ts`, `test/write-profile.test.ts`, `test/negative/write-profile/ROLE_COMPONENT_FORK/`. Prerequisite: U1.
  - U3 — Route docs. Owns: `subroutines/convert.md` (project rows file paragraph, `BLOCK_MAP_INVALID` and `ROLE_COMPONENT_FORK` table rows, stop-and-ask with the two operator choices, hero's single choice, the "build it" steps citing `dev-build-astro/subroutines/phases/component-build.md`, the D5 limitation, the grouped-offer duplicate-key note), `subroutines/add-offer/add-offer-schema.md` and `add-offer-routes.md` (project rows are read). Prerequisite: U1, U2 (final code names). Disjoint with U2 → shares wave 2? U3 needs U2's names, so both U2 and U3 land after wave 1; U3 also depends on U2 → **Wave 3**.

Final: wave 1 = U1; wave 2 = U2; wave 3 = U3. Every wave holds exactly one unit → **serial-solo** run: A implements the plan itself, no workers.

## Doc checklist

- `subroutines/convert.md` — project rows file, refusals, stop-and-ask rule, operator choices, hero single choice, "build it" steps, grouped-offer note, D5 limitation.
- `subroutines/add-offer/add-offer-schema.md` — `block-map.project.json` is read.
- `subroutines/add-offer/add-offer-routes.md` — `block-map.project.json` is read.
- No agent file or other doc is affected.

## Acceptance criteria → proofs

| # | Criterion (brief) | Proof (command) | Observes | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Project row for a new role converts; schema/seed/registry hold the new block type mapped to the section's component | `akrogon run-check --name c1-project-row-seed -- bun test .claude/skills/dev-build-emdash/test/build-seed.test.ts` | `seed/seed.json` `blockTypes` contains `promo_banner`; `src/emdash/block-registry.ts` maps `promo_banner: CompPromoBanner`; fill seed holds the block | minutes | block-mapping/build-seed change |
| 2 | add-offer schema and routes modes find the project row | `akrogon run-check --name c2-add-offer-rows -- bun test .claude/skills/dev-build-emdash/test/add-offer.test.ts -t "project block map"` | `loadOfferSource` schemaPlan `allowedTypes` contains `autumn_promo_promo_banner`; `loadOfferRegistryEntries` returns that key → component | seconds | loader/add-offer change |
| 3 | Five refusal cases, before any write, naming both sources | `akrogon run-check --name c3-loader-refusals -- bun test .claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` | `loadMergedBlockMap` throws `BLOCK_MAP_INVALID` per case, detail names `block-map.project.json` and colliding source | seconds | loader change |
| 4 | Two components under one registry key → fit finding; heroes included; page-vs-offer split is not | `akrogon run-check --name c4-role-fork -- bun test .claude/skills/dev-build-emdash/test/convert-fit.test.ts .claude/skills/dev-build-emdash/test/write-profile.test.ts` | `ROLE_COMPONENT_FORK` finding names role + both components; write-profile exits 1 with `CONVERT_UNFIT` naming the finding; offer-slug split case yields no finding | minutes | convert-fit change |
| 5 | No project rows file converts exactly as today | covered: every existing `build-seed`/`write-profile` happy-path test runs with no project file (fixture has none); the new c1 test also asserts kit rows unaffected | seconds–minutes | loader change |
| 6 | `content_source` set to original key keeps original content | same c1 test: fill seed `promo_banner` block fields equal the fixture's `story`-keyed values while the section's role is `promo-banner` | minutes | offer-content/seed change |
| 7 | Route docs describe file, refusals, operator choice, "build it" steps | `akrogon run-check --name c7-docs -- bun run framework:verify:cheap` (sections:scan/skills:scan cover subroutine docs) plus review diff of the two docs | doc contents exist and commands parse | seconds | doc change |

Observed intended reds (all via `akrogon run-check`, log lines cited):
- c1 `check c1-project-row-seed: 1` — the new build-seed test fails: write-profile exits 1 with `CONVERT_UNFIT` → `ROLE_UNMAPPED inputs/composition-maps/custom/about.json ... role "promo-banner" has no block-map row` (verified by direct write-profile run on the mutated fixture).
- c2 `check c2-add-offer-rows: 1` — `ROLE_UNMAPPED: role "promo-banner" has no block map row` thrown from `mapSectionsToSchema` via `loadOfferSource` (`add-offer.ts:271`), because `:250` reads the kit map only.
- c3 `check c3-loader-refusals: 1` — `SyntaxError: Export named 'loadMergedBlockMap' not found` (loader absent on base).
- c4 `check c4-role-fork: 1` — both fork cases fail `expect(fork).toBeDefined()` (collector emits no such finding today); the offer-split exclusion case passes on base, pinning the no-finding boundary. `check c4-write-profile-fork: 1` — write-profile exits 0 where it must refuse (silent first-wins at `build-seed.ts:526`).

Fixture change inside the test commit: `test/fixture` and `test/fixture-simple-banner` locations templates switch `comp-hero-location` → `comp-hero`. Two hero components under the `hero` registry key is the leaf's own finding, so the shipped fixture must hold one hero design or every existing happy-path run turns red for the wrong reason. The component file stays (fixture-structure test asserts it).

Known limitation (D5): a `content_source` key absent from page data still silently skips the section's block at seed time; convert.md documents that the key must exist.

## Implementation notes (2026-10-16)

- N1. The committed fixture itself was a `ROLE_COMPONENT_FORK` site (two cta components under one key, two hero components). Corrected the fixture to match the conversion it already produced: `cta` declares `comp-contact-form` everywhere (it won first-wins and renders identical markup to `comp-section-cta`), locations templates declare `comp-hero`, and `index.astro` drops the `comp-section-cta` import the fit check then flags. `comp-section-cta`/`comp-hero-location` keep about/location pages and stay in the static source.
- N2. `offer-hub.ts` `convertFirstOffer` missed `--composition-maps`, which `write-profile` requires since 65c9ec983 — a base defect that made every hub test red; repaired in the leaf.
- N3. `BlockMapError` is a local class in `block-mapping.ts` rather than importing `CodedError` from `offer-content.ts`, which would create a module cycle; the collector falls back to `BLOCK_MAP_INVALID` when a thrown load error has no code.
- N4. `toSchemaSlug` does not lowercase; a mixed-case or spaced `blockType` is a `BLOCK_MAP_INVALID` invalid-slug refusal, not a collision (kit row `body-prose` ↔ project `body-prose` covers slug collision).
