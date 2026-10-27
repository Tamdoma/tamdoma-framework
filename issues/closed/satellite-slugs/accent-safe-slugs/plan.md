# Plan: accent-safe-slugs

Plan synthesis, slot A, 2026-10-26. Single source rule lands in `pool-paths.ts`; `generate-sitemap.ts` deletes its copy. Serial-solo: two owned files, one test surface, no parallel-safe split.

## Decisions

- **D1. One exported `slugify` in pool-paths.** The private `slugify` in `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` becomes exported and gains two steps in front of today's rule: `value.normalize('NFKD').replace(/\p{M}/gu, '')`, then unchanged `.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50)`. Design Q1 → 1a verbatim. Runtime check on the worktree's Bun Unicode data confirms NFKD leaves `ø`, `ß`, `ł` atomic (no decomposition), so strip-`\p{M}` changes nothing for them and criterion 4 holds verbatim.
- **D2. `geoKey` city uses the same function.** `geoKey` already calls the module-local `slugify`; after D1 it automatically returns the folded city slug. No signature or shape change: `${slugify(city)}-${region.toLowerCase()}`.
- **D3. generate-sitemap.ts deletes its local `slugify`, imports the shared one.** All nine call sites (provider names L476/L627, service cities L625, topics L580/L631, geo scopes L633, qa groups L580, niche + persona in `site_id` L753) resolve to the imported function. `titleize` stays local (it operates on slugs, not names). No call-site signature changes.
- **D4. Tests: one new unit file plus one new acceptance function; keep `slugifyProvider` as the old-rule oracle.** New `pool-paths.test.ts` in the satellite-network test dir (covered by `test:satellite-network`, rest-d) pins `slugify` and `geoKey` literals. New `validateAccentFoldSlugs()` in `acceptance.test.ts` (covered by `test:satellite-anatomy`, rest-a) drives `generateSitemap` with accented mutants. `slugifyProvider` deliberately keeps the old ASCII-only rule: the criteria demand ASCII output equals the pre-change output, and an independent oracle proves that instead of asserting the new function against itself.
- **D5. `validateSourcedTitles` mixed-provider slug assertion moves to a literal.** Its fixture mutant `'Ar\u014de Health & Wellness Co.'` currently asserts `page.slug === slugifyProvider(provider_name)`; the new rule folds it to `aroe-health-wellness-co` while the oracle still returns `ar-e-health-wellness-co`. Only that provider's slug expectation becomes the new-rule literal; `display_title` byte-fidelity assertions are untouched. The edit lands in the test commit, red at planning.
- **D6. No consumer, check, or rename work.** Design Q2 → 2a narrowed: `dilutor-fit.ts --check`, `predeploy-dilutor-swap.ts`, `network-plan.ts` fit/identity handling, `schema-mapper.ts`, `audit-core.ts` unchanged. `PROVIDER_SLUG_COLLISION` and `validateSitemap` duplicate-`url_path` refusals already catch two names folding to one slug; no new check. Excluded slug copies in `update-units.ts`, `prepare-briefs.ts`, `domain-purchase-core.ts` stay (design exclusion: unit ids from ids, domain candidates from a different rule).

### Condition check (per-criterion, pre-test)

- Criterion 1 (folded slugs on four surfaces). D1 can reachably break it only if the fold order or mark-class is wrong (e.g. `\p{Mn}`-only strip misses `\p{Mc}` marks like some Indic vowel signs). Case: `slugify` on a `\p{Mc}`-bearing name plus generateSitemap mutants for each named surface, run inside the same process as the function. Decided mark class is `\p{M}` (all marks), which also folds `Mc`/`Me`.
- Criterion 2 (geoKey + one function). D2/D3 can break it if `geoKey` keeps an old copy or the generator keeps a local `slugify`. Case: `geoKey({city:'São Paulo'})` literal plus a source-shape assertion that `generate-sitemap.ts` defines no `slugify` and imports it from pool-paths. The source check is a build-time guard; the behavioral case is the literal.
- Criterion 3 (ASCII invariant). D1 can reachably break it if NFKD or mark-strip touches ASCII (it cannot: ASCII has no decomposition, `\p{M}` never matches `[a-z0-9]`). Proved two ways: literal `slugify`/`geoKey`/`site_id` values written by hand, and the kept `slugifyProvider` oracle asserting today's slugs in `validateSourcedTitles`/`validateProviderPipeline` stay green unchanged.
- Criterion 4 (non-decomposables stay separators). D1 breaks it if NFKD decomposes ø/ß/ł under this runtime. Verified at planning: NFKD returns them atomic, so they fall through to `[^a-z0-9]+` and become separators; literals `s-ren-clinic`, `wei`, `odz` pin it. Red at planning because the fold steps do not exist yet.

## Read-first

- `docs/reference-index.md` (grounding index)
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` — private `slugify`, `geoKey`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — local `slugify` L209-211, call sites L476/580/625-633/663/753
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` — `slugifyProvider` oracle L438, `validateSourcedTitles` L385, mutant-writing pattern
- `.claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/local-qa/` — qa-topics/qa-questions/qa-geo-scopes/neighborhoods fixtures
- `learnings/LESSONS.md` — no applicable history; the two test-runner traps noted (`bun test` needs `./` prefix; shared-process file ordering) don't apply to these suites.

## Interfaces

- `export function slugify(value: string): string` in `pool-paths.ts` — new exported signature, body = NFKD + strip `\p{M}` + existing chain.
- `import { geoKey, slugify } from '../../../workspaces/seo/satellite-network/lib/pool-paths'` in `generate-sitemap.ts` — extends existing geoKey import.

## Waves

Serial-solo (every unit touches `pool-paths.ts` or the same acceptance file; implement-issue serial rule applies):

- **W1 — criterion tests (this pass, committed before product code):**
  - `U1` `.claude/workspaces/seo/satellite-network/test/pool-paths.test.ts` (new): `slugify` literals + `geoKey` literals. Owns the new file only.
  - `U2` `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`: `validateAccentFoldSlugs()` + the D5 literal edit inside `validateSourcedTitles`. Depends on U1 only for commit order (both land in one commit anyway); same commit, red for missing export/behavior.
- **W2 — implementation (implement phase):**
  - `U3` `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` + `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`. Owns both; must land after U1/U2 to flip red to green.

## Doc checklist

No agent or human doc changes: `slugify` is an unexported implementation detail today, named in no SKILL.md, contract, or guide (`grep` over `.claude/skills/*/SKILL.md` and docs finds no slug-rule prose that would drift).

## Criterion proof map

| Criterion | Observation (boundary, before → after, failure caught) | Proof command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. "Arōe Health" → `aroe-health`; é/ñ/ü fold on service_city/topic/geo scope | `generateSitemap` on mutant fixtures: provider_review page for 'Arōe Health' slug `ar-e-health` → `aroe-health`; service_city 'Québec North' → `quebec-north`; geo_cluster 'München metro' → `munchen-metro`; topic_cluster 'Señor Roof Care' → `senor-roof-care`; plus `slugify` literals é/ñ/ü. Catches lost fold or per-surface drift. | `akrogon run-check --name accent-acceptance -- bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` and `akrogon run-check --name slug-unit -- bun test ./.claude/workspaces/seo/satellite-network/test/pool-paths.test.ts` | seconds | any edit to pool-paths.ts or generate-sitemap.ts |
| 2. `geoKey` folds city; one exported function serves both | `geoKey({city:'São Paulo',region:'SP',country:'BR'})` returns `sao-paulo-sp` (was `s-o-paulo-sp`); `geoKey` Phoenix stays `phoenix-az`; acceptance asserts the generator source carries no `function slugify` and imports `slugify` from pool-paths (guards the two-copies regression). | same two commands | seconds | same |
| 3. ASCII output identical | Hand-written literals `copper-air`, `phoenix-az`, `hvac-phoenix-az-persona-01` in the unit file; `validateSourcedTitles`/`validateProviderPipeline` keep passing against the unchanged old-rule oracle — a behavior change on ASCII would red the oracle comparison. | same two commands | seconds | same |
| 4. ø/ß/ł stay separators | `slugify('Søren Clinic') === 's-ren-clinic'`, `slugify('Weiß') === 'wei'`, `slugify('Łódź') === 'odz'` literals. | `akrogon run-check --name slug-unit -- bun test ./.claude/workspaces/seo/satellite-network/test/pool-paths.test.ts` | seconds | same |

## Red status

Test commit is red on both files before product code (no `slugify` export / old rule in generator):

- `check slug-unit: 1` — `implementation/check-slug-unit-1793044532783-3532349.log`: `SyntaxError: Export named 'slugify' not found in module pool-paths.ts`.
- `check accent-acceptance: 1` — `implementation/check-accent-acceptance-1793044533044-3532435.log`: `provider_review slug ar-e-health-wellness-co is not aroe-health-wellness-co` (the D5 literal inside `validateSourcedTitles` fires first; `validateAccentFoldSlugs` reds identically on `ar-e-health is not aroe-health`, observed at `check-accent-acceptance-f3`).

Per-condition violation reds, shown against a temporary full implementation (discarded before the test commit):

- C3 (ASCII invariant broken by an `o→0` map): `check slug-unit-c3: 1` — all five literals fail; `implementation/check-slug-unit-c3-1793044476915-3510211.log`.
- C4 (ø folded to o): `check slug-unit-c4: 1` — `slugify keeps non-decomposing letters as separators` fails; `implementation/check-slug-unit-c4-1793044480286-3511370.log`.
- C1/C2 (fold absent, generator on its own copy): `check accent-acceptance-f3: 1` and `check accent-acceptance-c2: 1` — `accented provider slug ar-e-health is not aroe-health`; `implementation/check-accent-acceptance-f3-*.log`, `check-accent-acceptance-c2-*.log`. The source-shape assertion reds on the dead `function slugify` path by the same check.
- Sanity, not evidence: with the temporary full implementation, both files pass (`check slug-unit-temp: 0`, `check accent-acceptance-green3: 0`), proving the written literals match Bun's NFKD table.

## Operator blockers

None. `akrogon status accent-safe-slugs` `Missing:` lines: none required (no env names in state.yaml, design names no credentials).
