---
slug: keyword-intent-geo
phase: plan.synthesis
slot: A
base: 69d408c76404306afa6c69e50b438fae562dfddd
worktree: /home/ivan/.akrogon/worktrees/framework/keyword-intent-geo
---

# Plan: keyword-intent-geo

Edits the merged `arch-research-keywords` skill in place: provider marks and a script-added city phrase decide local head terms, grouped volume orders services and offices, each office city gets a home read page, geo areas get volumes instead of town reads, the read cap becomes 10 services per office, and the `targeted` route can pin a head term. Then the three keyword runs are re-recorded and the spine's phrases stage replays them.

## Read first

- `docs/reference-index.md` (grounding index), IA spine line: `.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/fixtures/ia-spine/README.md` (stage 2 and the capture command).
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (all rules live here), the five CLIs beside it, `data/settings.yaml`, `SKILL.md`, `subroutines/**`.
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts` (recording driver, unchanged; restart boundary = seeded `phrases/<case>/answers/`).
- `integrations/dataforseo/shared.ts` `runPaidBatch` (:280): saved answers are reused per task fingerprint (`<command>-<fingerprintTask(task, endpoint)>.json`, :395-403) at cost 0; an input holding the same task twice is refused (:299-302); `--max-cost` stops before spend passes the cap (:410).
- `.claude/hooks/tests/fixtures/ia-spine/recordings/locations-ads-us.json`: all 24 resolvable Buffalo geo rows have distinct Ads codes; Kaisertown 9213458 `Neighborhood`; "North Buffalo" has no row.
- Lessons that apply (history opened only where cited): `learnings/LESSONS.md` "Test-Change trailers are parsed only as single lines" (each touched fixture path on its own trailer line); "a live capture child can read the replay test" (driver already strips the fixture tree and test); "Re-recorded source files can change pinned hashes" (no `checksums.json` exists in this repo, checked; nothing to refresh); "a new `.claude/skills/**/*.ts` script is type-checked by no configured check" (no longer true: `tsconfig.skills.json` includes `.claude/skills/**/*.ts`, so `skills:typecheck` in `cheap` covers the edited scripts).
- Gap: none of the read resources was missing.

## Decisions

- D1 Provider map (`checkGroups`). `groups.yaml` gains `provider: {<slug>: [<term>]}`. Local route: the key is required (a mapping, may be `{}`, a slug may be absent or `[]`); every key is a plan slug; every marked term sits in that slug's own `assignments` list, else `GROUPS_INVALID: provider.<slug>: "<term>" is not in the <slug> group`. National and e-commerce: a `provider` key is refused with `GROUPS_INVALID: provider: only the local route marks provider terms`. City phrases and pinned terms never enter `candidates.yaml` or `groups.yaml`.
- D2 City phrase (`localPlan`). Each local plan office gains `city_phrases: [{slug, term}]`, one per offering in offering order. `term` is `<record_phrase> <office city lowercased>`, or the record phrase itself when it already names the office city (`hasWord`). So every local office/offering has exactly one city phrase and no head term can name the city twice. National and e-commerce offices carry `city_phrases: []`. The city is `cityOf(read_place)`.
- D3 Local head term (`headTerm`, local branch). Candidates are `provider[slug]` plus the office city phrase, deduped. The city phrase volume is `requiredVolume` (it must be answered). Provider terms use `groupVolume`. Order: higher volume first. On an exact tie, a term that does not name the office city comes first, then `compareText`. When every candidate is null: the record phrase if it is in `provider[slug]`, else the first `provider[slug]` term in list order, else the city phrase, with `unknown_volume`. The within-one-bucket record-phrase override is not used on this route. National and e-commerce keep the current function's behavior unchanged.
- D4 Service entry (`SERVICE_SHAPE`). The field order is `service, head_term, volume, grouped_volume, city_phrase, pinned, unsure, terms`. `unsure` replaces `unknown_volume`. It lists `city_only` (local only, when `provider[slug]` minus the city phrase is empty) and then `unknown_volume` (head volume null on local, or the old rule's `unknown_volume: true` on national/e-commerce). `city_phrase` is true when `head_term` equals the office city phrase. `terms` stays the group terms sorted by volume, and the city phrase is not added to it.
- D5 Volume records and grouped volume (`ROW_SHAPE`, `Volumes`, `buildPhrases`). Rows gain the required keys `monthly_searches` (nullable list of `{year, month, search_volume|null}`), `cpc`, `low_top_of_page_bid`, `high_top_of_page_bid` (nullable numbers). Every saved keyword-ideas and search-volume answer in the three cases and `integrations/tests/fixtures/dataforseo/search-volume-live.json` carries all four (checked). `Volumes` maps key to that record, and `groupVolume`/`requiredVolume` read its `search_volume`. `grouped_volume` per office per offering is the sum of `search_volume` over the distinct records of the group terms plus the city phrase at that office's code, where two records are the same when all five fields are equal. Terms with no row or a null volume add nothing. The value is null when no term has a known volume, so a known 0 is a known value. A pinned term never enters it. All routes compute it (national/e-commerce without a city phrase).
- D6 Service order. Each office's services are sorted by `grouped_volume`, highest first, with null after every known value, and ties keep plan offering order (stable sort). All routes.
- D7 Office order. An office's total is the sum of its known `grouped_volume` values. `phrases.yaml` offices are sorted by total, highest first, ties in plan (record) order. `offices[0]` is the main office. Local pages are emitted in that office order.
- D8 Office home read pages. On the local route, each distinct office city gets one `city/<city>` page with `queries: [homepage.term]`, placed before that city's `city/<city>/<slug>` pages. The main office's `home` and `city/<city>` queries are therefore the same string, read at `offices[0].read_place`. The city service pages are built from the first office in each city (existing E19 rule).
- D9 Service hubs. Only when more than one city exists (unchanged). The candidates are the bare `provider[slug]` terms (no city phrase, no pinned term), and their volume is the sum over office codes (total 0 means null, unchanged). The highest wins, with ties by `compareText`. When all are null: the record phrase if marked, else the first provider term, else the record phrase (a hub has no city phrase, so the record phrase is the last fallback). The duplicate-owner check and the "hub not recomputed" merge line stay.
- D10 Settings. `read_services_per_office {value: 10, source: read-scope F4, office home read not counted}` replaces `service_search_limit_per_office`. `town_search_limit_per_office` is removed. New: `geo_min_volume {value: 20, source: read-scope F10, operator round 6}` and `geo_tasks_per_call {value: 10, source: HP1 $0.09 per geo task, 10 tasks = $0.90 under max_cost_usd_per_call 1.00}`. One cap value covers all three routes. Nothing in this skill applies `read_services_per_office`, because competition-read-skill reads it (open limitation L1).
- D11 Geo rows in the plan (`officeTowns` reworked in place as the geo-row reader). The row parsing is unchanged (USPS code, office state, parentheses stripped). Each row resolves against the Ads list only, by exact `location_name`. `plan.geo_areas: [{office, area, ads_location_code|null, location_type|null}]` follows plan office order, then row order. `area` is the place name with the parenthesised part removed ("Kaisertown (Buffalo)" → "Kaisertown"), and the unresolved log line keeps the record text. `towns`, `unresolved_towns` and the SERP-list town `uule` go. `noteLines` prints `unresolved geo area: <office>: <area>` for each row with a null code. National and e-commerce: `[]`.
- D12 Geo tasks (`cutIdeas`, one shared helper). One helper turns a plan into geo task files: the unique resolved codes in plan order, chunked by `geo_tasks_per_call`, file `n` (from 1) = `geo-volume-tasks-<n>.json`, each task `{keywords: [main_term], location_code, language_code}`. `cut-ideas.ts` writes them and prints one line per file: `bun run integration dataforseo search-volume --input "<abs out>/geo-volume-tasks-<n>.json" --out "<abs answers>" --max-cost <max_cost_usd_per_call>`, where `<abs answers>` is the absolute `--answers` folder. It uses absolute filesystem paths because the runner does not read project paths (commit 1d526d88de). `discovery/keyword-volume.md` runs each printed line from the project root and logs each cost line. City phrases join the existing per-office task in `volume-tasks.json` when the ideas rows at that code omit them. Pinned terms never join a task.
- D13 `ANSWER_MISSING` names its file. `requiredVolume` takes the expected task file. That file is `volume-tasks.json` for record phrases, city phrases and regions, and for geo rows the `geo-volume-tasks-<n>.json` name from the D12 helper, so the writer and the reader share one chunking. The detail reads `no saved volume for "<term>" at location <code>; run search-volume with <file>`. A pinned term reads `groupVolume`, so a missing answer gives null and `unknown_volume`, never a halt.
- D14 Geo eligibility (`buildPhrases`). `phrases.yaml` `geo_areas` rows are `{office, area, ads_location_code, location_type, volume, eligible, reason}`. `volume` is the main-term volume at the row's code (null when the code is null). `reason` is checked in this order: `no_ads_code`, `neighborhood` (`location_type === 'Neighborhood'`), `null_volume`, `low_volume` (below `geo_min_volume`), `eligible`. `eligible` is true only for `eligible`. Rows are sorted by volume, highest first, with null last and ties in plan order. There is no cap. `towns` and every `town/` page go.
- D15 `head_terms` input. `SKILL.md` adds the optional input `head_terms` (`type: object`, offering slug to term), valid only with `office`. Dispatch: `head_terms` without `office` is `HALT: MISSING_INPUT: office`. `targeted/select-office.md` writes `inputs.head_terms` verbatim to `<run>/head-terms.yaml` (the Run Rules line lists it beside `groups.yaml` and the log). It copies every file of `<deliverable_dir>/answers/` into `<run>/answers/` without overwriting, so each saved task is reused at $0. Without this copy, a targeted run would pay for keyword-ideas again, which criterion 7 rules out. The copy runs on every targeted run, because a rerun already reuses saved answers. `plan-keywords.ts` gains `--head-terms <file>`, refused with a usage exit 2 without `--office`. Unknown slugs and blank terms exit 1 with `ENTRIES_INVALID: <file>: head_terms.<slug>: ...`. The plan gains `head_terms: [{slug, term}]` in file order, `[]` by default, beside `offices`.
- D16 Pinned build (`buildPhrases`). For each `plan.head_terms` entry, at the planned office: `head_term` = the pinned term, `volume` = `groupVolume` at that office's code, `unsure` = `[unknown_volume]` when null else `[]`, `city_phrase` = (term equals the city phrase), `pinned: true`. `grouped_volume` and `terms` are computed without it, and the `city/<city>/<slug>` page query is the pinned term. No volume task, no paid call.
- D17 Targeted merge (`mergeOffice`, no new flag). The run's `phrases.yaml` marks `pinned: true` on exactly the services that `plan.head_terms` names (D16). So "the run plan has `head_terms`" is read from the entries file and the merge keeps its two inputs.
  - Pinned mode (the entries office has pinned services): the base file is kept. In that office, only each pinned service's `head_term`, `volume`, `unsure`, `pinned`, `city_phrase` and its `city/<city>/<slug>` page query change. `grouped_volume`, `terms`, service order, geo rows, other offices, office order, homepage and hubs stay as in base.
  - Replace mode (no pinned service in entries): the office entry, its geo rows and its `city/<city>` and `city/<city>/*` pages are spliced from entries. Every base service marked `pinned` keeps its base object and its base page query.
  - Both modes: offices keep base order. Stdout prints `office total: <office> <sum of known grouped_volume>` per office, plus the existing `hub not recomputed` lines. Entries whose geo rows name another office are refused (`ENTRIES_INVALID`) like other offices are.
- D18 Docs updated in place (one line each, see the Docs line in the checklist). The skill keeps its routes, scripts and subroutines (design: no new script, route or subroutine).
- D19 Recording. `capture-phrases.ts` stays unchanged. Each case is re-recorded once from a clean committed worktree after waves 1-2 land, in the order Buffalo, national, e-commerce. Saved answers are seeded, so the keyword-ideas answers and the Buffalo region answer are reused at $0. The new paid calls are only Buffalo's 3 per-office volume tasks (city phrases, about $0.27, 3 requests) and 24 geo tasks in 3 files (10/10/4, about $2.16, 24 requests). National and e-commerce expect no new paid call.
- D20 Tests. The spine stage 2 is rewritten where its old rules no longer hold. The old town case becomes c4, the old local within-bucket case moves to the national route as c8, the old local all-null case becomes the hand-written c1 cases, and the old merge case is updated to replace mode. New criterion cases are tagged `[kig-cN]` in their titles, so `-t 'kig-cN]'` selects them. Hand-written cases run the real CLIs (`plan-keywords.ts` on the Buffalo records, then `check-groups.ts`/`build-phrases.ts`) over hand-written `candidates.yaml`, `groups.yaml` and one `search-volume-hand-<code>.json` per code. That answer set holds a row for every candidate, city phrase, region phrase and the main term at every office, area and geo code.

Brief/design conflicts: none found. Design "When the run plan has `head_terms`" is implemented by D17 through the entries file's `pinned` marks. The values are the same by construction (D16), so this is not a conflict.

Open limitations (kept, not solved here):
- L1 The read cap is only stored and shared here. Its effect (which 10 services are read) is competition-read-skill's. On the fixtures, national has 5 and e-commerce 6 offerings, so "the cap of 10 holds" is shown as one shared settings value plus the grouped-volume order the cap slices.
- L2 Grouped volume counts Google Ads close variants once only when all five fields match. Variants that differ in any field still count twice (read-scope Facts round 3 limit).
- L3 A pinned page query changes only when the pinned office is its city's page owner (first office in that city). On Buffalo each office has its own city.

## Interfaces

- `groups.yaml`: `{assignments: {slug: [term]}, unfit: [{term, reason}], provider?: {slug: [term]}}`, where `provider` is required on local and refused elsewhere.
- `plan.yaml`: `route, area, main_term, offerings, offices[{office, read_place, ads_location_code, uule?, city_phrases[{slug, term}]}], regions, refused_regions, geo_areas[{office, area, ads_location_code|null, location_type|null}], head_terms[{slug, term}]`.
- `<run>/geo-volume-tasks-<n>.json`: `[{keywords: [main_term], location_code, language_code}]`, at most `geo_tasks_per_call` tasks each.
- `phrases.yaml`: `area, offices[{office, read_place, uule?, services[{service, head_term, volume, grouped_volume, city_phrase, pinned, unsure[city_only|unknown_volume], terms}]}], homepage{term, region}, geo_areas[{office, area, ads_location_code, location_type, volume, eligible, reason}], pages[{page, queries}]`.
- `plan-keywords.ts ... [--office <name>] [--head-terms <file>]`; `cut-ideas.ts` prints `candidates: N`, `volume tasks: N`, then one `bun run integration dataforseo search-volume ...geo-volume-tasks-<n>.json...` line per geo file; `merge-office.ts` prints `merged <office>`, `office total: ...` lines, `hub not recomputed: ...` lines.

## Checklist (waves)

Wave 1 (two units, disjoint paths, no shared test resource):

- U1 Scripts and settings. Owns `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`, `plan-keywords.ts`, `cut-ideas.ts`, `check-groups.ts` (header comment only if its output changes), `build-phrases.ts` (header comment), `merge-office.ts`, `data/settings.yaml`. D1-D17 code. Needs nothing first. Shared test resource: none (hand-written cases and saved answers only).
- U2 Agent and human docs. Owns `.claude/skills/arch-research-keywords/SKILL.md` (description: geo-area volumes instead of town pages; `head_terms` input; produces line; Run Rules writable files; Dispatch halt), `subroutines/mapping/group-terms.md` (provider map rule and example; "Add no term and no key" stays), `subroutines/discovery/keyword-volume.md` (run each printed geo line from the project root, log each cost line), `subroutines/output/write-phrases.md` (stdout line kinds: `unresolved geo area:`), `subroutines/targeted/select-office.md` (head-terms file, answers copy, `--head-terms`), `subroutines/targeted/apply-change.md` (pinned and replace modes, `office total` lines), `subroutines/prep/local-offerings.md` (Purpose: geo areas, not towns), `.claude/workspaces/website/blueprints/local-business-website.md` line 765 (output: geo-area volumes, no town phrases), `.claude/hooks/tests/fixtures/ia-spine/README.md` stage 2 (geo areas; North Buffalo logged as an unresolved geo area). Needs nothing first. Shared test resource: none.
- Docs line: affected docs are exactly the U2 list. `orchestrator/domain-routing.md`, `skill-dependencies.yaml`, the national and e-commerce blueprint lines ("no town phrases") and `context-loading-coverage.md` (`no_libraries`) stay correct unchanged. Rerun `bun run hooks:verify-libraries` if a subroutine starts naming a library.

Wave 2 (one unit, after U1 and U2):

- U3 Re-record and replay. Owns `.claude/hooks/tests/fixtures/ia-spine/phrases/{buffalo,national,ecommerce}/**`. Shared test resources: the operator DataForSEO account (grants[0]) and the recorded skill run grant (grants[1]). Needs U1 and U2 landed and committed (the driver archives committed HEAD). Runs `bun --env-file=<framework>/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case <case>` per case, writing a count line before each launch. Each fixture commit carries one `Test-Change:` trailer line per touched fixture path.

The run is not serial-solo (wave 1 holds two units).

## Grants and count lines

- grants[0] DataForSEO: bound $5.00 and 80 paid-endpoint requests for the leaf. Prior use from readiness HP1 (2026-11-16): $0.18, 2 requests. This planning pass made no DataForSEO call. Expected leaf total after U3: about $2.61, 29 requests.
- grants[1] recorded skill test runs: bound 6. Prior use: 0 (no earlier leaf artifact records a launch). This pass made no launch. Expected 3, with at most 3 retries.
- Credentials: the design names `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD`. `akrogon status keyword-intent-geo` printed no `Missing:` line (2026-11-16), so there is no blocker.

## Criteria, observations and tests

Spine command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`. Each criterion runs through `akrogon run-check --name kig-cN -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'kig-cN]'`. Size: seconds per case, about 1-3 minutes for the whole file. Rerun trigger for every recorded-run case: a change to `arch-research-keywords` `SKILL.md`, subroutines, `data/settings.yaml`, `plan-keywords.ts`, `cut-ideas.ts`, the case business folder, the saved location lists, the skill model pin, or the DataForSEO `keyword-ideas`/`search-volume`/`locations` contracts. The model-facing inputs are the skill text plus `plan.yaml` and `candidates.yaml`, and the recording is `phrases/<case>/`. Its real consumers are the spine stage 2 cases (replay checks that the plan and candidates are current), and the competition-read-skill branch after its rebase. Restart boundary: per case, seeded `phrases/<case>/answers/`. A failed capture saves its answers there.

### c1 Head terms seek a provider (Buffalo recording plus hand-written)

- Boundary: `plan-keywords.ts` → `cut-ideas.ts` → `check-groups.ts` → `build-phrases.ts` on the recorded Buffalo run, and the same CLIs on hand-written groups/answers.
- Before: head term = top-volume group term, with the record-phrase bucket override. After: head ∈ `provider[slug]` ∪ {office city phrase}, the city named at most once, and the hand rules hold.
- Product failure caught: an informational top term ("flea bites") becomes the read phrase, or a city phrase loses a tie it should lose.
- Tests: "Buffalo recording: every head term is a provider term or the office city phrase ... [kig-c1]"; "hand-written groups: ties, all-null fallbacks, provider-only candidates and unsure flags ... [kig-c1]"; "a record phrase naming the office city is its own city phrase [kig-c1]"; "check-groups refuses a provider term outside its own group [kig-c1]".
- Conditions:
  - Tie goes to the term without the city. Decision D3, case `ants`: 'ant exterminator' 50 vs 'ant control buffalo' 50. A `compareText` tie-break would pick the city phrase.
  - All null with the record unmarked gives the first provider term in list order (D3, `bees`). The provider list is ['bee removal service', 'bee exterminator'], and an alphabetical pick would choose 'bee exterminator'.
  - All null with the record marked gives the record (D3, `wasps`). The record is second in the list.
  - All null with no provider gives the city phrase with `city_only`+`unknown_volume` (D3/D4, `ticks`).
  - The bucket override is dropped (D3, `mice`): provider 90 beats the marked record at 70.
  - Only provider terms compete (D3, `fleas`): 'flea bites' 1000 is in the group but unmarked.
  - The city phrase wins on volume with `city_phrase: true` and no `city_only` (D3/D4, `cockroaches`).
  - No double city (D2, modified records with "Bed Bug Exterminator Buffalo").
  - A marked term must sit in its own group (D1, a provider term moved to another slug's group).
- Red at planning: see "Red evidence".

### c2 Service and office order by grouped volume

- Boundary: `build-phrases.ts` on the Buffalo recording and on hand-written answers.
- Before: services in record order, offices in GBP order. After: D6/D7 order, `offices[0]` = highest total.
- Product failure caught: competition-read reads the wrong 10 services or treats a small office as the main one.
- Tests: "Buffalo recording: services by grouped volume, offices by total ... [kig-c2]" (also recomputes each `grouped_volume` from the saved rows); "hand-written volumes: null after known, ties in record order, main office by total [kig-c2]".
- Conditions:
  - Null after known 0. D6, case `fleas` with a known 0 sits before the null services. A null-as-0 sort would put `ants` and `bed-bugs` ahead of it.
  - Ties in record order (D6, `mice` before `mosquitoes` at 50). A head-term alphabetical tie-break would flip them.
  - Main office by total (D7: Sanborn total 1200 > Buffalo 190 > Niagara 0, against GBP order).

### c3 Close variants count once

- Boundary: `build-phrases.ts` on hand-written answers.
- Before: no `grouped_volume`. After: a group of two terms with equal five fields counts once, and any one differing field counts both.
- Product failure caught: Ads close variants inflate a service's rank (Buffalo bed bugs 4980 vs 1630).
- Test: "hand-written groups: close variants count once, any differing field counts both [kig-c3]". The cases are `rats` (identical, 100) and `rodents`/`flies`/`mosquitoes`/`bed-bugs`, which differ in monthly series, CPC, low bid and high bid respectively (200), at all three offices.
- Condition: each of the five fields is in the identity (D5). Dropping any one field from the comparison turns its case to 100.

### c4 Geo areas replace towns

- Boundary: `plan-keywords.ts` (Ads list resolve) and `build-phrases.ts`, on the recording and on hand-written geo volumes.
- Before: `towns` read through SERP-list `uule`, plus `town/` pages. After: every row is in `geo_areas` with code/type, or has a null code and is logged. Eligibility and order follow D14. No town phrase or page.
- Product failure caught: a neighbourhood or a 10-search town gets a geo page, or a row silently disappears.
- Tests: "Buffalo recording: every geo-areas row in geo_areas with its Ads code and type or logged unresolved ... [kig-c4]"; "hand-written geo volumes: neighborhood, below 20 and null are not eligible, eligible rows by volume then record order [kig-c4]".
- Conditions:
  - Kaisertown is ineligible even at 500 (D14 reason order).
  - 20 is eligible and 10 is not (D14 `>=`).
  - Ties in plan order across offices: Williamsville (Buffalo office) before Lewiston (Niagara office) at 50, against alphabetical order.
  - North Buffalo appears with `no_ads_code` and in stdout.

### c5 Geo tasks in capped files, one printed command each, recorded answers from them

- Boundary: `cut-ideas.ts` output files and stdout, the DataForSEO saved-answer fingerprint, and `build-phrases.ts`.
- Before: no geo files. After: each file holds at most `geo_tasks_per_call` tasks, there is one printed command per file, and every geo task has its fingerprinted answer in the recording. Deleting one answer gives `ANSWER_MISSING` naming `geo-volume-tasks-2.json`.
- Product failure caught: one oversized call passes the $1.00 cap, an unrun file leaves geo volumes missing, or a halt names no file to rerun.
- Test: "Buffalo geo tasks: capped files, one printed command each, recorded answers from them, a missing answer names its file [kig-c5]".
- Conditions:
  - Chunking follows the setting: 24 codes give 3 files of at most 10, so one 24-task file fails.
  - Unique codes: the integration refuses a duplicate task.
  - The file named in the halt comes from the same helper (D13): deleting a task's answer from file 2 must name file 2.

### c6 Office home read pages

- Boundary: `build-phrases.ts` on the recording.
- After: one `city/<city>` page per office city with the homepage term. The main office's `city/<city>` query equals `home`'s.
- Product failure caught: an office without a home read.
- Test: "Buffalo recording: one city/<city> home read page per office city, the main office shares the home read [kig-c6]".

### c7 Pinned head term through the targeted route

- Boundary:
  - `plan-keywords.ts --office --head-terms`, then `cut-ideas.ts` on seeded base answers.
  - The real `keyword-ideas` and `search-volume` integration commands, run in-process with a fetch stub that records every call.
  - `check-groups.ts`, `build-phrases.ts`, and `merge-office.ts` into a copy of the base `phrases.yaml`, then a second targeted run without `head_terms` merged again.
- Before: no `head_terms`. After:
  - Only the pinned services' head term and `city/<city>/<slug>` query change at that office, one with a saved volume and one with null + `unknown_volume`.
  - Zero fetch calls, and the new manifests have spent 0.
  - Services order, `grouped_volume`, other offices, office order, geo rows and hubs are equal to base.
  - The second merge keeps both pinned services and their page queries.
  - `--head-terms` without `--office` gives exit 2, and an unknown slug gives exit 1.
- Product failure caught: an accepted title suggestion reshuffles the office, costs money, or is lost on the next targeted run.
- Tests: "targeted head_terms: only the pinned services change, at $0, and a later targeted merge keeps them [kig-c7]"; "the targeted merge without pinned services replaces only the named office entries and keeps office order [kig-c7]" (updated old merge case).
- Conditions:
  - Pinned terms never join a task (D12): assert they appear in no volume or geo task file.
  - The seeded answers make every planned task a reuse (D15): a stub call fails the test.
  - Pinned mode leaves grouped volume and order untouched (D17).
  - Replace mode keeps base pinned services (D17).
  - Office order is never changed by a merge, and totals are logged (D7/D17).

### c8 National and e-commerce keep the existing rule

- Boundary: replay of the recorded national and e-commerce runs, plus `check-groups.ts` with a provider key.
- After:
  - No `provider` key, every office has `city_phrases: []`, and `head_terms: []`.
  - Each head term equals the old rule recomputed from the saved answers (a test-local copy of the base `headTerm`).
  - Services follow grouped-volume order, and `geo_areas` is `[]`.
  - A provider map off the local route is refused.
  - A record phrase within one Ads bucket of the top term still wins with `unknown_volume`.
- Product failure caught: the local intent rule leaks into national/e-commerce routes.
- Tests: "<case>: no provider map or city phrase, head terms follow the existing rule, ... [kig-c8]" (national, ecommerce); "national: a record phrase within one Ads bucket of the top term still wins ... [kig-c8]".
- Cap of 10: shown by c9's single `read_services_per_office: 10` (L1).

### c9 Settings

- Boundary: `data/settings.yaml` and the tracked tree under `.claude/`.
- After: the settings key set is exactly the expected one, holding `read_services_per_office` 10, `geo_min_volume` 20 and `geo_tasks_per_call`, each with a non-blank source. `git grep` finds no live file naming the two old keys.
- Test: "settings: read_services_per_office 10, geo_min_volume 20 and geo_tasks_per_call ... [kig-c9]". The test builds the old key names from parts, so the test file itself never names them. The test runs `git grep -n -e <old1> -e <old2> -- .claude` and expects exit 1. The old recorded transcripts name the keys until U3 replaces them.

### c10 Phrases stage passes

- Command: `akrogon run-check --name kig-c10 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`. The whole file covers stage 1 and stage 2, including the unchanged homepage, national, market, e-commerce, blueprint and targeted-folder cases.
- Size: minutes. Rerun trigger: any recording or script change above.

## Red evidence

Tests are in `.claude/hooks/tests/ia-spine.test.ts` stage 2, committed as `184f81cf39` on `keyword-intent-geo` before any product code, with one `Test-Change:` trailer line. Each run was at base `69d408c764` plus the test file only, through `akrogon run-check`. The logs are kept under `implementation/check-kig-cN-*.log`. Setup came first: the worktree had no `node_modules`, so the configured `setup` (`bun install --frozen-lockfile --backend=copyfile`) was run under the install lock. `hooks:typecheck` passes on the test file, and `biome lint` reports no errors, only warnings of the kinds the file already had.

| Label | Result | Red reason (first assertion) |
|---|---|---|
| kig-c1 | 0 pass, 4 fail | recording: `local groups carry a provider map`, received undefined. Hand: buffalo-ny `ants` gives the old head/fields (the tie, fallback and unsure cases are missing). Record naming the city: `city_phrases` missing. check-groups: the outside-group provider term is accepted (exit 0, expected 1). |
| kig-c2 | 0 pass, 2 fail | recording: `buffalo-ny/ants grouped volume` expected 660 (computed independently from saved rows), received undefined. Hand: office order is buffalo, niagara, sanborn, expected sanborn first. |
| kig-c3 | 0 pass, 1 fail | `buffalo-ny: all five fields equal` expected 100, received undefined. |
| kig-c4 | 0 pass, 2 fail | recording: `plan.geo_areas` expected 25 rows, received undefined. Hand: `phrases.geo_areas` undefined. |
| kig-c5 | 0 pass, 1 fail | `geo_tasks_per_call` missing from settings (no geo files, no commands). |
| kig-c6 | 0 pass, 1 fail | `city/<city>` pages expected 3, received 0. |
| kig-c7 | 0 pass, 2 fail | `--head-terms` unknown option (usage exit 2 where an unknown slug must exit 1). Replace-mode merge: `phrases.geo_areas` undefined. |
| kig-c8 | 0 pass, 3 fail | national/e-commerce: `plan.head_terms` expected [], received undefined. Bucket case: `unsure` missing (old `unknown_volume: true`). |
| kig-c9 | 0 pass, 1 fail | `read_services_per_office` missing from settings. |
| kig-c10 | 22 pass, 19 fail | the 17 tagged cases above, plus the untagged national (criterion 5) and e-commerce (criterion 6) replays, which read the new `geo_areas`/`city_phrases` fields. Stage 1 and the homepage, several-countries, market, blueprint and targeted-folder cases pass. |

Condition cases: at planning every condition case is red against base, because base has none of D1-D17 (no provider map, no city phrase, no grouped volume, no geo rows, no `head_terms`). The decision-violation reds (one temporary mutation per condition, as named under each criterion's Conditions, such as tie-break by `compareText`, null sorted as 0, one field dropped from the identity, alphabetical geo ties, `>` instead of `>=`, a 24-task file, a pinned term added to a task, a merge that recomputes grouped volume) need the D-code to mutate, and there is none until U1 lands. Gap kept: U1 runs each named mutation against its code before its commit and records the red line per condition in `implementation/report.md` beside the criterion.

Expected after U1/U2 and before U3: the recording cases of c1, c2, c4, c5, c6, c7, c8 and c10 stay red, because `replayCase` finds the recorded plan and candidates stale ("recorded plan is current") and the recorded groups have no `provider`. c9 stays red on the three recorded `transcript-child.jsonl` files. The hand-written and plan-only cases (the c1 hand, city-record and check-groups cases, the c2 hand case, c3, and the c4 hand case) can go green on U1 alone. Both c7 cases start from the Buffalo replay, so they wait for U3. All criteria go green after U3.

## Implementation notes (2026-11-16)

- N1 (refines D12, D15): a per-office `volume-tasks.json` task depends only on that code's ideas rows, the plan's record phrases and that office's own city phrases, in the order omitted record phrases then city phrases. The area task depends only on the area rows and region phrases. A targeted one-office plan then reproduces the base run's task fingerprints, and `runPaidBatch` reuses the copied answers at $0 (c7). Geo tasks are fingerprinted per task, so a different file split still reuses them.
- N2 (refines D11): `uule` stays on plan offices (office reads need it). Only the town `uule` goes, and with it the SERP-list lookup for geo rows.
- N3 (refines D4, D17): the targeted run marks `pinned: true` only on services named in `plan.head_terms`. Every other service, on every route, writes `pinned: false`.

## Replan (2026-11-16, check.fix round 1)

The brief and design were amended at 17:38, after the reviewed implementation. The amendments are read-scope F10a-F10e/J1-J6 and data-format FS2/FS3/G2/G3/G8. review-B.md hands A three items: H1 drops geo lookups, H2 adds the search_volume-only c3 pair, and H3 adds the new output contract. This section binds where it conflicts with anything above.

It supersedes the following:
- D10's geo settings.
- D11-D14 entirely.
- D15-D17's `plan.head_terms` and pinned-detection parts.
- D19's spend and counts.
- D20's c4, c5, c7 and c9 parts.
- N3.
- The Interfaces block.
- The c4, c5, c7 and c9 sections.
- Units U1-U3.

Every other decision stands, with `slug` read as `service` (E3).

### Decisions

- E1 Settings (F10c, J5). Remove `geo_min_volume` and `geo_tasks_per_call`. The settings file is strict (E8).
- E2 Geo rows (F10a, J1, J2, design "Geo rows" and `officeTowns`).
  - `officeTowns` keeps its row parsing: the USPS code and parentheses are stripped. It returns `{office, area}` per row, with no Ads or SERP lookup.
  - `geoAreaTexts` scans lines in file order and takes a table row (not a header or separator) or a bullet wherever each appears. A mixed table-and-bullet file keeps its order.
  - `plan.yaml` and `phrases.yaml` `geo_areas` are `[{office, area}]`, and phrases copies the plan order.
  - Removed:
    - the geo task files and `geoTaskFiles`;
    - the printed geo command;
    - the geo file name in `ANSWER_MISSING`;
    - the `unresolved geo area:` line;
    - `GEO_REASONS`;
    - eligibility and volume sort.
  - `cut-ideas.ts` prints only `candidates: N` and `volume tasks: N`.
- E3 Keys (G2).
  - `plan.yaml` `offerings[].slug` becomes `offerings[].service`.
  - `offices[].city_phrases` becomes `[{service, term}]`.
  - The `service/<x>` hub page uses that value.
  - `groups.yaml` keeps its shape: its map keys are service values, and no key is named `slug`.
  - No `plan.yaml` or `phrases.yaml` holds a `slug` key.
- E4 `overrides.yaml` (FS2, design "overrides.yaml").
  - Shape: `{pins: {<service>: {<office>: <term>}}}`. The top level is strict, and the inner maps are keyed by data.
  - `plan-keywords.ts` gains optional `--overrides <file>`, which needs `--route local` (exit 2 otherwise). An absent file means no pins.
  - `--head-terms <file>` needs `--office` and `--overrides` (exit 2 otherwise).
  - Order of work, with every check before any write:
    1. Build the plan.
    2. Read overrides.
    3. Read head terms. `ENTRIES_INVALID` for a service that is not a plan offering or a blank term.
    4. Merge head terms into the pins at `--office`. An existing service+office entry is replaced in place. A new service is appended, and a new office under an existing service is appended.
    5. Check every merged pin: `OVERRIDE_STALE: <file>: pins.<service>: not a plan offering`, or `pins.<service>.<office>: not an office in facts/gbp-profiles.yaml`. Every GBP profile counts, not only planned offices.
    6. Set `plan.pins = [{service, office, term}]` for the planned offices, in overrides order.
    7. Write `overrides.yaml` (only with `--head-terms`, creating its folder), then `plan.yaml`, then `ideas-tasks.json`.
  - Exit 1 leaves both files byte-equal.
  - `plan.head_terms` is gone.
- E5 Pinned build. Per office, a `plan.pins` entry at that office gives:
  - `head_term` = the pin term;
  - `volume` = the saved answer at the office code, or null with `unsure: [unknown_volume]`;
  - `pinned: true` and `city_phrase` = (term equals the city phrase).

  A pin joins no task and never changes `grouped_volume` or the hub. Pins at every planned office apply on full and targeted runs.
- E6 Per-term volume (G3). `terms` is `[{term, volume}]`, where `volume` is the saved answer at that office code. It is null when no row exists, and a saved 0 stays 0. The existing sort holds: volume descending, null last, then text.
- E7 Merge (FS2, brief "merge-office.ts writes only phrases.yaml").
  - `merge-office.ts --phrases --office --entries [--head-terms <file>]`.
  - With the flag, for each named service (`ENTRIES_INVALID` when the entries office lacks it), only these change from the entries: `head_term`, `volume`, `unsure`, `pinned`, `city_phrase` and its `city/<city>/<service>` query. Everything else comes from base.
  - Without the flag, replace mode: the office entry, its `geo_areas` rows and its `city/<city>` and `city/<city>/*` pages come from the entries.
  - The base-pin carry is dropped. The run reads pins from `overrides.yaml`, so its entries already hold them, and a pin the operator deleted by hand is not resurrected.
  - Office order and the `office total:` and `hub not recomputed:` lines are unchanged.
- E8 Strict keys (FS3, G8).
  - `object` refuses an undeclared key through its `bad` callback, with detail `unknown key; allowed <keys>`. `openObject` ignores extras and is used at every `ANSWER_SHAPE` level (answer, task, data, `ROW_SHAPE`, `MONTHLY_SHAPE`).
  - `fieldInvalid(file)` appends `; rerun keyword research`.
  - `checkGroups` takes the groups file path. Its shape errors read `GROUPS_INVALID: <file>: <where>: <detail>; rerun keyword research`, and its placement errors keep today's text.
  - Merge entries stay `ENTRIES_INVALID`.
  - No version field is added.
- E9 Docs (D18 list, updated):
  - `SKILL.md`:
    - description: geo areas without volume;
    - `head_terms` input text: service to term;
    - produces line;
    - Run Rules: "never edit by hand" names `overrides.yaml` as the one exception.
  - `prep/local-offerings.md`: passes `--overrides <deliverable_dir>/overrides.yaml`, and its Purpose drops the Ads resolve.
  - `targeted/select-office.md`: passes the same base path, never the run folder, plus `--head-terms` when the request supplies `head_terms`.
  - `targeted/apply-change.md`: adds `--head-terms <run>/head-terms.yaml` when the request supplied `head_terms`, and uses replace mode otherwise.
  - `discovery/keyword-volume.md`: drops the geo files and step 7.
  - `output/write-phrases.md`: drops the unresolved geo line.
  - `mapping/group-terms.md`: says "service" for "slug".
  - README stage 2: geo rows without lookup, no geo answers, and North Buffalo as a plain row.
  - Local blueprint lines 346, 754 and 765: "geo areas", with no volumes.
- E10 Recording.
  - The README re-record trigger (SKILL.md, subroutines, settings, `plan-keywords.ts`, `cut-ideas.ts`) fires for all three cases. The new `plan.yaml` shape (E3, E4) would also fail the national and e-commerce replay checks. So all three are re-recorded: grants[1] goes from 3 used to 6 of 6, with no retry left.
  - DataForSEO: every planned task's answer is already saved, so the expected spend is $0.
  - A runs the three captures itself, in the foreground, per the lesson "background wait fails the leaf".
  - Before the first paid launch, A dry-runs the replay steps on the old recorded groups through the new scripts, per the lesson "paid recording fixture dry run".
  - A failed capture is not retried. It ends the pass with the failed stop.

### Units

- Wave 1, two workers with disjoint paths and no shared test resource, both after A's test commits:
  - R1 scripts and settings. Owns `scripts/*.ts` and `data/settings.yaml` (E1-E8).
  - R2 docs. Owns the E9 list.
- Wave 2: R3, A's re-record of buffalo, national and ecommerce (E10). It owns `.claude/hooks/tests/fixtures/ia-spine/phrases/{buffalo,national,ecommerce}/**`.

### Proof mapping changes

Commands are unchanged: `akrogon run-check --name kig-cN -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'kig-cN]'`, and the whole file for c10. Each test change below is a check.fix exception named by review-B.md.

- Types and helpers: `slug` becomes `service`, and `head_terms` becomes `pins`. These are expectation corrections against the brief Keys line.
- c3: the `fleas` pair (`flea bites` 1000, `flea exterminator` 20) shares monthly series, CPC and bids and differs only in volume, so the grouped volume is 1020 (H2). `ticks` stays all-null for c1. Break: drop `search_volume` from the identity.
- c4: the Buffalo case is rewritten.
  - Every row is `{office, area}` in file order, and no row holds the five removed keys.
  - No `geo-volume-tasks` file is written. Cut stdout is the two count lines.
  - Removing a city-phrase answer gives `ANSWER_MISSING` naming `volume-tasks.json`.
  - No `unresolved geo area:` line appears. No town phrase or page remains.

  The hand-written geo-volume case is replaced by a mixed `geo-areas.md` (table rows between bullets) that keeps file order. Break: today's `geoAreaTexts` lists table cells first.
- c5: removed (criterion 5 "Removed"). Its absence checks live in c4.
- c7: rewritten on one persistent base deliverable folder (B F1's scenario).
  - Targeted with `head_terms` writes `overrides.yaml` and keeps a hand-written entry at another office. Only the pinned services and page queries change. There are no calls and $0 spend.
  - A following targeted run without `head_terms`, merged without the flag, keeps the pins. So does a following full run.
  - With pins at two offices, a targeted change at one keeps both.
  - A failing `--head-terms` call leaves `overrides.yaml` and `plan.yaml` byte-equal.
  - A stale service or office halts `OVERRIDE_STALE`.
  - The replace-mode merge case is updated (E7, no base-pin carry).
- c9: the settings key set without the geo keys. `git grep` for all four retired names under `.claude` exits 1.
- c11 (new):
  - One unknown key in each of `plan.yaml` (cut-ideas), `candidates.yaml` and `groups.yaml` (check-groups, `GROUPS_INVALID`), `phrases.yaml` (merge-office), `overrides.yaml` (plan-keywords) and settings is refused. The settings case calls `readSettings(file)`, because no CLI takes a settings path. Each refusal names the file and "rerun keyword research".
  - Recorded answers with added vendor keys at answer, task, data and row level still build.
  - An old-shape `phrases.yaml` (string `terms`, `unknown_volume` bool) is refused with the same hint.
- c12 (new):
  - Buffalo `terms[].volume` equals the saved answer at the office code.
  - In a hand-written run, a term with no row is null and a saved 0 is 0.
  - No `slug` key appears at any depth of the Buffalo `plan.yaml` or `phrases.yaml`.

Conditions checked against E4: every check runs before either write (case: an unknown head-term service with a pre-existing `overrides.yaml` and `plan.yaml`, byte-compared). Pins come from the file, not the run folder (case: the second targeted run reuses the same run folder and passes no `--head-terms`).

### Red at planning (replan, 2026-11-16)

The leaf moved check.fix -> failed ("contract amended; replan") -> plan.synthesis at 16:48Z. Test commits landed before any product change: 0d1e70d4e4 and 5cd4337392 (kig-c7 later-run comparison narrowed to pin fields, because criterion 7 says "keep the pinned term").

- Planned tests on the old product: `check r1-red-stage2: 1 implementation/check-r1-red-stage2-1794848129945-3852377.log`. 18 of 27 stage 2 cases were red.
  - c1-c4, c8, c11 and c12 were red on the `slug` key, the geo `ANSWER_MISSING` and `version`/unknown keys accepted.
  - c7 was red on `Unknown option '--overrides'`.
  - c9 was red on `geo_min_volume`.
- c3 break (H2): drop `search_volume` from the identity. `check r-c3-break: 1 implementation/check-r-c3-break-1794848729529-3881656.log`, "buffalo-ny: search volume differs, Expected 1020, Received 1000". Green unbroken in `check r-lane-green: 0 implementation/check-r-lane-green-1794848729259-3880992.log`.
- E4 condition "every check before either write": a temporary edit writes `overrides.yaml` before the stale check. `check plan-e4-checks-before-writes: 1 implementation/check-plan-e4-checks-before-writes-1794848842403-3887703.log` fails at `pins.termites`, because `overrides.yaml` changed. The edit was discarded.
- E4 condition "pins come from the file, not the run folder": a temporary edit reads no pins without `--head-terms`. `check plan-e4-pins-from-file: 1 implementation/check-plan-e4-pins-from-file-1794848842742-3887982.log` fails on the second targeted run. The edit was discarded.
- Already on the branch from this pass, ahead of implement:
  - R1 scripts 59ed03ba4a and R2 docs 960cc2d229 (worker briefs `implementation/brief-r1.md` and `brief-r2.md`);
  - removal of the 24 old geo answers and 6 geo manifests from the Buffalo recording, 90898eb477.
- Free dry run with the new `plan.yaml` and `candidates.yaml` written over the recordings, uncommitted and then restored: `check r3-dryrun: 1 implementation/check-r3-dryrun-1794848794144-3883926.log`, 42 pass and 1 fail. The only red is kig-c9 on the three old `session/transcript-child.jsonl` files, which the re-record replaces.
- Left for implement: R3, the re-record of buffalo, national and ecommerce (E10, grants[1] 3 -> 6), then c1-c12, the whole file and `akrogon verify`.

## Implementation notes

- 2026-11-16 (check.fix round 2, merge red af839ab1): the SKILL.md input `head_terms` stays an inline mapping (design.md:371, brief line 19). It is catalogued in `KNOWN_OBJECT_INPUT_DEFECTS` of `.claude/hooks/tests/validate-handoff-schema.test.ts` as approved object-input debt, not retyped to a path. Check: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'live manifests carry no unlisted type: object inputs'`.
