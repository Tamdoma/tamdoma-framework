# Brief 1 (U1): keyword-research scripts and settings

## 1. Goal

Change the `arch-research-keywords` scripts and settings so `phrases.yaml` gets provider-seeking local head terms, grouped volume order, office home read pages, geo-area volumes and pinned head terms. Plan decisions D1-D17 and notes N1-N3 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/plan.md` (read the Decisions, Interfaces and Implementation notes sections; they bind).

## 2. Numbered acceptance criteria

Planned tests (already committed, written by A; you never edit them): stage 2 of `.claude/hooks/tests/ia-spine.test.ts`, cases tagged `[kig-c1]`..`[kig-c9]`.

1. These cases pass on your code. They use hand-written inputs and the real plan, not the recordings:
   - c1: "hand-written groups: ties, all-null fallbacks...", "a record phrase naming the office city...", "check-groups requires the local provider map..."
   - c2: "hand-written volumes: null after known..."
   - c3: "close variants count once..."
   - c4: "hand-written geo volumes..."
2. These cases replay the recordings, and the recordings are stale until wave 2 re-records them: every "Buffalo recording ..." case, c5, both c7 cases, the c8 national/e-commerce cases and c9. They must fail only on staleness: the "recorded plan is current" assertion, a recorded `groups.yaml` without `provider`, or old recorded transcripts naming the retired keys (c9 git grep). Any other failure in them is your bug, or a mismatch to return.
3. `bun run skills:typecheck` and `bunx biome lint .claude/skills/arch-research-keywords` show no errors.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- the plan.md sections named in section 1
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (all logic lives here) and the five CLIs beside it
- `.claude/skills/arch-research-keywords/data/settings.yaml`
- `.claude/hooks/tests/ia-spine.test.ts` from `// ---------- Stage 2` to the end. It is the spec in executable form: hand inputs, expected outputs, the test-local `groupedVolume` and `byValueThenOrder`.
- `integrations/dataforseo/shared.ts` lines 280-310 and 390-405 (fingerprint reuse, duplicate-task refusal)
- Pattern to copy: the existing shape helpers (`object`, `list`, `nullableNum`, `optional`, `mapOf`) and `KeywordResearchError` usage in keyword-research.ts

## 4. Change list and needed interfaces

You own these paths and nothing else:
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`
- `plan-keywords.ts`, `cut-ideas.ts`, `check-groups.ts`, `build-phrases.ts`, `merge-office.ts` (header comments plus flags)
- `data/settings.yaml`

No prerequisite. No shared test resource: the tests use saved answers and hand inputs only, with no network.

The binding facts are below. Exact message strings matter only where quoted.

- Settings:
  - Replace `service_search_limit_per_office` with `read_services_per_office {value: 10, source: read-scope F4; the office home read is not counted}`.
  - Delete `town_search_limit_per_office` from the YAML and from `SETTINGS_SHAPE`.
  - Add `geo_min_volume {value: 20, source: read-scope F10, operator round 6 "q1 - yes"}`.
  - Add `geo_tasks_per_call {value: 10, source: HP1 charge $0.09 per geo task, so 10 tasks cost $0.90 under max_cost_usd_per_call 1.00}`.
  - Nothing in this skill applies `read_services_per_office`.
- Answer rows: `ROW_SHAPE` gains the required nullable keys `monthly_searches` (list of `{year, month, search_volume|null}`, or null), `cpc`, `low_top_of_page_bid` and `high_top_of_page_bid`. `Volumes` maps key to the row, and `groupVolume`/`requiredVolume` read `search_volume`.
- Plan (`PLAN_SHAPE`):
  - Remove `towns` and `unresolved_towns`.
  - Add `geo_areas: [{office, area, ads_location_code: number|null, location_type: string|null}]` and `head_terms: [{slug, term}]` (default `[]`).
  - Offices gain `city_phrases: [{slug, term}]`, which is `[]` off the local route. Office `uule` stays.
  - City phrase (D2): `<record_phrase> <cityOf(read_place) lowercased>`, or the record phrase itself when `hasWord(record, city)`. One per offering, in offering order.
  - Geo rows (D11): reuse the row parsing of `officeTowns`, but resolve against the Ads list only, by exact `location_name`. `area` is the town name with the parenthesised part removed. A row with no match gets null code and type.
  - `noteLines` prints `unresolved geo area: <office>: <record text>`. Delete the SERP-list town lookup and the town `uule`.
- `plan-keywords.ts --head-terms <file>` (D15):
  - Without `--office`, give a usage exit 2.
  - The file is a YAML mapping of slug to term. An unknown slug or blank term exits 1 with `ENTRIES_INVALID: <file>: head_terms.<slug>: ...`.
  - The plan gets `head_terms` in file order.
- `cutIdeas` (D12, D13, N1):
  - City phrases that a code's ideas rows omit join that office's per-code volume task, after the omitted record phrases.
  - A single exported helper computes the geo tasks: unique resolved codes in plan order, chunked by `geo_tasks_per_call`, with file n named `geo-volume-tasks-<n>.json` (from 1) and each task `{keywords: [main_term], location_code, language_code}`.
  - `cut-ideas.ts` writes the files and prints one line per file: `bun run integration dataforseo search-volume --input "<abs file>" --out "<abs --answers dir>" --max-cost <max_cost_usd_per_call>`.
  - Pinned terms never join any task.
- `requiredVolume(volumes, code, term, file)`: the detail reads `no saved volume for "<term>" at location <code>; run search-volume with <file>`.
  - The file is `volume-tasks.json` for record phrases, city phrases and regions.
  - For geo rows, the file is the `geo-volume-tasks-<n>.json` name from the same helper.
  - Pinned terms use `groupVolume`, never `requiredVolume`.
- `checkGroups` (D1):
  - The groups shape gains an optional `provider: mapOf(list(text))`.
  - Local route: the key is required, its keys must be plan slugs, and each marked term must be in that slug's own `assignments`. Otherwise refuse with `GROUPS_INVALID: provider.<slug>: "<term>" is not in the <slug> group`. A missing key is refused with a detail naming `provider`.
  - Other routes refuse any `provider` key with `GROUPS_INVALID: provider: only the local route marks provider terms`.
- `headTerm`, local (D3):
  - Candidates are `provider[slug]` plus the office city phrase, deduped. The city phrase volume comes from `requiredVolume`. Provider terms use `groupVolume`.
  - Higher volume first. On an exact tie, a term not naming the office city comes first, then compare text.
  - When all candidates are null: the record phrase if marked, else the first provider term in list order, else the city phrase, with `unknown_volume`.
  - There is no bucket override on this route. Keep the current function exactly as-is for national/e-commerce.
- Service entry (D4), fields in this order: `service, head_term, volume, grouped_volume, city_phrase, pinned, unsure, terms`.
  - `unsure` lists `city_only` (local only, when `provider[slug]` minus the city phrase is empty) and then `unknown_volume` (local: head volume null; other routes: the old `unknown_volume: true`).
  - `terms` holds the group terms sorted as today, never the city phrase.
- Grouped volume (D5): the sum of `search_volume` over the distinct rows of the group terms plus the city phrase at the office code. Rows are the same only when all 5 fields are equal. A missing row or null volume adds nothing. The value is null only when nothing is known, so a known 0 counts as known. All routes compute it. A pinned term never enters it.
- Order (D6, D7): services sort by `grouped_volume` descending, null last, stable in offering order. Offices sort by the sum of known `grouped_volume` values descending, stable in plan order.
- Pages (D8, D9):
  - `home`, then for each distinct office city in phrases office order, `city/<city>` with `[homepage.term]`, then that city's `city/<city>/<slug>` pages (the first office in each city owns them).
  - Then `service/<slug>` hubs when there is more than one city. A hub's candidates are the bare provider terms, scored by volume summed over office codes (a total of 0 counts as null), highest first, ties by compare text. When all are null: the record phrase if marked, else the first provider term, else the record phrase.
  - Non-local routes keep `offering/<slug>`.
  - Delete `towns` and `town/` pages.
- Geo phrases (D14): rows `{office, area, ads_location_code, location_type, volume, eligible, reason}`.
  - `volume` is the main-term volume at the code (`requiredVolume`), or null with no code.
  - `reason` is the first that applies, in order: `no_ads_code`, `neighborhood`, `null_volume`, `low_volume` (`< geo_min_volume`), `eligible`.
  - Sort by volume descending, null last, ties in plan order. No cap.
- Pinned build (D16, N3): for each `plan.head_terms` entry at the planned office, `head_term` = term, `volume` = `groupVolume`, `unsure` = `['unknown_volume']` when the volume is null, `city_phrase` = (term equals the city phrase), and `pinned: true`. Its `city/<city>/<slug>` page query is the term. Every other service gets `pinned: false`.
- `mergeOffice` (D17), with no new flag:
  - Pinned mode applies when the entries office has a service with `pinned: true`. Keep base, and in that office change only each pinned service's `head_term, volume, unsure, pinned, city_phrase` and its `city/<city>/<slug>` page query.
  - Replace mode applies otherwise. Splice the office entry, its `geo_areas` rows and its `city/<city>` plus `city/<city>/*` pages from entries, but every base service with `pinned: true` keeps its base object and its base page query.
  - In both modes, office order stays as in base. Entries geo rows naming another office are refused with `ENTRIES_INVALID`. Return note lines `office total: <office> <sum of known grouped_volume>` per office, plus the existing `hub not recomputed: <page>` lines.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture (`.claude/hooks/tests/**`), because the tests are A's locked proof. A test you think is wrong goes back to A as a mismatch with evidence.
- Do not edit SKILL.md, subroutines, blueprints or the README. U2 owns them in parallel, and touching them would conflict on cherry-pick.
- Do not re-record, and do not run anything that reaches DataForSEO or a model. Those are paid, and only wave 2 holds the grant.
- Add no new script, route, flag beyond `--head-terms`, setting or abstraction. The design locks "no new script, route or subroutine".
- Add no fallback or catch-all handling. Refuse loudly with the existing error codes, because silent defaults hide bad model output.
- Do not stop processes by pattern (`pkill -f`). Use `akrogon stop-run <id>`.

Reasons restated: tests and fixtures are A's proof, docs are U2's paths, paid runs belong to wave 2, and scope is locked by the design. The only exception is a revised brief from A. Anything that seems to need one comes back as a mismatch naming the requirement, the actual code and the smallest brief correction.

## 6. Ordered steps

1. Install dependencies in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Settings and `SETTINGS_SHAPE` (criteria 2, 3).
3. Row/`Volumes` change, then plan shape, city phrases, geo rows, `head_terms`, `noteLines`, plus `plan-keywords.ts` (criterion 1, city-record case).
4. `checkGroups` provider rules (criterion 1, check-groups case).
5. `cutIdeas` geo helper, city-phrase tasks, `requiredVolume` file names, plus `cut-ideas.ts` printing.
6. `headTerm` local branch, service entry, grouped volume, ordering, pages, hubs, geo phrases, pinned build, plus the `build-phrases.ts` header (criterion 1).
7. `mergeOffice` modes, plus the `merge-office.ts` header and output.
8. Run section 7 and fix your code until criterion 1 is green and criterion 2 fails only on staleness.
9. Commit once, with no `Co-Authored-By` line. No `Test-Change` trailer is needed, because you touch no test file.

Advisory size: 7 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name u1-hand -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'kig-c'`
- `bun run skills:typecheck`
- `bunx biome lint .claude/skills/arch-research-keywords`

## 8. Done-when, evidence and report

- Done when criterion 1 is green and criterion 2 fails only for the staleness reasons named in it. For each criterion-2 case, quote its first failing assertion.
- Typecheck and lint are clean, and one commit sits on your detached HEAD.
- Keep output only through `akrogon run-check` and cite the `check u1-hand: <exit> <path>` line.

Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
