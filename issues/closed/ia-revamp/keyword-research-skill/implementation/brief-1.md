# Brief 1: U1 keyword research scripts and settings

## 1. Goal

Build the deterministic scripts and settings file of the new skill `arch-research-keywords`, plus the `regions` key and the location-row reader in business-facts. Plan decisions D3-D12, D15, D16 and Implementation notes IN2-IN9 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/plan.md`. Read that file's Decisions, Interfaces and Implementation notes sections whole. They are your contract. This brief copies the key facts below.

## 2. Acceptance criteria

1. `facts/market.yaml` accepts an optional `regions` list of 1-3 non-blank strings (D6). Stage 1 of the spine passes again: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 1"` is green (it is red now only on `UNKNOWN_KEY: regions`).
2. `business-facts.ts` exports `readLocationRows(file): LocationRow[]` with `{location_name, location_code, location_type}`. `readLocationNames` is derived from it (D16).
3. The five CLIs exist with exactly the Interfaces in plan.md, and `data/settings.yaml` holds every D3 key as `{value, source}`.
4. The planned stage 2 tests in `.claude/hooks/tests/ia-spine.test.ts` (`describe('stage 2: phrases')`) are the proof. Most of them replay recordings that do not exist yet (U4 makes them in a later wave), so they stay red for `ENOENT ... phrases/<case>/run/...`. Two run now and must go green: `national: records naming several countries halt ...` and `national: a facts/market.yaml read_place wins ...`. The C7 blueprint case stays red (another unit).
5. A dry pipeline run on the Buffalo fixture works end to end with hand-made answers. Put the folder in `$TMPDIR`, never in the repo: plan, cut (with fake `keyword-ideas-*.json` / `search-volume-*.json` answer files in the committed answer shape), check-groups and build-phrases with a hand-written `groups.yaml`, then merge-office. Paste the commands and short outputs in your report. This is your own check, not a committed test.
6. `bun run skills:typecheck` and `bun run lint` pass for your files.

## 3. Read first

- plan.md (above): Decisions D3-D16, Interfaces, Implementation notes
- `.claude/hooks/tests/ia-spine.test.ts`: the stage 2 block at the end. Its helpers show exactly what each CLI must accept and write (`plan`, `buildPhrases`, `replayCase`, `volumes`, the merge case).
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` and `check-business-facts.ts` (pattern for CLI shape, `parseArgs`, error codes, YAML loading)
- `integrations/dataforseo/commands/keyword-ideas.ts`, `search-volume.ts` (task input shape `{keywords, location_code, language_code}`, max 20 seeds per keyword-ideas task)
- `integrations/tests/fixtures/dataforseo/keyword-ideas-live.json`, `search-volume-live.json`. Answer shape: `tasks[0].data` echoes `{keywords, location_code, language_code, ...}`, and `tasks[0].result` is rows `{keyword, location_code, search_volume|null, ...}` (`result` may be null). Saved answer files are named `keyword-ideas-<fp>.json` / `search-volume-<fp>.json`, beside `*.manifest*` files you must ignore.
- Fixtures: `.claude/hooks/tests/fixtures/ia-spine/{buffalo,national,ecommerce}/business/`. Location lists come from the test helper `saveLists()` (the real `locations` command with stubbed fetch). Look at how it builds them, and use the same path to make lists for your dry run.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths:
- `.claude/skills/arch-research-keywords/scripts/`: `keyword-research.ts` (library), `plan-keywords.ts`, `cut-ideas.ts`, `check-groups.ts`, `build-phrases.ts`, `merge-office.ts`
- `.claude/skills/arch-research-keywords/data/settings.yaml`
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts`
- `.claude/skills/admin-add-business-records/SKILL.md` line 86 only. Add `regions: [..]` (1-3 region names residents use, local homepage candidates) to the `facts/market.yaml` shape.

Prerequisites: none. Shared test resource: none. U2 (SKILL.md, subroutines) is built in parallel against the CLI interfaces in plan.md, so do not change a CLI name, flag or output file name.

Key facts, copied:
- CLI shape: `util.parseArgs` strict. Exit 0 ok. Exit 1 prints `<script>: <CODE>: <detail>` on stderr. Exit 2 on bad usage. Reuse `BusinessFactsError` codes where they fit (`MISSING_BUSINESS_DATA`, `PLACE_NOT_IN_LIST`). Add codes `ANSWER_MISSING`, `GROUPS_INVALID`, `UULE_NAME_TOO_LONG`, `ENTRIES_INVALID`, `OFFICE_UNKNOWN`.
- `plan.yaml`: `{route, area: {name, ads_location_code, location_honored}, main_term, offerings: [{slug, name, record_phrase, seeds}], offices: [{office, read_place, ads_location_code, uule?}], regions: [{region, phrase}], refused_regions: [{region, office_city}], towns: [{office, town, read_place, uule}], unresolved_towns: [{office, town}]}`. Area is the first key. It holds no file paths (IN2). National and e-commerce: `main_term: ""`, `regions: []`, `refused_regions: []`, `towns: []`, `unresolved_towns: []`, offices `[{office: <area name>, read_place: <area name>, ads_location_code}]` with no `uule` key.
- Local area: the offices' state row (one state), else the country. `location_honored: true`. Office code from the Ads list row of `read_place`. `uule` from the SERP name. Buffalo: area `New York,United States` 21167, offices 1022764 / 1023197 / 1023340.
- National and e-commerce area: `facts/market.yaml` `read_place` wins. Otherwise scan `- Service area: ...` / `- Ships to: ...` bullets (settings `area_fact_keys`) in every `.md` under the business folder, matching SERP-list State names (first segment) and country names from `Intl.DisplayNames(['en'], {type: 'region'})` over AA-ZZ codes, longest first and removed after matching (IN6). Result: one state gives the state, several states of one country or one country gives the country, several countries or none exits `MISSING_BUSINESS_DATA: facts/market.yaml`. The area name is the list's `location_name` ("United States"; "New York,United States"). `location_honored: false`.
- A halt writes nothing. `plan.yaml` then `ideas-tasks.json` are written only after every check passes. Stdout first line: `area: <name> <code>`.
- Offerings (D4, IN7). Route sources: local `services/`. National `services/`, `solutions/`, `industries/` plus list files `categories.md`, `overview.md` (bullets before ` (source:`). E-commerce `products/departments/` H1s plus each comma-separated value on `- Categories:` bullets. Products never seed. Slug = file stem for item files, slugified name for bullets. Dedupe names case-insensitively. Industry record phrase = `<first solution name> for <industry>` lowercased, seeds = `<each solution> for <industry>`. Seeds = record phrase + `facts/services.yaml` aliases keyed by name or slug + local GBP secondary categories matching name or alias after stripping `" service"`. Expected slugs: Buffalo 12 service stems. National includes payroll-processing, payroll-tax-filing, employee-onboarding, restaurants, construction-contractors. E-commerce exactly assam, black-tea, earl-grey, green-tea, matcha, sencha.
- `main_term` local: most frequent GBP primary category, `" service"` stripped, lowercased ("pest control").
- Regions (local only): `market.yaml` `regions`, up to `region_limit`. A region containing an office city (first `read_place` segment, whole word, case-insensitive) goes to `refused_regions` and is printed. Kept: `{region, phrase: "<main_term> <region lowercased>"}`. Buffalo: kept `Western New York`, refused `Buffalo Niagara` for `Buffalo`.
- Towns (D9, IN8): parse `locations/<office>/geo-areas.md` as table first-column cells (skip header and separator rows) and `- ` bullets. Strip ` (source:...`, strip a trailing `, XX` USPS code mapped to its state (typed 50+DC table, US only, else the office state), drop the parenthetical. Resolve `<town>,<state>,<country>` in the SERP list. A miss goes to `unresolved_towns` with the record text and is printed. Buffalo: 15 + 4 + 5 towns resolved, `North Buffalo (Buffalo)` unresolved.
- `uule` (D10): `'w+CAIQICI' + KEYS[Buffer.byteLength(name)] + base64(name)`, KEYS = `A-Z a-z 0-9 - _`. 64 bytes or more exits `UULE_NAME_TOO_LONG`.
- `ideas-tasks.json`: one task per distinct office `ads_location_code` with every seed, split into tasks of at most 20 seeds. `language_code` from settings.
- `cut-ideas.ts` (D7): match answers by echoed `data.location_code` and `data.keywords`, and exit `ANSWER_MISSING` for a planned task without one. Per area, keep the top `ideas_cap_per_area` ideas by volume (nulls last, then alphabetical). `candidates.yaml` `{terms}` = sorted union of kept terms plus every record phrase. `volume-tasks.json` = per office area the record phrases its ideas answers omitted, plus kept region phrases at the area code. Write `[]` when nothing is needed.
- `checkGroups` (D8, IN3), one exported function used by both `check-groups.ts` (prints `ok`) and `build-phrases.ts`: groups `{assignments: {slug: [term]}, unfit: [{term, reason}]}`. Every candidate appears exactly once. Keys are plan slugs. No added term. Each record phrase sits in its own slug's group. Exits `GROUPS_INVALID` naming the term.
- Head term (D8, IN4, IN5): per offering per office area, over the group's terms. The highest reported volume wins, ties alphabetical. The record phrase wins with `unknown_volume: true` when all volumes are null (`volume: null`), or when the top is another term and the record phrase's bucket index is at least top index minus 1 (`volume` = the record phrase's volume). Buckets come from settings. The bucket index is the largest bucket at or below the volume. Missing group term = null. A missing record phrase or region phrase volume exits `ANSWER_MISSING`. `terms` = the group's terms sorted by volume at that area (nulls last, then alphabetical).
- Hubs: when there is more than one distinct office city, `service/<slug>` pages use the same head function on volumes summed over the distinct office areas (null = 0, all-zero = null).
- Homepage: local takes the highest non-null region phrase volume at the area, giving `{term: phrase, region}`, else `{term: main_term, region: null}`. National and e-commerce take the highest-volume offering head term (ties alphabetical) with `region: null`.
- `phrases.yaml` (exact keys): `{area, offices: [{office, read_place, uule (local only), services: [{service: slug, head_term, volume, unknown_volume, terms}]}], homepage: {term, region}, towns: [{office, town, read_place, uule, term: main_term}], pages: [{page, queries: [head term]}]}`. Pages: `home`, `city/<city-slug>/<slug>` once per distinct city (city = first `read_place` segment, slugified), `service/<slug>` hubs, `town/<office>/<town-slug>`, and `offering/<slug>` for national and e-commerce. Atomic write (temp file plus rename). Stdout lists `unfit:`, `refused region:` and `unresolved town:` lines.
- `merge-office.ts` (D12): read entries (YAML or JSON in phrases shape). Refuse (exit 1, file byte-identical) when `--office` is not in phrases, or when entries `offices` is not exactly one item for that office, or entries towns name another office. Replace that office's `offices[]` item in place, its `towns[]` (kept at the position of its old towns, else appended), and pages `city/<its city>/*` and `town/<office>/*` with the entries' pages of those prefixes. Leave everything else. Print `hub not recomputed: <page>` per `service/` page. Atomic write.
- Settings (D3): every key `{value, source}`, loaded by one parser in `keyword-research.ts`. Values and sources are in plan.md D3.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test, fixture or recording. Tests are locked after planning. A planned test that looks wrong goes back to A as a mismatch with the failing output.
- Do not touch SKILL.md of the new skill, subroutines, blueprints, or generated files. Other units own them, and parallel edits conflict at cherry-pick.
- Do not open, print or write `.env` files, and do not run any DataForSEO command or paid call. U4 owns the paid runs under the grant.
- Do not add fallbacks, broad try/catch, or silent skips of bad input. Repo rules: fail loudly with the code.
- Do not change a CLI flag, output file name or `plan.yaml` / `phrases.yaml` key. U2 and the tests depend on them.
- Exception to all of the above: a revised brief from A. Return a mismatch with evidence instead of widening scope.

## 6. Ordered steps

1. Install deps in the worktree: `bun install --frozen-lockfile --backend=copyfile`.
2. `business-facts.ts`: add `regions` to `MarketFacts`/`MARKET_KEYS` with validation, add `readLocationRows`, and derive `readLocationNames` from it. Edit SKILL.md line 86. Run criterion 1 (stage 1 green).
3. `data/settings.yaml`, then `keyword-research.ts` (settings parser, offerings, area, towns, uule, volumes, `checkGroups`, head rule, phrases builder, merge). Keep functions pure and typed, with no `any`.
4. The five CLIs, thin over the library.
5. Dry pipeline run in `$TMPDIR` (criterion 5) on Buffalo, then plan-only runs on national and e-commerce. Check the expected slugs, towns and regions listed in section 4.
6. Run the targeted commands (section 7), then commit only your owned paths with a plain message (no co-author line, no Test-Change trailer needed).

Advisory size: about 9 files, under 60 turns.

## 7. Commands

- `akrogon run-check --name u1-stage1 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 1"`
- `akrogon run-check --name u1-national -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "national: (records naming|a facts/market.yaml)"`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`
- `akrogon run-check --name u1-lint -- bun run lint`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, with the `check <label>: <exit> <path>` lines cited and short excerpts pasted. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
