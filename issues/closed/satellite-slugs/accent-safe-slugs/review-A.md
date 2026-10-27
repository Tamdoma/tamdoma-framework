# Review A: accent-safe-slugs

Base `9a1a71726`, reviewed head `1ff11a923`. Two commits: test commit `e07e71789` then product `1ff11a923`.

## Diff judgment

- `pool-paths.ts`: `slugify` exported; body = `normalize('NFKD')` + strip `\p{M}` + unchanged chain. Matches design Q1→1a verbatim and plan D1. `geoKey` inherits the fold through the shared function (D2).
- `generate-sitemap.ts`: local `slugify` deleted, all 9 call sites resolve to the shared import (D3). `titleize` correctly left local.
- Tests: new `pool-paths.test.ts` pins fold/ASCII/separator/geoKey literals; `validateAccentFoldSlugs` drives all four criterion-1 surfaces through real `generateSitemap` mutants plus a source guard; `validateSourcedTitles` moves only the accented provider's expectation to the new literal while ASCII providers stay on the pre-change oracle — criterion 3's strongest available evidence.

## Criteria trace

- C1: `aroe-health` literal + mutant-folded slugs on provider_review/service_city/geo_cluster/topic_cluster — green at `check accent-acceptance: 0` and `check slug-unit: 0` on this head.
- C2: `sao-paulo-sp` literal + `phoenix-az` unchanged + source-shape guard.
- C3: hand literals (`copper-air`, `hvac-co`, `phoenix-az`, `hvac-phoenix-az-persona-01`) plus the kept old-rule oracle green across every ASCII fixture name.
- C4: `s-ren-clinic`, `wei`, `odz` literals pinned against Bun's NFKD table (ø/ß/ł atomic — verified at planning and again here conceptually by the green run).

## Docs

`SKILL.md`/`process.md` name pools, collisions and routing; no prose states the slug transform itself, so nothing drifts. One line: no documented behavior changed.

## Checks

`akrogon verify` on `1ff11a923` green (`verify cheap: 0`, log `check-cheap-1793044620338-3549724.log`). No rerun taken — receipt is fresh on the reviewed head, no specific concern.

## Findings

Nit (recorded, non-blocking): the source-shape guard `!/function slugify/` cannot red once a dead copy is removed — a live local copy would shadow the import and fail the slug assertions first. It guards a state the product code cannot reach; kept as cheap belt, no consequence today.

No Fixes. No operator actions.

## Verdict: ready
