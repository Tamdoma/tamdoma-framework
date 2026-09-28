# Plan: research-pools

Direct synthesis. Debate is off. Source is brief.md plus design.md plus live code at base 409eb0264. No brief versus design conflict. Design wins on any future conflict and the conflict is noted for review.

## Read-first

1. `.claude/skills/arch-discover-providers/SKILL.md` plus `subroutines/discovery/search-providers.md` plus `subroutines/finalize/build-providers-file.md`
2. `.claude/skills/arch-discover-providers/scripts/build-providers.ts` plus `schemas/provider-observations.schema.json` plus `schemas/providers.schema.json`
3. `.claude/skills/arch-discover-providers/test/build-providers.test.ts` plus `test/fixtures/`
4. `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (networkPoolPaths, geoKey, NameTopics, QuestionPool)
5. `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (PAGE_KINDS, SiteType)
6. `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (assignPersonaCell, personaId, BRAND_ARCHETYPES)
7. `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (requiredPoolCounts, PoolNeed)
8. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (poolPathsFor, seedRun, step table)
9. `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json`
10. `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/boundary-test.ts` (pool-free needs pattern with bogusPoolPaths)
11. `.claude/hooks/infrastructure/hash-canonical.ts` (stableJsonForHash, sha256)
12. `.claude/skills/AREA.md` plus `docs/reference-index.md`

## Interfaces

Import from fixture-network owners. Copy no formula.

- `networkPoolPaths(networkRoot, geography)` plus `geoKey(geography)` from `lib/pool-paths.ts`
- `assignPersonaCell(inputs)` plus `personaId(inputs, cell)` plus `BRAND_ARCHETYPES` from `arch-define-entity/scripts/generate-persona.ts`
- `requiredPoolCounts(input, persona)` plus `PoolNeed` from `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
- `PAGE_KINDS` plus `PageKind` plus `SiteType` from `lib/satellite-vocabulary.ts`
- `stableJsonForHash` from `hooks/infrastructure/hash-canonical.ts`
- Existing skill data stays behind `skillPoolPaths`. New route passes `networkPoolPaths` only.

## Decisions

D1. One observations file. Path is `00-network/pool-observations.json`. Schema is `arch-discover-providers/schemas/pool-observations.schema.json`. Top level is `network_id` plus arrays for `name_topics`, `slug_pools`, `qa_questions`, `qa_topics`, `neighborhoods`, `qa_geo_scopes`, `citations`. Every entry carries `source_url` plus `observed_at` in `YYYY-MM-DD` form. Slug entries carry `page_kind` plus `route_key`. Neighborhood and geo scope entries carry `geo_key`. Question entries carry `question` plus `slug` plus `group`. Citation entries carry `url` plus `title` plus optional `publisher`.

D2. Route keys come from cells, not from plan. For each site in the network config, build `HandoffInputs` with `niche` from client industry, `geography` as `target_city + region`, `site_type` from config, `seed` as `network_id + site_id`, accumulated `archetype_blacklist` in config order, and bogus `pool_paths`. Call `assignPersonaCell`. The returned `brand_archetype` values are the route keys to cover. No persona file is generated. No name pool is read.

D3. Frozen layout equals `networkPoolPaths` plus citations. Files are `00-network/pools/name-topics.json`, `00-network/pools/slug-pools/<page_kind>/<route_key>.json`, `00-network/pools/qa-questions.json`, `00-network/pools/qa-topics.json`, `00-network/pools/neighborhoods/<geo_key>.json`, `00-network/pools/qa-geo-scopes/<geo_key>.json`, plus `00-network/citations.json`. Every file is stable JSON through `stableJsonForHash`. Consumers keep reading plain string arrays (`topics`, `slugs`, `neighborhoods`, `scopes`, `questions`). Every frozen file also carries a `sources` string array with at least one https URL. Neighborhoods, geo scopes, and citations also carry a per-item source table so each value maps to its own `source_url` plus `observed_at` without changing the consumer array shape.

D4. `build-pools.ts` owns every check and writes nothing on halt. CLI is `--network-config`, `--observations`, `--output-dir` for the `00-network` directory, plus `--check` for preflight mode. It imports D-interfaces only. Per site it calls `requiredPoolCounts(input, assignPersonaCell(inputs))` with the D2 inputs. Expected files are the union of needs across sites. Checks in order are schema, page kind in `PAGE_KINDS`, route key is `default` or a `BRAND_ARCHETYPES` entry, size at or above max need for every site using that file, case-insensitive uniqueness within each file, question records have non-empty `slug` plus `group`, observations file is non-empty, every frozen file has non-empty `sources`, every citation plus neighborhood plus geo scope entry has its own https `source_url`. Halt codes are `POOLS_SCHEMA_INVALID` for shape plus vocab plus uniqueness plus source plus empty failures, `POOL_COUNT_INSUFFICIENT` for size failures naming page kind plus route key plus have plus need, and `FROZEN_POOLS_INVALID` for preflight failures naming file plus rule. All checks run before any write. Writes go to temp files then rename.

D5. One session with providers. New subroutines are `discovery/search-pools-citations` plus `finalize/build-pools-file` on the existing `arch-discover-providers` route. Order is search providers, search pools plus citations, build providers file, build pools file. The same fork does WebSearch for providers once plus pools plus citations once. No second research phase. No per-site WebSearch on the new route. No import of any Anthropic SDK or API adapter in the research path or the build script.

D6. Search queries are fixed templates. Name topics use `<industry> business name topics`. Slug pools use `<industry> <page_kind> topics`. Questions use `<industry> homeowner questions`. Topics use `<industry> guide topics`. Neighborhoods use `neighborhoods in <city>, <region>`. Geo scopes use `<city> metro areas`. Citations use `authoritative <industry> sources` plus `<industry> local guide <city>`. The agent drops unsourced values and never invents a rating, count, or URL.

D7. Rerun preflight is G3. `finalize/build-pools-file` runs `build-pools.ts --check` before any session. Empty means no file under `00-network/pools/` and no `00-network/citations.json`, then run the session. Full pass means every expected file exists and passes D4, then complete with no session and no write and every `00-network` byte unchanged. Partial means some file missing or one check fails, then halt `FROZEN_POOLS_INVALID` naming file plus rule with no session and no write. Frozen files are never regenerated because a new draw would move planned slugs.

D8. Citations have no count rule. `citations.json` entries are `url` plus `title` plus optional `publisher` plus `source_url` equal to `url` plus `observed_at`. Checks are schema plus https `source_url` plus case-insensitive URL uniqueness plus non-empty file `sources`. Link allocation over these citations belongs to plan-script.

D9. Fixture integration replaces hand-authored pools with one live recording plus a real build. The live `pool-observations.json` is checked in under `test/fixture-network/00-network/`. The hand-authored `test/fixture-network/00-network/pools/` tree is deleted. `seedRun` copies observations only. A new step `network-pool-build` (kind script, run real) runs after `network-provider-discovery`, reads the recorded observations plus control config, writes per-run `pools/` plus `citations.json`, and validates schemas. Existing `poolPathsFor` is unchanged. Persona plus sitemap already pass `networkPoolPaths`.

D10. Criterion 3 and 4 scope split. This leaf guarantees a stable hashable layout. Plan-script owns the `network-plan` input hash plus the plan loop that passes `networkPoolPaths`. This leaf proves a changed pool byte changes that file sha256. The full plan hash test lives in plan-script.

D11. Live run is one subscription session on the fixture plumbing config (Tucson AZ plus Albuquerque NM, 4 sites). It runs with `ANTHROPIC_API_KEY` unset. The implementation report records session id plus transcript path plus observations sha256. Transcript is saved under the leaf `implementation/` folder.

D12. Legacy stays readable. Hvac plus phoenix-az skill data stay at current paths. `skillPoolPaths` still resolves them. The new route reads no skill niche or geography pool. `name_pool_dir` stays the skill `arch-define-entity/data/name-pools/` in both path functions because stems plus descriptors plus suffixes are archetype data.

## Acceptance criteria

C1. One observations file holds every pool kind plus citations. Each frozen file names its sources. Each citation plus neighborhood plus geo scope entry carries its own https source URL. Route keys equal the D2 cell archetypes. Neighborhoods plus geo scopes exist for every distinct city in the config.
C2. `build-pools.ts` checks schema, vocab kinds plus route keys, size at or above `requiredPoolCounts` for every site, uniqueness, and source presence. Any failure halts with a typed code naming file plus rule and writes nothing.
C3. Frozen pools plus citations are stable JSON. A one-byte pool change changes that file sha256. Full `network-plan` input hash wiring is plan-script C-coverage, not duplicated here.
C4. Fixture persona plus sitemap run on `networkPoolPaths` only. Fixture persona names contain only topic words from the frozen non-hvac name topics.
C5. One live subscription session on the fixture config produces the checked-in `pool-observations.json`. The fixture runs `build-pools.ts` real on it and every downstream step passes. The report records session id plus transcript path plus observations hash.
C6. The research path plus `build-pools.ts` import no Anthropic SDK or API adapter. The live run passes with `ANTHROPIC_API_KEY` unset.
C7. Negative tests cover citation without source URL, slug pool below need naming kind plus have plus need, pool-free needs on a fresh network with no persona plus no name pool read plus no frozen pool on disk, duplicate slug, page kind outside vocab, question record missing `slug` or `group`, empty observations file, two-city network with one city missing its neighborhoods file naming the geo key, and split route keys with one route pool missing.
C8. Hvac plus phoenix-az data stay readable through `skillPoolPaths`. The new route reads no skill niche or geography pool. Archetype stems plus descriptors plus suffixes stay skill data.
C9. Rerun with valid frozen files starts no session and leaves every `00-network` byte unchanged. One missing pool file and one file failing a count rule each halt `FROZEN_POOLS_INVALID` naming the file, with no session and no write. Empty `00-network/` runs the session.
C10. `bun run test:satellite-fixture-network` plus the `arch-discover-providers` tests plus `bun run hooks:typecheck` plus `bun run framework:verify` pass.

## Concrete scenario

Fixture config has site-1 partner plus site-2 review in Tucson and site-3 info plus site-4 local QA in Albuquerque. D2 yields 4 cells with distinct archetypes in config order. `requiredPoolCounts` per site yields slug needs keyed by `default` or each cell archetype, one neighborhoods need per site with service cities, QA needs only for site-4, and one name topics need per site. Expected files are name topics plus shared QA files plus `tucson-az` plus `albuquerque-nm` geography files plus one slug file per needed kind plus route pair plus `citations.json`. `build-pools.ts` passes when each file meets its max need and every source rule holds. Persona names for all 4 sites draw topics only from the frozen plumbing name topics, so no heating word can appear.

## Ordered checklist

1. `arch-discover-providers/schemas/pool-observations.schema.json` plus `schemas/citations.schema.json` plus frozen pool schemas. Covers C1, C2, C7, C8.
2. `arch-discover-providers/scripts/build-pools.ts` with D4 checks plus `--check` preflight plus temp then rename writes. Covers C2, C7, C9.
3. `arch-discover-providers/subroutines/discovery/search-pools-citations.md` with D5 order plus D6 queries plus drop-unsourced rule. Covers C1, C5, C6.
4. `arch-discover-providers/subroutines/finalize/build-pools-file.md` with D7 preflight plus halt surfacing. Covers C2, C7, C9.
5. `arch-discover-providers/SKILL.md` route update for the two new subroutines plus one-session rule plus validation checklist. Covers C1, C5, C6.
6. `arch-discover-providers/kit/quickref.md` flow plus search plus halts update. Covers C1, C2.
7. `arch-discover-providers/test/build-pools.test.ts` plus fixtures for every C7 case plus C9 preflight cases plus pool-free needs with bogus paths. Covers C2, C7, C9.
8. Live subscription run on the fixture config with `ANTHROPIC_API_KEY` unset. Save transcript plus observations plus sha256. Covers C5, C6.
9. `test/fixture-network/00-network/pool-observations.json` checked in from C5. Delete hand-authored `test/fixture-network/00-network/pools/` tree. Covers C1, C5.
10. `test/run-fixture-network.ts` new `network-pool-build` real step plus `seedRun` copies observations only. Covers C4, C5, C9.
11. `test/fixture-network/README.md` step table plus research step note update. Covers C4, C5.
12. `test/fixture-network/phases/` pool assertions for C4 name topic containment plus C3 sha256 sensitivity plus C8 legacy readability. Covers C3, C4, C8.
13. Grep proof that the research path imports no Anthropic SDK plus no API adapter. Covers C6.
14. Full verification run for C10.

## Verification

Run in the worktree from the repo root.

- `bun ./\.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `bun ./\.claude/skills/arch-discover-providers/test/build-providers.test.ts`
- `ANTHROPIC_API_KEY= bun run test:satellite-fixture-network`
- `bun run hooks:typecheck`
- `bun run framework:verify`
- `grep -rn "anthropic\|@anthropic\|ANTHROPIC_API_KEY" .claude/skills/arch-discover-providers/scripts/build-pools.ts .claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md .claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` must print no import or client use
- `bun --env-file=.env -e 'console.log("no-design-secret")'` is not needed because the design names no secret. The live run uses the logged-in subscription only.

## Docs affected

- `.claude/skills/arch-discover-providers/SKILL.md`: add pools plus citations route entries plus one-session rule plus preflight plus updated outputs.
- `.claude/skills/arch-discover-providers/kit/quickref.md`: update flow plus search templates plus halt table for pools codes.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`: new research procedure with query templates plus sourcing rules.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`: new build plus preflight procedure with halt surfacing.
- `.claude/skills/AREA.md`: update the arch-discover-providers line to include pools plus citations.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`: update the step table plus replace the recorded-pools note with the live recording plus real build step.
- Human docs: no human-facing doc describes this surface, so no human doc changes.

## Open limitation

Topic pools stay unfrozen because no producer consumes them. The smell test over every pool file belongs to content-batch. The full `network-plan` input hash plus plan loop belongs to plan-script. This plan proves hashability only. The live session is one subscription run per network and its transcript is the audit trail.

## Dependency

Blocked-by fixture-network is satisfied at base 409eb0264. Pool paths plus cell plus count functions plus the fixture harness already exist in the checkout. No wait. Plan-script needs no ordering with this leaf.

## Credentials

The design names no secret and no variable name. No `.env` value is read or written. The live session uses the logged-in subscription only.

## Implementation notes (2026-09-26)

1. Region source. D2 needs a per-site region that the config did not carry (network region is AZ while Albuquerque sites resolve NM in the runner and phase-lib maps). Each site gains an optional `region` field (`^[A-Z]{2}$`) in `satellite-network-config.schema.json`, falling back to `geography.region`. One helper in `pool-paths.ts` resolves it for every reader. Runner `SITES` and phase-lib `REGION_BY_CITY` adopt the helper with identical fixture values. Refines D2.
2. Seed and geography strings. Seed is `${network_id}:${site_id}`, matching the runner and boundary-test. Persona geography string is `${target_city} ${region}`. Niche is `client.industry`. Country is `geography.country`. Refines D2.
3. Schema versions. The observations file carries no `_schema_version`, mirroring provider-observations. Frozen files keep existing versions: name-topics `1.0.0`, slug pools `0.1.0`, qa-questions `2.0.0`, qa-topics `0.1.0`, neighborhoods `0.1.0`, qa-geo-scopes `0.1.0`. New citations.json uses `1.0.0`. Refines D1, D3, D8.
4. Live session ownership. B runs the one subscription session directly because workers have no WebSearch tool. The fixture-wiring worker uses the live file byte for byte and authors no observation. Refines D11 and checklist step 8.
5. AREA.md edits keep at most 40 lines with exactly the four existing second-level sections. Refines docs-affected.
6. Workers formally run only the resolved `test_changed` command. Targeted bun runs that prove red/green are ordered steps, not a suite substitute. Refines Verification.
7. No file under `issues/` is created or edited in the worktree. Leaf artifacts live only in the registered checkout. Refines checklist.
