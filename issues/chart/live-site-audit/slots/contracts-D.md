# Contracts: blind notes, slot D

2026-11-21. My position only. No repository file edited, no DataForSEO call made. Paths are relative to the framework repo root. Codes F1 to F13 and R1 to R13 point to my map (`slots/map-D.md`).

Evidence tiers used below:

- T1 committed file in this repo, read today.
- T2 fork text in this repo whose raw answer is not committed.
- T3 provider documentation, read 2026-11-21.
- T4 vendor article or search summary.
- T5 my reasoning, no source.

Picks at a glance: Q1 1a. Q2 2a. Q3 3a (changed from my map). Q4 4a. Q5 5a. Q6 6b. Q7 7a, narrowed to `language_code` only. Q8 8a. Q9 9a.

## Q1. Where the audit lives

- Pick: 1a. The operator asked for a blueprint they can select, and the preflight checkpoint is the only existing thing that stops before a paid call. Cost: one new skill to register and pass `bun run hooks:verify`, plus one blueprint file.
- Rejected 1b: `test-audit-technical-seo` already takes eight scopes, and its `findings.json` feeds `technical-seo-fix`. A second finding shape under the same skill lets that consumer pick up the wrong pack later.
- Rejected 1c: nothing enforces the approval stop, and "select a blueprint" stays unmet.
- Evidence:
  - T1 `.claude/workspaces/seo/blueprints/technical-seo-audit.md` frontmatter `phases` (four phases, one skill, checkpoint first, user review last), 2026-11-21.
  - T1 `.claude/skills/test-audit-technical-seo/SKILL.md` input `scope`, 2026-11-21.
  - T1 `.claude/workspaces/website/blueprints/technical-seo-fix.md` section "deliverable-discovery", 2026-11-21.
  - T1 INTAKE section "Expected behavior".
- Pitfalls:
  - The new pack is promoted to shared deliverables with no consumer. Removed by leaving promotion out until a consumer exists (see U3).
  - The skill grows scopes over time like its neighbour. Removed by a done-criterion: three routes, one outcome.
- Unasked: none.

## Q2. Organic rank

- Pick: 2a. The pack matched a real browser and organic did not. Matching by `cid` needs no `resolve_goto_urls`, so each pack read stays near 2 s instead of 50 s. Cost: the seed's "directories outrank us" group is not in this audit.
- Rejected 2b: resolving the wrapper fixes the URL, not the result list. The resolved answers still shared 1 of 8 hosts with Chrome.
- Evidence:
  - T1 `issues/chart/ia-revamp/forks/page-selection.md` Findings P25 and P26 (0 to 3 of 8 hosts shared, pack matched) and section "Taken" E1 (operator verbatim, organic lists moved to a Haiku Chrome read), 2026-11-15.
  - T1 `integrations/tests/fixtures/dataforseo/serp-live.json`: the two client pack rows carry `cid` 10940064109811980654 and 17698969931847712174. The same two values are the `cid` in `business-info-buffalo-exterminators-buffalo-ny.json` and `...-sanborn-ny.json`. Checked with jq today. This is a free local proof of the match rule.
  - T2 `issues/chart/dataforseo-integration/forks/integration-shape.md` P4 (48 s with resolve, 2.3 s without), 2026-11-14.
  - T4 Advanced Web Ranking article cited in `page-selection.md` Findings (packs look normal while organic is wrong), read there 2026-11-15.
- Pitfalls:
  - Pack agreement rests on one browser comparison. Removed by stating it on the fix list as a limit. It stays unproven without a paid read.
  - A listing absent from the answer is read as "not in the pack everywhere". Removed by wording: each pack item names the phrase, the place and the answer's datetime (R-style done-criterion).
  - The report needs the `business-info` answer before it can match the pack. Removed by design: the report joins the two saved answers and stops with a named error when the `business-info` answer is missing.
- Unasked: U1 below (where the pack read stands).

## Q3. Phrases and volumes

- Pick: 3a. I change my map's pick. Reasons:
  - Phrase choice already has one owner, `arch-research-keywords`. Its head terms are the phrases people search. In the committed run they are "ant control near me" and "bed bug exterminator", which no record-derived rule produces.
  - The Ads call leaves the audit. With it go the null-level rule, the $0.18, and the open question whether `language_code` causes nulls.
  - Cost: a project with no `phrases.yaml` halts before any paid call. That includes the seed's own project, and `arch-research-keywords` sends `en` only today, so a Croatian project cannot produce the file yet (U2). Volumes are as old as the keyword run.
- Rejected 3b: a second phrase rule beside the owner's. Record phrases with a city are the weak ones (10 to 30 or null at city level), and the level rule I proposed has no observation behind it.
- Rejected 3c: ideas come back mixed with informational terms and need the grouping judgment `mapping/group-terms` owns. Copying it breaks one-owner.
- Evidence:
  - T1 `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml` (per office and service: `head_term`, `volume`, `grouped_volume`, `terms`), 2026-11-21.
  - T1 `.claude/workflow/skill-dependencies.yaml` key `phrases_path` (workspace-scoped path under the website workspace), 2026-11-21.
  - T1 `.claude/skills/arch-research-keywords/data/settings.yaml` `language_code`, 2026-11-21.
  - T2 `page-selection.md` P17 (city phrases 10 to 30 or null), P34 ("bed bugs" 1,900 among ideas), P35 (state level all null), 2026-11-15.
- Pitfalls:
  - The seo workspace reads a website-workspace file. Removed by a required preflight input for the `phrases.yaml` path, checked to exist.
  - Old volumes read as current. Removed by printing the keyword run's date beside every volume.
  - A null recorded volume read as zero. Removed by Q9 (d).
  - The halt blocks the GBP comparison too, which needs no phrases. I accept that: one halt at preflight is simpler than a partial mode.
- Unasked: U2 and U4 below.

## Q4. Own-page facts

- Pick: 4a. It is free and it is the only option that returns the fields the seed's fixes touched (titles, schema `paymentAccepted`). Cost: a small fetch step that saves raw HTML and status into the run folder, so the report stays a pure read of saved files.
- Rejected 4b: paid, no meta description, no JSON-LD, and JavaScript off in the one recorded multi-page run.
- Evidence:
  - T3 docs.dataforseo.com/v3/on_page/content_parsing/live/ (no title or meta description field, `h_title` inside topic blocks).
  - T1 `integrations/tests/fixtures/dataforseo/content-parsing-live.json` `page_content` keys, 2026-11-21.
  - T1 `package.json` (`node-html-parser`, `parse5`, `fast-xml-parser`) and their use in `.claude/skills/_shared/libraries/meta-slice/index.js` and `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`, 2026-11-21.
  - T1 `.claude/workflow/orchestrator.md` section "Browser Access" (honest plain HTTP allowed for non-rendered resources, no spoofed User-Agent).
  - T2 `page-selection.md` P28 (7 of 8 pages returned, one blocked by Cloudflare), 2026-11-15.
- Pitfalls:
  - Bot protection on the client's own site. Removed by listing each URL's status and never treating a blocked page as an empty page.
  - Broken JSON-LD read as absent. Removed by a third state: present, absent, unparseable.
  - A sitemap index or redirects. Removed by a done-criterion with a synthetic sitemap index and one redirected URL.
  - A report that fetches on every run gives different results. Removed by the saved-HTML step above.
- Unasked: U5 below.

## Q5. Device and depth

- Pick: 5a. It is the only shape a committed answer shows, and the pack sits inside the first ten results. Half the seed's price. Cost: the pack is the desktop pack, and most local searches are on phones (T5).
- Rejected 5b: it needs a paid call the session's hard limits forbid, for a difference the audit does not need to decide anything.
- Evidence:
  - T1 `serp-live.json` task data (`device: desktop`, `depth: 10`) with three `local_pack` rows at `rank_absolute` 1 to 3, 2026-11-21.
  - T3 docs.dataforseo.com/v3/serp/google/organic/live/advanced/ (`device` default `desktop`, billing per 10 results).
  - T2 `page-selection.md` P19 and P20 mention "desktop and mobile" with no detail on which task was mobile.
- Pitfalls:
  - Desktop pack reported as "the pack". Removed by naming the device on every pack item.
  - Depth raised later to "see more" doubles spend. Removed by the task builder writing a fixed depth and the checkpoint showing task counts.
- Unasked: U1 below.

## Q6. Who writes the fix items

- Pick: 6b, with one limit. Scripts write the evidence file. The analysing model writes each fix item with its reason and its source file. Reasons:
  - Deciding which rows are worth fixing, and how to word the fix, is relevance and wording. The standing-design line puts both with the model doing the work.
  - A script that decides "these two values differ" must normalise phones, addresses, hours and diacritics per country. That is the script-fitting the operator called a drag (E1). So the script lays values side by side and claims literal equality only.
  - Inflected languages have no one-right-answer for "the page carries this phrase" (R9). A model reads it. A script cannot.
  - Under 1a a model session already runs the analysis route, so 6b adds prose, not machinery.
  - Limit: the model never says which side of a fact difference is true. Only the operator knows the real phone or hours. The item states the difference and asks.
  - Cost: fix-list wording varies between runs. The evidence file does not. The model step stays unproven until the first run someone makes anyway, and the leaf must say so.
- Rejected 6a: the output is a difference list, not the fix list the seed asked for, and every false difference from formatting or word endings lands on the operator at review.
- Evidence:
  - T1 `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, the line starting "A script decides only what has one right answer", 2026-11-21.
  - T1 `page-selection.md` section "Taken" E1, operator verbatim, 2026-11-15.
  - T1 INTAKE section "Observation" item 5 (three groups, each item with its source file) and the fix types it fed.
  - T1 the committed fixtures show the format gap: pack `phone` "(716) 800-2847" against `business-info` `phone` "+1716-800-2847" for the same listing, 2026-11-21.
- Pitfalls:
  - The model invents a fix with no evidence row. Removed by a function check on the record: every fix item references an evidence row that exists and a source file that exists, and its reason is not blank.
  - A script check creeps onto the model's wording. Removed by the standing rule: function checks only, no expected text.
  - The model picks the "true" value. Removed by the limit above, written into the analysis route. This is instruction, not a check, so it stays unproven until a run.
  - A recording is bought only to prove the wording. Removed by the standing rule that a choice never buys a paid call by itself.
- Unasked: who the "analysing model" is. I assume the skill's own analysis route, not a new agent.

## Q7. Country and language

- Pick: 7a, narrowed. `language_code` is the one required input, with no default. The place comes from `read_place` in `facts/gbp-profiles.yaml`, which is already a DataForSEO canonical location name and both commands accept `location_name`. Under 3a no Ads call remains, so no location list is needed. Cost: one preflight input.
- Rejected 7b: the setting is `en` by a stated assumption about English sites. A Croatian audit would send `en` silently.
- Evidence:
  - T1 `.claude/skills/admin-add-business-records/SKILL.md` section "Step 2: Create Missing Records" (`read_place` is a DataForSEO canonical location name), 2026-11-21.
  - T1 `integrations/dataforseo/commands/serp.ts` and `business-info.ts` `ALLOWED_FIELDS` (`location_name` allowed), 2026-11-21.
  - T1 the three office fixtures were sent with `keyword` plus `location_name` and answered, 2026-11-15.
  - T3 docs.dataforseo.com/v3/business_data/google/my_business_info/live/ (`language_code` required when `language_name` is absent).
  - T1 `arch-research-keywords/data/settings.yaml` `language_code` source line.
- Pitfalls:
  - A `read_place` written for one country's list and never checked for another. Removed by the API itself: a bad `location_name` fails the task with a named status, and the batch exits non-zero (`runPaidBatch` in `integrations/dataforseo/shared.ts`).
  - If A picks 3b, the Ads list path returns as a required input, because Ads tasks need a code.
- Unasked: none.

## Q8. Split

- Pick: 8a. L1 and L2 are scripts provable on committed fixtures with no model. L3 holds the skill, the blueprint and the model-written fix list. That keeps deterministic work apart from model-facing work, as signposts 5a asks. Cost: three merges, and L3 waits for both.
- Rejected 8b: both leaves would write the same new `SKILL.md`, so the second is blocked by the first on a file, not on a consumed output.
- Rejected 8c: one review would mix fixture-proven scripts with an unproven model step.
- Evidence:
  - T1 signposts section "Taken", pick 5a, 2026-11-20.
  - T1 `integrations/dataforseo/shared.ts` `Manifest` (L2 reads answers through the existing manifest, not through L1's output), 2026-11-21.
  - T1 `integrations/tests/dataforseo.test.ts` use of `setDataforseoRuntimeForTests` (L1's task files can be validated with no outside call), 2026-11-21.
- Pitfalls:
  - L1 and L2 disagree on the run-folder layout. Removed by the chart contract naming the layout once, before handoff.
  - The page fetch has no home. Removed by placing it in L1, the side that produces saved inputs.
- Unasked: none.

## Q9. Shared points

- Pick: 9a, keep all four. Each removes a seed problem without adding a path.
- Rejected 9b: I found no reason to change one. Two notes that do not change them:
  - (a) The existing recovery text is worded for the US: `.claude/workflow/orchestrator/halt.md` section "Missing Business Records" sends the main session to the local blueprint's Phase 1 record steps, which hardcode `--country us` and `en`. That is a wording limit in the producer, outside this chart.
  - (d) also covers a null recorded volume in `phrases.yaml` under 3a.
- Evidence:
  - T1 `.claude/hooks/validation/business-write-gate.ts` `decideBusinessWrite` and `decideRecordLaneWrite`, 2026-11-21.
  - T1 `integrations/dataforseo/shared.ts` `runTask` (answer reuse by fingerprint in `--out`), 2026-11-21.
  - T2 `issues/chart/ia-revamp/forks/business-facts.md` P8, P11, P14 (`place_id:` reads, null fields that are set), P15 (bare brand returned the wrong office), P16 line (share links resolve to a Knowledge Graph id only), 2026-11-15.
- Pitfalls:
  - No committed raw `place_id:` answer exists. Removed by stating it as unproven in the leaf, or by the optional grant in my map's N-d.
  - A second audit on the same day lands in the same folder. Removed by a timestamp in the folder name, as `technical-seo-audit.md` does with `crawls/<timestamp>/`.
- Unasked: none.

## Questions the fork does not ask

- U1. Where does the pack read stand, and how many points? One city-level `read_place` is one point. Pack rank changes by searcher position (T4, BrightLocal and MarTech, search summaries 2026-11-21). My pick: one point from `read_place`, named on every item. A grid is a later seed.
- U2. `arch-research-keywords` sends `en` only. Under 3a a non-English project cannot run the audit until that changes. Does that become its own seed? I think yes, and it should not be fixed inside this chart.
- U3. Does the audit promote its pack to shared deliverables? Nothing reads it today. My pick: no promotion until a consumer exists.
- U4. Which file maps a `phrases.yaml` service to its live URL? `arch-create-ia` produces `page-plan.yaml` (`SKILL.md` `produces` key `page_plan_path`). I did not read its shape. The report needs this join under 3a and 3b alike.
- U5. Where does the site URL come from? Candidates: a preflight input, or the `url` field of the `business-info` answer. My pick: a preflight input, because the GBP website link is one of the facts being audited.
