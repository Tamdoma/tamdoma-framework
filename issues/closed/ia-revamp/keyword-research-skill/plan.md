# Plan: keyword-research-skill

Slot A, plan.synthesis, 2026-11-15. Base `8939bc9980` (both prerequisites merged: business-facts-records U1-U3 and fixes, dataforseo-keyword-commands U1-U2).

## Read first

- `brief.md`, `design.md` (this leaf)
- `docs/reference-index.md` (grounding index; see Gaps)
- `.claude/workflow/skill-shape-contract.md` (routes, `default`, subroutine rules, ten `!` page lines, leaf-executor rule)
- `.claude/skills/arch-create-ia/SKILL.md` (frontmatter and route template for an arch fork skill)
- `.claude/workflow/scripts/contracts-verify.ts:267-326, 420-610, 940-1000` (model and effort pins, route resolution, skill-dependencies freshness)
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` and `SKILL.md:77-92` (facts readers, `facts/market.yaml` shape, list paths)
- `integrations/dataforseo/commands/keyword-ideas.ts`, `search-volume.ts`, `shared.ts:140-145, 280-330, 395` (task shape, fingerprint answer file `<command>-<fp>.json`, `--max-cost`, reuse at $0)
- `integrations/tests/fixtures/dataforseo/keyword-ideas-live.json`, `search-volume-live.json` (recorded answer shapes)
- `.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/fixtures/ia-spine/README.md`, `stages.json`
- `.claude/workflow/scripts/lib/phase-capture.ts` (`captureStage`), `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts` (driver precedent), `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:61-73` (replay tests stripped from the consumer)
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` (frontmatter phases `:19-26`, `:18-25`, `:18-25`; Phase 1r bodies; Phase Index; Skill Assignments; 1r -> 2 handoffs)
- `.claude/skills/write-satellite-publish-cadence/data/cadence-defaults.json`, `.claude/skills/test-audit-technical-seo/data/cwv-thresholds.yaml` (settings-with-source precedent, `data/` folder)
- `learnings/LESSONS.md` lines 135 (one function shared by writer and checker; thin real pipeline), 195 (recorded consumer seed contract), 206 (capture child reads the replay test), 64 (hand enumerations of skills go stale)

## Gaps

- G1: `akrogon config` names no `grounding.index`. `docs/reference-index.md` is the repo's index and was used.
- G2: no records field holds the homepage region candidates the design names ("region names from the records, operator-supplied, 1-3"). D6 adds one.
- G3: no script parses `locations/<office>/geo-areas.md`. Two shapes exist: a `| Place | ... |` table (client-voice fixtures) and `- <Town>, NY (source: ...)` Facts bullets (the real Buffalo project). D9 reads both.
- G4: no records reader lists offerings. Records are free-form markdown, and list files are a sanctioned shape (`orchestrator/halt.md:206`, `services/categories.md`). D4 fixes the rule.

## Notes for review

- N1 (D6, design gap G2): region candidates go in a new optional `regions` list (1-3 names) in `facts/market.yaml`. This adds one key to business-facts-records' parser and one line to `admin-add-business-records/SKILL.md:86`. No other market rule changes.
- N2 (criterion 4 vs design S10): criterion 4 says each `geo-areas.md` town gets a phrase. Design S10 says a town with no location-list entry stops that phrase and is logged. The design wins. "North Buffalo (Buffalo)" has no entry in either list, so it is logged and gets no phrase. The test asserts that.
- N3 (brief "the chosen area is written before any read"): the area is written to `plan.yaml` by `plan-keywords.ts` before any paid call. `phrases.yaml` is written once, at the end. A partial `phrases.yaml` would look complete to its consumers.
- N4 (brief "all null or within one Ads bucket -> the record name, labelled unknown-volume"): both cases set `unknown_volume: true`, as the brief says. In the within-one-bucket case, `volume` holds the record phrase's reported volume.
- N5 (local `area`): the brief's `area` block also applies to local. For local it is the offices' state (one state) or their country (several states). It is where region volume is read, and `location_honored: true` because city reads carry `uule`.
- N6 (targeted merge): `merge-office.ts` cannot recompute multi-city hub head terms. Their sums cover other offices' term volumes, which `phrases.yaml` does not keep. The merge leaves hub pages and the homepage unchanged and prints one `hub not recomputed: <page>` line per hub page. Rerunning the whole route reuses every saved DataForSEO answer at $0. This is a real open limitation, kept.
- N7 (design S13 subroutine name): the route keeps `targeted/apply-change` for the merge step and adds `targeted/select-office` before it.

## Decisions

- D1 Skill shape. `.claude/skills/arch-research-keywords/SKILL.md` is a handoff skill: `argument-kind: handoff`, ten `inject-context.ts` page lines, `context: fork`, `allowed-tools: [Read, Write, Glob, Grep, Bash]`, `model: claude-opus-5-5`, `effort: medium`. Medium is the contracts default, so no `EFFORT_ORACLE` row is needed. Also `output-type: artifact`, `_schema_version: "3.0.2"`, `produces: phrases_path`, and inputs `business_data_path` (default `/.spec/shared/business/`), `serp_list` (default `/.spec/shared/dataforseo/locations-us.json`), `ads_list` (default `/.spec/shared/dataforseo/locations-ads-us.json`) and `office` (targeted only). Outputs are `deliverable_dir` and `log_path`. The fork runs scripts and the DataForSEO commands through Bash and does the grouping itself. Nothing dispatches another skill.
- D2 Routes and subroutines. Route entries:
  - `default`: `prep/local-offerings`, `discovery/keyword-volume`, `mapping/group-terms`, `output/write-phrases`
  - `national-brand`: `prep/national-offerings`, then the same three shared steps
  - `ecommerce`: `prep/ecommerce-offerings`, then the same three shared steps
  - `targeted`: `targeted/select-office`, `discovery/keyword-volume`, `mapping/group-terms`, `output/write-phrases`, `targeted/apply-change`

  Each `prep/*` subroutine runs `plan-keywords.ts` with its own `--route` value (`local`, `national`, `ecommerce`), so no subroutine inspects the route. The run folder is `outputs.deliverable_dir`, or `<deliverable_dir>/targeted/<office>/` when `inputs.office` is set (input-driven). Answers go to `<run folder>/answers/`.
- D3 Settings. One file, `.claude/skills/arch-research-keywords/data/settings.yaml`. Every key is `{value, source}`. Scripts load it through one parser in `keyword-research.ts`, and later phases read the same file. Keys:
  - `language_code`: `en`
  - `ideas_cap_per_area`: 300. Source: P34 recording, where rank 300 of 1,636 ideas already sits at volume 10, the Ads floor.
  - `ads_volume_buckets`: 0, 10, 20, 30, 40, 50, 70, 90, 110, 140, 170, 210, 260, 320, 390, 480, 590, 720, 880, 1000, 1300, 1600, 1900, 2400, 2900, 3600, 4400, 5400, 6600, 8100, 9900, 12100, 14800, 18100, 22200, 27100, 33100, 40500, 49500, 60500, 74000, 90500, 110000, 135000, 165000, 201000, 246000, 301000, 368000, 450000, 550000, 673000, 823000, 1000000. Source: Google Ads Keyword Planner rounding. The values up to 1900 are observed in the P34 recording.
  - `max_cost_usd_per_call`: 1.00
  - `service_search_limit_per_office`: 50, with page 1 and page 2 counted separately. Source: S18.
  - `town_search_limit_per_office`: 25. Source: S18.
  - `merge_bands`: `merge_min_shared` 3, `keep_max_shared` 1, `model_decides_shared` 2, `thin_real_competitors_below` 3. Source: E9 and S3. The thin value is A's pick: a read with fewer than 3 real competitors cannot reach the merge band.
  - `list_heavy_share`: national 0.5, ecommerce 0.5. Source: S8. The value is A's pick ("mostly listing pages"; no value given).
  - `offering_sources`: per route. local `services/`. national `services/`, `solutions/`, `industries/`. ecommerce `products/departments/`, plus the `Categories` fact key.
  - `list_files`: `categories.md`, `overview.md`. Source: `halt.md:206` and the synthetic fixtures.
  - `area_fact_keys`: `Service area`, `Ships to`.
  - `category_suffixes_stripped`: `" service"`.
  - `region_limit`: 3. Source: L-a "1-3".
- D4 Offerings (G4). An offering is `{slug, name, record_phrase, seeds}`.
  - Item file in a route source folder: name is the file's H1, slug is the file stem.
  - List file (`list_files`): each Facts bullet's text before ` (source:` is a name, and slug is the name slugified.
  - E-commerce: each department file's H1, plus each comma-separated value on its `- Categories:` bullet. Product files never seed (S8).
  - Names are de-duplicated case-insensitively, item files first.
  - `record_phrase` is the name lowercased. Industries are the exception: their record phrase is `<first solution name> for <industry>`, lowercased, and their seeds are `<each solution> for <industry>` (IA template `architecture-template-b2b.md:43` "[solution] for [industry]"). A bare industry seed ("restaurants") would fill the cap with unrelated ideas.
  - Seeds are the record phrase, plus `facts/services.yaml` aliases keyed by the offering's name or slug (case-insensitive), plus local GBP secondary categories that match the name or an alias after `category_suffixes_stripped`.
- D5 Area and offices (brief A,B,C; design correction fills).
  - Local: one office entry per `gbp-profiles.yaml` office, in file order: `{office, read_place, ads_location_code, uule}`. The code comes from the Ads list row and the `uule` from the SERP name. A place missing from either list exits `PLACE_NOT_IN_LIST`. The local area is the offices' state (one state) or the country (several states), with `location_honored: true`.
  - National and e-commerce: the area is the `facts/market.yaml` `read_place` if set. Otherwise the script reads every `- <area_fact_key>: <value>` bullet in the business folder and finds names there: State rows of the SERP list (by first segment), and country names from `Intl.DisplayNames(['en'], {type: 'region'})` over ISO alpha-2 codes. One state gives that state. Several states of one country, or a country alone, give that country. Several countries, or no match, exit `MISSING_BUSINESS_DATA: facts/market.yaml`.
  - National and e-commerce write one office entry `{office: area, read_place: <area name>, ads_location_code}` with no `uule`, and `location_honored: false`.
  - `plan-keywords.ts` writes `plan.yaml` (area first) and then `ideas-tasks.json`, both only after every check passes. A halt writes nothing.
- D6 Main term and homepage region (G2, N1).
  - Local `main_term`: the most frequent GBP primary category across offices (ties go to the first office), with `category_suffixes_stripped` removed, lowercased. "Pest control service" becomes "pest control" (E10a fence: the business-type term belongs to the homepage).
  - National and e-commerce `main_term`: the head term with the highest volume among offering head terms (ties alphabetical), and `homepage.region: null` (multi-state keeps the bare term; L-a).
  - Region candidates: `facts/market.yaml` `regions`, at most `region_limit`, local only. A candidate containing any office city name (first segment of a `read_place`, whole word, case-insensitive) is refused. It goes to `plan.refused_regions` with the city and is printed. It is never read. "Buffalo Niagara" is refused for "Buffalo".
  - Each kept region phrase `<main_term> <region lowercased>` is read for volume at the area. The highest reported volume wins `{term: phrase, region}`. No reported volume gives `{term: main_term, region: null}`.
- D7 Ideas and volume reads. `ideas-tasks.json` holds one task per distinct office `ads_location_code` (national and e-commerce: the area), with every offering seed. Seeds are split into tasks of at most 20 per area when needed.
  - `cut-ideas.ts` reads every `keyword-ideas-*.json` in the answers folder by the echoed `data` (location and seeds). A planned task with no answer exits `ANSWER_MISSING`.
  - Per area it keeps the top `ideas_cap_per_area` ideas by volume (nulls last, then alphabetical). `candidates.yaml` is the union of kept terms plus every record phrase, sorted.
  - `volume-tasks.json` holds, per office area, the record phrases its ideas omitted, plus the region phrases at the area. An empty list means no `search-volume` call.
  - Volume lookups key on `(location_code, keyword)` over every saved answer in the folder.
- D8 Grouping and head terms (brief A,B,D).
  - The model writes `groups.yaml` `{assignments: {<slug>: [term]}, unfit: [{term, reason}]}`. Every candidate appears exactly once, keys are plan offering slugs, and no term is added.
  - One function, `checkGroups` in `keyword-research.ts`, enforces this. `check-groups.ts` and `build-phrases.ts` both call it (lesson 135).
  - Head term per offering per office area: among the group's terms and the record phrase, the highest reported volume wins (ties alphabetical). The record phrase wins, with `unknown_volume: true`, when every volume is null, or when the record phrase's bucket index is at most one below the top's (N4).
  - The multi-city hub head term uses the same function on volumes summed over the distinct office areas (null counts 0). An all-zero sum counts as null.
  - `terms` is the group's terms sorted by volume at that area.
  - Unfit terms are printed by `build-phrases.ts`. The skill copies that block into its log.
- D9 Towns (G3, N2). Each office's `locations/<office>/geo-areas.md` is read as table first-column cells (header and separator rows skipped) and Facts bullets (text before ` (source:`).
  - A trailing `, XX` USPS code maps to its state through a typed 50-state-plus-DC table in the library when the office country is United States. Otherwise the office's own state is used.
  - A parenthetical is dropped. "Kaisertown (Buffalo)" becomes "Kaisertown".
  - The town resolves to `<town>,<state>,<country>` in the SERP list (S10: SERP list for the `uule` name). A town with no entry goes to `plan.unresolved_towns` with its record text and is printed.
  - A town phrase is `{office, town, read_place, uule, term: main_term}` (S7: the business-type term, never the region phrase).
- D10 `uule` (S10, P29): `w+CAIQICI` + `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_`[UTF-8 byte length] + base64(name). A name of 64 bytes or more exits `UULE_NAME_TOO_LONG`.
- D11 Output. `phrases.yaml` has exactly the brief's shape. `service` is the offering slug. Page keys:
  - `home`, with query `homepage.term`
  - local: `city/<city-slug>/<service>`, one per distinct office city (offices in one city share; E19)
  - local with more than one distinct city: `service/<service>` hubs
  - local: `town/<office>/<town-slug>`
  - national and e-commerce: `offering/<service>`

  Each page's `queries` holds its bare head term (S5). The file is written atomically (temp file plus rename).
- D12 Targeted merge. `merge-office.ts --phrases <file> --office <name> --entries <file>` replaces, in place and atomically, the office's `offices[]` entry (same position), its `towns[]`, and its pages: `city/<its city>/*` and `town/<office>/*`. Everything else stays. It refuses with exit 1 and the file unchanged when the office is not in `phrases.yaml`, or when the entries name any other office or none. It prints the `hub not recomputed` lines (N6). `plan-keywords.ts --office <name>` limits the offices and towns to that office for the `targeted/select-office` step.
- D13 Blueprints. Phase `keyword-research` (`skill: arch-research-keywords`, `checkpoint: false`, route `default` / `national-brand` / `ecommerce`) goes directly after `info-gathering-research` in all three frontmatters. No checkpoint, so `blueprint-checkpoint-cadence.test.ts` pins stay. No `outputs.business_paths` line, since the `research-route.test.ts` regex scans those. Body edits per blueprint: a Phase 1k section (input business folder and lists, `outputs.deliverable_dir` `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/`, output `phrases.yaml`), a Phase Index row, the workflow diagram line, a Skill Assignments row, and the 1r -> 1k -> 2 handoff text. The `journey-strategy-buildout` extension stays `after_phase: info-gathering-research`.
- D14 Recordings and capture (standing design recorded-output rule).
  - Driver: new `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo|national|ecommerce`, following `capture-landing-composition.ts`. It builds the consumer from committed HEAD with the replay test stripped (lesson 206), seeds the case's business folder and the two committed lists into the consumer `.spec/shared/` and the workspace state for the case's blueprint (lesson 195), and runs `captureStage` for phase `keyword-research`.
  - Launch form: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case <case>`. The values reach the runner through ambient env (`integrations/_internal/profiles.ts:56-59`). The seat never opens `.env`.
  - Saved under `phrases/<case>/`: `answers/` (saved DataForSEO answers and manifests), `run/` (`plan.yaml`, `candidates.yaml`, `groups.yaml`, `phrases.yaml`, `log.md`), `session/` (transcript, captures, handoff, result), and `meta.json` (command, source revision, UTC date, claude version, model usage, cost, DataForSEO spend from the manifests).
  - Restart boundary: a rerun of a case seeds that case's existing `answers/` into the run folder, so DataForSEO reuses every answered task at $0.
  - Replay: the spine reruns `plan-keywords.ts` and `cut-ideas.ts` and requires a parsed-equal `plan.yaml` and `candidates.yaml`. A mismatch means a model-facing input changed and the case must be re-recorded.
  - Classification: the driver is recording tooling. It writes test input and is not part of any proof command, so the leaf adds no proof machinery. B may judge this.
- D15 No new library outside the skill, except the `business-facts.ts` edits in D6 and D16.
- D16 Location rows. `business-facts.ts` gains `readLocationRows(file): LocationRow[]` (`location_name`, `location_code`, `location_type`). `readLocationNames` is derived from it, so one list reader exists (DRY).

## Interfaces

All CLIs use `util.parseArgs` strict mode and `resolveRepoPathField`. Exit 0 on success, 1 with `<script>: <CODE>: <detail>` on stderr, 2 on bad usage.

- `plan-keywords.ts --business <dir> --route local|national|ecommerce --serp-list <f> --ads-list <f> --out <dir> [--office <name>]` writes `plan.yaml` `{route, area, main_term, offerings, offices, regions, refused_regions, towns, unresolved_towns}`, then `ideas-tasks.json` `[{keywords, location_code, language_code}]`. Stdout starts with `area: <name> <code>`. For national and e-commerce, `main_term` is written as `""` and computed in `build-phrases.ts`, and `regions: []`.
- `cut-ideas.ts --plan <f> --answers <dir> --out <dir>` writes `candidates.yaml` `{terms}` and `volume-tasks.json`.
- `check-groups.ts --plan <f> --candidates <f> --groups <f>`: exit 0 prints `ok`.
- `build-phrases.ts --plan <f> --candidates <f> --groups <f> --answers <dir> --out <dir>` writes `phrases.yaml` and prints unfit, refused region and unresolved town lines.
- `merge-office.ts --phrases <f> --office <name> --entries <f>`
- DataForSEO: `bun run integration dataforseo keyword-ideas --input <run>/ideas-tasks.json --out <run>/answers --max-cost <max_cost_usd_per_call>`, and the same for `search-volume` with `volume-tasks.json` when it is non-empty.

## Units and waves

- Wave 1
  - U1 scripts. Owns `.claude/skills/arch-research-keywords/scripts/` (`keyword-research.ts`, `plan-keywords.ts`, `cut-ideas.ts`, `check-groups.ts`, `build-phrases.ts`, `merge-office.ts`), `.claude/skills/arch-research-keywords/data/settings.yaml`, `.claude/skills/admin-add-business-records/scripts/business-facts.ts` (D6 `regions`, D16 rows) and `.claude/skills/admin-add-business-records/SKILL.md:86` (`regions` line). No shared test resource. No prerequisite.
  - U2 skill docs. Owns `.claude/skills/arch-research-keywords/SKILL.md` and `subroutines/**`, regenerated `.claude/workflow/skill-dependencies.yaml` (`bun run generate:deps`), regenerated `.claude/hooks/tests/context-loading-coverage.md` (`bun .claude/hooks/tests/scan-context-loading.ts`), the arch skill row in `.claude/workflow/orchestrator.md:46`, and the line in `.claude/workflow/orchestrator/domain-routing.md:14`. It uses the U1 CLI interfaces above as written. No prerequisite.
- Wave 2
  - U3 blueprints. Owns the three website blueprint files. Needs U2 so the routes resolve for `contracts:verify`.
- Wave 3
  - U4 recordings. Owns `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts`, `phrases/{buffalo,national,ecommerce}/**` and the stage 2 section of `.claude/hooks/tests/fixtures/ia-spine/README.md`. Shared test resource: the operator DataForSEO account and the model grant. The three cases run one after another. Needs U1, U2 and U3: the capture runs the real skill through the real blueprint phase. Commits that add files under `fixtures/` after planning carry `Test-Change:` trailers.

Docs affected, one line each:
- `.claude/workflow/orchestrator.md:46`: domain table row adds `arch-research-keywords`.
- `.claude/workflow/orchestrator/domain-routing.md:14`: arch skill list adds `arch-research-keywords`.
- `.claude/skills/admin-add-business-records/SKILL.md:86`: `facts/market.yaml` shape adds `regions`.
- three website blueprint bodies (D13).
- `.claude/hooks/tests/fixtures/ia-spine/README.md`: stage 2 inputs, recordings and capture command.
- generated: `skill-dependencies.yaml`, `context-loading-coverage.md`.

## Criteria, observations and tests

Every criterion runs at the real boundary: the script CLIs as the skill calls them, on committed recordings, through `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` (seconds). The tests are in `ia-spine.test.ts`, `describe('stage 2: phrases')`. Model stage: one recorded `arch-research-keywords` run per route (D14).
- Model-facing inputs: `SKILL.md`, `subroutines/**`, `data/settings.yaml`, `plan-keywords.ts`, `cut-ideas.ts`, `keyword-research.ts`, the case business folder, both location lists, the model and effort pin, the `keyword-ideas` and `search-volume` contracts, and the recorded answers.
- Rerun trigger: any change to those inputs. The replay's plan and candidates equality catches the script and records part.
- Consumers that replay the recordings: this spine stage, and later competition-read-skill and ia-skill-revamp stages.

Planned red: `akrogon run-check --name plan-red-ia-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` prints `check plan-red-ia-spine: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/implementation/check-plan-red-ia-spine-1794776956655-4050779.log`, with 11 pass and 12 fail:
- Stage 1 Buffalo: `check-business-facts: UNKNOWN_KEY: facts/market.yaml: regions` (D6 not built).
- Every stage 2 case except the stage table: `Module not found .../arch-research-keywords/scripts/plan-keywords.ts`, `ENOENT ... phrases/buffalo/run/groups.yaml`, or `ENOENT ... arch-research-keywords/SKILL.md`.

The product does not exist yet, so the condition cases below are red because the behavior is absent. A cannot make a temporary edit that breaks a decision that is not there yet. At implement end, A shows each condition case red with one temporary violating edit (listed per condition), discards the edit, and records the output in `implementation/report.md`.

### C1 Buffalo head terms
- Boundary: the scripts on the recorded Buffalo answers and groups. State before: no `phrases.yaml`. After: 3 offices x 12 services.
- Test: `Buffalo: one head term per record service ... (criteria 1, 9)`. Checks place names in the SERP list, the `uule` from an independent derivation, the 12 service slugs, a head volume equal to the highest reported volume in the group at that office's Ads code, every phrase inside its group or record phrase, unfit terms absent from phrases and present in `run/log.md`, and every page query being a phrase. Product failure caught: a term from another service or an unfit term becomes a page, a wrong place, or a lower-volume head.
- Condition "no phrase outside a record service" (D8): `checkGroups` is shared by the writer and the checker. Violation edit at implement: `build-phrases.ts` takes the head from all candidates instead of the group. The case goes red on the `inside its group` assertion.
- Condition "recorded model inputs are current" (D14): `plan.yaml` and `candidates.yaml` equality. Violation edit: change `ideas_cap_per_area`. The case goes red on `recorded model candidates are current`.

### C2 Unknown volume
- Tests: `a service whose candidates all report null volume ...` (hand-written: the Buffalo answers copied, with the `ticks` group and record phrase set to null) and `a record name within one Ads bucket ...` (mice record phrase 70, rivals 90).
- Condition "all null -> record name": violation edit makes the head rule return the first term when all are null. Red on `toMatchObject`.
- Condition "within one bucket": violation edit compares bucket index distance `< 1`. Red.

### C3 Homepage region
- Test: `Buffalo homepage: refused office-city region ...`. Checks `main_term` "pest control", "Buffalo Niagara" refused for city "Buffalo", "Western New York" read and null giving `{term: 'pest control', region: null}`. Then the same with the run's region answer replaced by `integrations/tests/fixtures/dataforseo/search-volume-live.json`. Then a reported 50 giving the region phrase.
- Condition "refused region never read": violation edit drops the office-city check. Red on the `regions` equality.
- Condition "highest wins, none -> bare": violation edit always returns the bare term. Red on the reported-50 assertion.

### C4 Towns
- Test: `each Buffalo office town gets the homepage head term ...`. Expected towns are written out per office: 15, 4 and 5. Checks each `read_place` and `uule`, `term == main_term`, and North Buffalo in `unresolved_towns` and stdout (N2). The Niagara Falls file is a table and the other two are bullets, so both D9 shapes run on the real fixture.
- Condition "term is the business-type term, never the region phrase": violation edit uses `homepage.term`. Red only when a region wins. The traced reason it holds on Buffalo: the region is null, so this case also asserts `town.term === plan.main_term`, and the C3 reported-50 build is where a violation would show. At implement, A also confirms the violation edit turns this case red when it is combined with the reported-50 answers.

### C5 National area
- Tests: `national: the country is the one location ...` (recorded run), `national: records naming several countries halt ...` (hand-written "United States and Canada": exit 1, `MISSING_BUSINESS_DATA`, `facts/market.yaml`, empty out folder) and `national: a facts/market.yaml read_place wins ...` (hand-written `read_place: New York,United States`: area code 21167, tasks at 21167).
- Condition "area decided and written before any read; halt writes nothing" (D5): traced. `plan-keywords.ts` is the only producer of `ideas-tasks.json` and makes no network call, so the out folder must stay empty. Violation edit: write `ideas-tasks.json` before the area check. Red on `readdirSync(out)` being `[]`.
- Condition "read_place wins": violation edit puts inference first. Red on the area equality.

### C6 E-commerce
- Test: `e-commerce: phrases seeded from its categories ...`. Checks the 6 category and department slugs, no product seed (no `100`), area United States 2840 with `location_honored: false`, and no `uule`.
- Condition "products never seed": violation edit adds `sample-products/`. Red on the slug list.

### C7 Blueprints
- Test: `the keyword-research phase sits after info-gathering-research ...`. Checks the position (directly after research, before IA), the skill, the per-blueprint route, `checkpoint: false`, the route declared in `SKILL.md`, and `validateYamlFrontmatter(...).allowed` (the hook's own blueprint schema check).
- Existing checks:
  - `bun run contracts:verify`: route resolution, skill-dependencies freshness, pins.
  - `akrogon run-check --name blueprint-suite -- bun test --isolate ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/research-route.test.ts ./.claude/hooks/tests/producer-consumer-bindings.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts`
- Product failure caught: the phase is missing or misplaced, or its route is undeclared.

### C8 Targeted merge
- Test: `the targeted merge replaces only the named office entries ...`. No model run. The base is the Buffalo `phrases.yaml` rebuilt by the scripts. Entries for `niagara-falls-ny` are changed by hand. Checks that the other offices, towns and pages, the area, the homepage and the office order are unchanged, and that Niagara's entries equal the input. Two-office entries and an unknown office each exit 1 with the file byte-identical.
- Condition "only that office's entries replaced": violation edit replaces `offices` wholesale. Red on the other-offices equality.
- Condition "refusal leaves the file unchanged": violation edit writes before validating. Red on byte equality.

### C9 Spine stage
- Test: `stages.json lists the phrases stage as real (criterion 9)`, plus all stage 2 cases green on the committed Buffalo, national and e-commerce recordings.
- Proof command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`, which also runs in `hooks:selftest` under `hooks:verify`.

### Repo checks at implement end
- `checks.cheap` (`skills:typecheck` covers the new scripts through `tsconfig.skills.json`'s `.claude/skills/**/*.ts`, plus `contracts:verify`, `skills:scan` and `lint`).
- `bun run hooks:verify-libraries`

## Grants and count lines

The leaf's DataForSEO grant (readiness `grants[0]`) is at most $3.00 and at most 100 requests. The model grant (`grants[1]`) is at most 3 recorded skill test runs. Prior use in this leaf's earlier artifacts: none (this is the first artifact).
- Planning made no paid launch. Count lines: DataForSEO $0.00 and 0 requests of $3.00 and 100. Recorded skill runs: 0 of 3.
- Expected use in U4: Buffalo 3 ideas tasks plus at most 4 volume tasks (3 offices for omitted record phrases, 1 region at 21167). National 1 plus at most 1. E-commerce 1 plus at most 1. That is at most 11 requests, about $0.99, and 3 model runs.
- Before each capture launch, implement A writes a count line in its record file (grant entry, bound, count so far, unit) and completes it after the launch with outcome, session, DataForSEO spend from the manifests, and model cost. A rerun past 3 model runs warns and continues (a repeat-count bound). Any spend past $3.00 or 100 requests takes the operator-blocker stop.

## Credentials

The design names `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` (holder: framework). `akrogon status keyword-research-skill` prints no `Missing:` line, so no blocker.

## Commit of tests

The tests are committed on the leaf branch before any product code:
- `.claude/hooks/tests/ia-spine.test.ts`: stage 2 cases added, header comment extended, no existing expectation changed. Carries a `Test-Change:` trailer.
- `.claude/hooks/tests/fixtures/ia-spine/stages.json`: stage 2 row. Carries a `Test-Change:` trailer citing criterion 9.
- new Buffalo inputs: `buffalo/business/locations/{buffalo-ny,niagara-falls-ny,sanborn-ny}/geo-areas.md`, with public archive source only and the client-sheet note left out, and `buffalo/business/facts/market.yaml` (`regions`).

Test commit: `fcbaeb6550` on branch `keyword-research-skill`.

## Implementation notes (2026-11-15, implement A)

- IN1 (G1): `akrogon config` does print `grounding.index: docs/reference-index.md`. G1 was a misread. No decision changes.
- IN2 (D14): `plan.yaml`, `candidates.yaml` and `phrases.yaml` hold no file paths, so the replay equality holds between the consumer capture and the test's temp folders.
- IN3 (D8): `checkGroups` also refuses a record phrase that is unfit or assigned to another offering. Each record phrase sits in its own offering's group, so the group always holds the record name the head rule may fall back to.
- IN4 (D7, D8): volume lookups return null for a group term absent from every saved answer at that area. A record phrase at an office area, and a kept region phrase at the area, absent from every saved answer exits `ANSWER_MISSING`, since `volume-tasks.json` must have covered them.
- IN5 (D8, N4): the within-one-bucket rule applies only when the top term is not the record phrase. A volume's bucket index is the index of the largest bucket at or below it.
- IN6 (D5): place-name matching in area facts tries names longest first, whole word, case-insensitive, and removes each match from the text before shorter names are tried. "New Jersey" never matches the country "Jersey".
- IN7 (D4): item files are read per source folder in `offering_sources` order, files sorted by name, then list-file bullets in file order. "First solution" for an industry phrase is the first solution offering in that order. A missing source folder adds nothing. Zero offerings in total exits `MISSING_BUSINESS_DATA` naming the route's source folders.
- IN8 (D9): a town's record text is the bullet or cell text before ` (source:`, with a trailing `, XX` code removed and the parenthetical kept ("North Buffalo (Buffalo)"). The town name drops the parenthetical ("Kaisertown"). `unresolved_towns[].town` holds the record text.
- IN9 (D2): `targeted/select-office` runs `plan-keywords.ts --route local --office <inputs.office>`. The targeted route is for local projects, where offices exist.
- IN10 (D14, U4): the U4 worker writes and statically checks the driver and makes no launch. A runs the three paid captures after U4 lands, so each launch gets its grant count line in `implementation/report.md` first.
