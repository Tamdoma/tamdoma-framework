# Plan: neutral-identities

Debate: off (`debate: "no"` in state); synthesized directly from brief and locked design.

## Decisions

- D1. Identity records: rewrite the four text fields (`site_reason`, `topic_focus`, `research_method`, `voice`) of all 20 records in `.claude/skills/arch-define-entity/data/editorial-identities.json` so each describes a niche-neutral editorial lens. `identity_id`, `_schema_version`, field set and record order are byte-stable. Records needing real change: ed-01 ("homeowners", building/inspection framing), ed-05 ("a homeowner", building codes), ed-09 ("local weather", region failure patterns), ed-10 ("renters and new owners", lease constraints), ed-12 ("household", "the space"), ed-13 (jobs/trades injury framing), ed-15 (water/air damage paths), ed-17 ("homes age", "housing stock"), ed-20 (workmanship/contractor framing). All 20 get a consistency pass; a record that reads neutrally already keeps its meaning. Consumer behavior is out of scope: `{niche}` interpolation in `generate-persona.ts:renderTemplate` already carries the niche into `tone_of_voice` and `writing_instructions` at render time.
- D2. Warm cells: rewrite the one clause in the four warm `writing_instructions_template` entries (archetypes.json lines 368, 413, 458, 503 — master_practitioner, patient_teacher, field_veteran, methodical_diagnostician, all `temperament: warm`). "help a homeowner understand what matters next" becomes neutral reader framing, e.g. "help a reader understand what matters next". No other key in those cells changes: `persona_id` is derived from brand_archetype/temperament plus inputs, and seed bands stay identical.
- D3. Non-trade niche: **independent bookstores**, cities Portland OR + Eugene OR (mirrors the plumbing fixture's two-city, two-state shape; `checkConfig` in `check-satellite-live-replay.ts:313-320` requires ≥2 cities and industry ≠ hvac). Client: fictional "Fern & Quill Books" in Portland, `target_offer` community bookstore services. The niche is a maximum-distance case: book retail, no trade semantics.
- D4. New fixture root `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore/` containing only what `seedFixtureNetwork` (`satellite-replay-consumer.ts:297-344`) and the `--fixture-root` preflight (`run-satellite-live-replay.ts:2136-2146`) consume:
  - `README.md` — the synthetic label: every provider, pool value, citation and fact is authored for the fixture; no real business or page is referenced.
  - `control/satellite-network-config.json` — shape-cloned from the plumbing fixture config (schema `0.6.0`, 4 sites one per site_type, same strategy/distribution blocks), with `network_id: fixture-network-bookstore-2026-q1`, bookstore client/sites and fictional `entity_intake` for the partner site (`schema-mapper.ts:210-241` requires it for `partner_business`).
  - `00-network/provider-observations.json` — 8 fictional Portland bookstores, client present exactly once, same entry shape as the plumbing file (`target_city`, `name`, `website`, `city`, `google_rating`, `google_review_count`, `facts`, `google_business_profile: null`). min_providers is hardcoded 8 at `run-satellite-live-replay.ts:1250`; the review_or_comparison site is Portland.
  - `00-network/operator-ranking.json` — `google_rating` desc with one evidence entry per provider; the client strictly best (else `build-providers.ts:226` `rankGeography` rejects). Seeded into the control root by `seedFixtureNetwork` and consumed verbatim by `buildResearchHandoff`.
  - `00-network/pool-observations.json` — all nine arrays populated, shape-cloned from the plumbing fixture: `name_topics` (~26 bookstore stems), `slug_pools` covering every `page_kind`/`route_key` group the drawn cells need (D5), `qa_questions` across ~6 bookstore groups, `qa_topics`, `neighborhoods` + `qa_geo_scopes` under geo_keys `portland-or` and `eugene-or` (must match `geoKey` of each site's city/region), `page_records` in the same group/kind structure (3 topic_hub groups with articles, 4 topn groups with comparisons), `citations` with probe objects, fetched_title nonempty and no error-page tokens (rejected by `assertCitationsAccepted`). Every `source_url`/`url` uses `*.example` hosts per D3's label.
- D5. Pool coverage is drawn-cell dependent, so authoring is iterative: the new config's `sha256(stableJsonForHash(config))` fixes seeds; `planSites` in `build-pools.ts:257-290` draws each site's cell and `requiredPoolCounts` then demands specific `slug-pools/<kind>/<route>.json` files with minimum counts (e.g. the plumbing fixture fails for `service/pragmatic` because its site-1 drew luxury/sharp). The author computes the drawn cells exactly like the committed test does, sizes each needed group, then runs the test to green. `POOL_COUNT_INSUFFICIENT` names any gap verbatim.
- D6. Selection-invariance proof is a pin test, not diff review: the committed test replays the production draw (config-hash seeds, config-order blacklist accumulation — the identity blacklist is canonicalized by sorted join in `generate-persona.ts:463` so the array order is irrelevant) over the plumbing fixture and asserts the four `{persona_id, brand_archetype, temperament, identity_id}` tuples pinned at HEAD before the data rewrite (recorded in the table below). The pins are green at base and must stay green; they are the brief's "same seed and config select the same IDs and cells" check.
- D7. Judged-by-review criteria stay review-gated, not word lists: C2's proof is the diff review of the two data files plus the C3 replay output; the plan adds no banned-word scan (the brief forbids one as the mechanism of proof). C5's proof is a `git diff --name-only` over `**/persona.json` showing zero changed files.
- D8. Two waves + solo replay unit: fixture authoring (U1) and data rewrite (U2) have disjoint owned paths and share no test resource, so they run as two workers in wave 1; the two live replays (U3) run after both land. Each replay is a whole `bun run-satellite-live-replay.ts` invocation (hours; no `--from-stage` restart exists — a failed run restarts from scratch on a fixed head with a fresh `--evidence-dir`).

## Read-first

- `.claude/skills/arch-define-entity/data/editorial-identities.json` — 20 records, the rewrite surface.
- `.claude/skills/arch-define-entity/data/archetypes.json` — warm cells at lines 368, 413, 458, 503.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` — `assignPersonaCell` (:379), `selectEditorialIdentity` (:477), `canonicalIdentityBlacklist` (:463), `pick`/`hashIndex` (:488-501), `renderTemplate` (niche interpolation).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `generatePersona` call site (:703-716), blacklist accumulation (:681-730).
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — `siteSeed` (:36): `networkSeed + '|' + siteId`; networkSeed = `sha256(stableJsonForHash(config))` (`network-plan.ts:488`).
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `seedFixtureNetwork` (:297-344): seeds config + the three `00-network` files only.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `--fixture-root` preflight (:2136-2146), `min_providers: 8` (:1250), default evidence dir `.temp/satellite-live-replay/<head>` (:2149).
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — `buildProviders` (:378), ranking rules (:183-226), `main` (:478).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `planSites` (:257), `expectedFiles` (:294), `buildFiles` (:382), smell gate (:651-660), `main` (:766).
- `.claude/skills/_shared/scripts/pool-smell.ts` — `loadPoolSmellBans` (:80), `smellPoolValues` (:117): per-file phrase dedupe, formulaic patterns, ≤5% phrase-key repetition.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` — the plumbing fixture to shape-clone (config + `00-network` trio).
- `.claude/workflow/scripts/check-satellite-live-replay.ts` — replay receipt checker, `checkConfig` site-type/geography requirements (:313-320).

## Interfaces

- `seedFixtureNetwork(consumer, config?, { fixtureRoot })` — already accepts the new root; no signature or driver change.
- `buildProviders(observations, config, { minProviders: 8, operatorRanking })` — exported function; the fixture test calls it on the new files.
- `poolsMain(argv, stdout, stderr)` — exported from `build-pools.ts`; the fixture test runs it with `--network-config <new> --observations <new> --output-dir <tmp>` expecting 0.
- `assignPersonaCell(inputs)` / `selectEditorialIdentity(records, blacklist, identitySeed)` — exported pure draws the pin test drives; `identitySeed = sha256(niche|geography|site_type|seed|sortedIdBlacklist)`.

## Checklist

Wave 1 — two units, disjoint paths, no shared test resource:

| # | Unit | Owned paths | Change |
|---|------|---|---|
| U1 | New fixture root | `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore/**` | Author README, control config, three `00-network` files per D3-D5; run `bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` to green. |
| U2 | Neutral rewrite | `.claude/skills/arch-define-entity/data/editorial-identities.json`, `.claude/skills/arch-define-entity/data/archetypes.json` | Rewrite the four text fields ×20 and the four warm `writing_instructions_template` clauses per D1-D2; keep every ID, key order and seed numeric identical; run `bun test ./.claude/skills/arch-define-entity/test/` plus the pin test. |

Wave 2 — one unit, needs wave 1 landed:

| # | Unit | Owned paths | Change |
|---|------|---|---|
| U3 | Live replay captures | leaf `implementation/` report + evidence pointers only (product writes happen inside disposable consumers) | Run `bun .claude/workflow/scripts/run-satellite-live-replay.ts --fixture-root .claude/workspaces/seo/satellite-network/test/fixture-network-bookstore --evidence-dir <dir-A>` then `bun .claude/workflow/scripts/check-satellite-live-replay.ts --receipt <dir-A>/receipt.json`; then the same two commands without `--fixture-root` (plumbing default) at `<dir-B>`; review each run's persona/chrome/pages for niche fit; record revision, date and the exact commands in `implementation/report.md`. |

Tests committed before product code at plan.synthesis: `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` (new file, no `Test-Change` trailer needed — the trailer rule covers existing test files only).

Docs: the fixture's own `README.md` carries its label; no agent or human doc is otherwise affected.

## Acceptance criteria → verification

| # | Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|-----------|------------------------|---------|------|----------------|
| C1 | Same seed/config select same identity IDs and archetype cells | The four plumbing-config draws produce the pinned tuples below after the rewrite, proving index/text edits left selection untouched | `bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` | seconds | selection code, data file key shape, or fixture config change |
| C2 | No trade-specific reader framing in records/cells | Human review reads the rewritten files and finds no niche-specific nouns (reader stays generic, `{niche}` carries specificity at render); corroborated when C3 output reads bookstore-flavored | Review of the data-file diff; no command (judged, per brief) | minutes | any record or cell text change |
| C3 | Full replay on non-trade fixture writes niche-framed persona, chrome, pages | `<dir-A>/receipt.json` `label: live`, `source_revision` = leaf head, checker prints `{"pass":true,"failure":null}`; review reads `site-*/01-persona/persona.json`, `04-content/chrome.json` and sampled `04-content/pages/*` in the preserved consumer and confirms bookstore framing | `bun .claude/workflow/scripts/run-satellite-live-replay.ts --fixture-root .claude/workspaces/seo/satellite-network/test/fixture-network-bookstore --evidence-dir <dir-A>` then `bun .claude/workflow/scripts/check-satellite-live-replay.ts --receipt <dir-A>/receipt.json`; record revision, date, both commands | hours | fixture root or identity data change |
| C4 | Full replay on plumbing fixture still fits the trade | Same observation as C3 at `<dir-B>` on the default fixture; review confirms plumbing framing, including the warm-cell site now reading "a reader" while persona niche/geography keeps it trade-flavored | `bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir <dir-B>` then the checker on `<dir-B>/receipt.json` | hours | identity data or template change |
| C5 | Frozen persona files unchanged | `git diff` over the branch shows zero `persona.json` files touched anywhere in the tree | `git diff --name-only origin/main...HEAD -- '**/persona.json'` (empty output = pass) | seconds | any persona.json diff |

No `merge_checks` added; the brief names none. Restart boundary: each replay is one atomic command at the leaf head; on failure fix, recommit and rerun the whole command with a fresh evidence dir.

### Pins captured at HEAD before rewrite (probe run at this branch's base state)

| site_id | site_type | brand_archetype | temperament | persona_id | identity_id |
|---|---|---|---|---|---|
| site-1 | partner_business | pragmatic | warm | 97a2689dddba96ea | ed-13 |
| site-2 | review_or_comparison | luxury | sharp | 6fa69ebac34d4b9a | ed-17 |
| site-3 | info_or_blog | editorial | warm | 1197b6c72b76d76e | ed-19 |
| site-4 | local_qa | master_practitioner | neutral | 4ec8488ee2f53a1c | ed-07 |

Warm cells drawn: site-1 `pragmatic/warm`, site-3 `editorial/warm` — plus site-4 is adjacent; the plumbing replay exercises at least two warm-cell instructions.

## Planned tests

One new file, `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`, two cases:

1. `non-trade fixture root seeds a valid research pass` — asserts `fixture-network-bookstore/` exists with `control/satellite-network-config.json`, `00-network/` and a README naming the contents synthetic; runs `buildProviders(observations, config, { minProviders: 8, operatorRanking })` and `poolsMain` on the new files into a temp output dir, both must succeed.
2. `same seed and config select identical cells and identities` — loads the plumbing fixture config, replays the production draw (hash seed, config-order cell + identity blacklists) via `assignPersonaCell`/`selectEditorialIdentity`, asserts the pin table.

Red run: `check fixture-bookstore-tests: 1` (`implementation/check-fixture-bookstore-tests-1792342648176-4008059.log`) — `seeds a valid research pass` fails on `fixture-network-bookstore/` absent (the missing behavior under C3); `same seed and config select identical cells and identities` passes at base, which is the intended state for an invariance pin (C1 asserts continuity, it has no missing behavior to expose).

## Implementation notes

- 2026-10-18 (operator decision O1): no live run for this leaf; criteria 3 and 4 are accepted by the operator without the two recorded replays, relaxing plan D8's replay step. The bookstore fixture is proven offline to its real boundary — `buildProviders` + `poolsMain` write valid research output and the draw pins hold — while "pages framed for the niche" rests on review of the data diff and the operator's acceptance.
