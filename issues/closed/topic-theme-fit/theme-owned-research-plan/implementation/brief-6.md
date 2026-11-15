# Brief 6: U6 three-theme test network and record-to-theme map

## 1. Goal
A small not-live test network of three info sites on competing narrow plumbing themes, one theme planted short, with hand-planted sourced observations and a test-authored record-to-theme map (design B13). It is the input of one paid recording (later unit) and of the criterion 4 test. Plan decision D11 (copied below).

## 2. Acceptance criteria
Planned test (committed, do not edit): `.claude/workspaces/seo/satellite-network/test/three-theme-network.test.ts`. Only its first case must pass in this unit: `criterion 4 setup: the map covers every planted record, holds each class, and the planted short theme stays short under the group fill test`. The other two cases need the recording (later unit) and stay red. What the first case checks:
1. `theme-map.json` `{ short_site, records: [{record_id, class: 'core'|'sibling'|'either'|'none', sites: [...], filler_candidate?: true}] }` lists exactly the planted `page_records` slugs (record_id = slug).
2. Each config site has at least one `core` record with `sites[0]` = that site; at least one `sibling` record; at least one `either` record with two sites; at least one `none` record with `filler_candidate: true` (a nearest-related record for the short theme that is outside its broad area).
3. The planted stock builds with plain `build-pools.ts` (no ownership) exit 0.
4. Group fill test: the short site owns every record the map lets it own; the other sites own what the map lets them own and the short site cannot. The owned build must exit 1 with `POOL_DRAWS_FAILED` and a line starting `<short_site>:`. So the short theme must stay short even with every core, adjacent and `either` record counted.
Meaning rules for the map (B1, C1-C3, C5): each theme read broadly (named subjects plus closely related subjects in the same family, problem area or audience). `core`: plainly in one theme. `sibling`: clearly inside one other site's area only (sites = that one site). `either`: inside two sites' areas. `none`: inside no site's area (e.g. general home topics unrelated to the three themes); the filler candidate is the nearest-related such record for the short theme, still outside it. Classes must be defensible to a reader; real-world subjects only.
Also the theme-blind draw over the stock (live path) should give some site a sibling-only or no-site record (the third case later checks this on the replayed stock); plant enough off-theme records that a draw ignoring themes cannot avoid them.

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- the planned test above (staging: copies `control/` to the control root, writes `00-network/pool-observations.json` and `provider-observations.json`, builds `providers.json` with `buildProviders(..., { minProviders: 8 })`).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json` and `00-network/pool-observations.json`, `00-network/provider-observations.json` (reuse: same client, geography, infrastructure `cf_hosting_pool`, non-record pools, citations; their entries are real sourced observations; the network_id must change, e.g. `three-theme-network-2026-q4`).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`planSites`, `expectedFiles`, page-record rules: at least 3 `article` per `topic_hub` group, groups match by exact string, record titles/slugs pass the smell gate) and `.claude/skills/_shared/scripts/site-draws.ts` (how many hubs and articles an info site draws).
- `.claude/skills/arch-discover-providers/test/ownership-helpers.ts` (`frozenBinding`).

## 4. Changes
Owned paths: `.claude/workspaces/seo/satellite-network/test/three-theme-network/` except `recording/`: `control/satellite-network-config.json` (three `info_or_blog` sites, each with `persona_angle`, `target_keywords`, `working_title`, `domain`; themes e.g. water heaters, drains and sewer, leak detection; pick the short one), `00-network/pool-observations.json`, `00-network/provider-observations.json`, `theme-map.json`, `README.md` (what the network is, the themes, which theme is short and why, that the map is test-authored and independent of the recording, that `recording/` is written by `.claude/workflow/scripts/record-topic-ownership.ts`). Prerequisites: unit U1 landed (plain build is a stock freeze that skips the draw gate; the owned build gates the draw). Shared test resource: none.
Planting: page records are sourced entries (`subject, title, slug, group, page_kind, route_key, source_url, observed_at`) reusing source URLs already accepted in the fixture observations where they fit. Keep observations small but valid for every pool the config needs.

## 5. Do-not
- Do not edit any test, helper or product script. A wrong planned test is a mismatch with evidence.
- Do not create `recording/` files (the paid unit writes them).
- Do not invent source URLs that are not real public pages; prefer URLs already in the fixture observations.
Reasons: tests are locked; the recording must come from the real session; source rules apply to planted data. Exception: a revised brief from A.

## 6. Steps
1. Config and provider observations (copy and adapt).
2. Pool observations with themed page records; plain build passes.
3. Theme map; run the setup case until green; iterate the planting so the short theme stays short.
4. README.
Advisory size: 5 files, under 25 turns.

## 7. Commands
First `bun install --frozen-lockfile --backend=copyfile`.
- `akrogon run-check --name u6-setup -- bun test ./.claude/workspaces/seo/satellite-network/test/three-theme-network.test.ts -t "criterion 4 setup"`

## 8. Report
Commit only your chunk (no co-author line). Return the commit id and:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
