# Report: project-block-rows

Serial-solo implement (one unit per wave). Base `251f9e4e9`, head `7a248534d`. `akrogon verify` green on `7a248534d`.

## What changed

- `scripts/lib/block-mapping.ts` — new `loadMergedBlockMap(compositionMaps)`: kit `block-map.json` plus `<composition-maps>/block-map.project.json` when present. Five refusals as `BlockMapError` (`BLOCK_MAP_INVALID`) naming the project file and the colliding source: kit role reuse, slug collision after `toSchemaSlug` (kit or project), duplicate project role, malformed row, null `blockType`; a slug that cannot parse is an invalid-slug refusal (N4).
- `scripts/build-seed.ts` — kit read at `:236` replaced by `loadMergedBlockMap(args.compositionMaps)`.
- `scripts/add-offer.ts` — `loadBlockMap` now calls the merged loader with the run's `--composition-maps`; schema (`loadOfferSource`) and routes (`loadOfferRegistryEntries`) modes both see project rows.
- `scripts/lib/convert-fit.ts` — `compositionFindings` takes the maps dir and `offerSlug`. The merged load runs inside `attempt`: a refused project file is a `BLOCK_MAP_INVALID` finding and the kit rows still drive the remaining checks. Sections group by the registry key build-seed writes (block slug, offer-prefixed slug inside the offer composition, or `hero`); ≥2 distinct components in one group is a `ROLE_COMPONENT_FORK` finding naming the key, role and every component.
- `subroutines/convert.md` — project rows file paragraph, `BLOCK_MAP_INVALID`/`ROLE_COMPONENT_FORK` rows, the stop-and-ask rule with both operator choices, hero's single choice, the "build it" steps citing `component-build.md`, the grouped-offer registry-key note, and the content_source limitation (D5).
- `subroutines/add-offer/add-offer-schema.md`, `add-offer-routes.md` — one paragraph each: `block-map.project.json` is read; invalid files halt `BLOCK_MAP_INVALID`.

## Fixture corrections the new finding forced (plan notes N1/N2)

- `test/fixture` + `fixture-simple-banner` locations templates: `comp-hero-location` → `comp-hero` (test commit `2b99aa172`).
- `test/fixture` homepage + about: `cta` declares `comp-contact-form` (today's first-wins winner; identical markup to `comp-section-cta`).
- `test/fixture` `index.astro`: renders `CompContactForm` for the cta key and drops the `comp-section-cta` import (REPLACED_FILE_EXTRA would otherwise fire on every run).
- `test/helpers/offer-hub.ts`: `convertFirstOffer` gains `--composition-maps` — base defect, hub suite was red on base.

## Criterion proofs (all green on committed head)

- C1 project row converts: `check c1-project-row-seed: 0` — schema `promo_banner` block type, registry `promo_banner: CompPromoBanner`, fill seed holds the block.
- C2 add-offer schema/routes read project rows: `check c2-add-offer-rows: 0` — `autumn_promo_promo_banner` in schema writes and registry entries.
- C3 five refusals: `check u1-loader-unit: 0` (16 pass) — kit role reuse, kit/project slug collisions, duplicate roles, malformed row, null blockType.
- C4 `ROLE_COMPONENT_FORK`: `check c4-role-fork: 0` (generic + hero findings, offer-split not a fork), `check c4-write-profile-fork: 0` (exit 1, no writes).
- C5 unchanged without the file: `check build-seed-suite: 0` (16 pass), `check write-profile-suite: 0` (34 pass), `check launch-preflight: 0` — all on fixture copies that carry no project file.
- C6 `content_source` binding: inside `check c1-project-row-seed: 0` — switched `promo-banner` section pulls `content_source: "story"`, seeded block `heading` is "About story".
- C7 docs: reviewed diff; `framework:verify:cheap` covers the doc scans (`verify cheap: 0` in the verify receipt).

## Suite runs

- `check build-seed-suite: 0` — 16 pass, 55s
- `check write-profile-suite: 0` — 34 pass, 40s
- `check add-offer-suite: 0` — 27 pass, 208s (wall 208s)
- `check c4-role-fork: 0`, `check fixture-structure: 0`, `check launch-preflight: 0`, `check u1-loader-unit: 0`
- `verify leaf 7a248534d: green` (cheap receipt `check-cheap-1792144045656-3575427.log`)

## Test corrections made during implement

- `unit/block-mapping.test.ts`: `toSchemaSlug` rejects mixed case/spaces, so "Body_Prose"/"Promo Banner" hit the invalid-slug refusal, not a collision; corrected to real colliding inputs (`body-prose`, `promo-a`/`promo_a`) plus an invalid-slug case. Trailer on `5597c887b`.
- `add-offer.test.ts`: the c2 test needed the add-offer fixture overlay (`src`, `public`) — its offer data and image — plus the `cp` import. Trailer on `5597c887b`.

## Known limitations

- D5 (planned): a `content_source` key absent from page data still silently skips the section's block at seed time; convert.md documents the key must exist.
- `comp-hero-location`/`comp-section-cta` remain as static components used by locations/about pages; unused files are fixture-legal.

## check.fix — 2026-10-16 (A)

B's check.repair on `2a43edc3a` fixed A-F1/B-F1 (Ajv schema in `readProjectRow`, reproduction test) and handed B-F2 to A: record the five deliberate breaks against the loader, restore, record green. No code change made by A in this pass.

Deliberate-break recordings (each on the uncommitted break, then reverted):
- kit-role reuse → `check break-kit-role: 1` (`project row reusing a kit role is refused` red, code null not `BLOCK_MAP_INVALID`)
- slug collision → `check break-slug-collision: 1` (both collision tests red)
- duplicate project role → `check break-dup-role: 1` (`duplicate project roles are refused` red)
- invalid row → `check break-invalid-row: 1` (`a row missing the BlockMapRow shape is refused` red); the break removed the schema throw and the `toSchemaSlug` wrap together because the wrap otherwise masks shape-invalid rows into a `BLOCK_MAP_INVALID` and the test stays green accidentally
- null blockType → `check break-null-blocktype: 1` (`a project row with a null blockType is refused` red, same break family)

Restored loader green: `check c3-loader-green: 0` (16 pass) on committed head `2a43edc3a`. `akrogon verify` green recorded by B's repair pass on the same head.
