# Brief 1: IA page-plan scripts (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/ia-skill-revamp-u1`. Wave 1. Needs nothing landed first. No shared test resource.

## 1. Goal

Build the IA selection and page-plan check scripts (plan D2, D3, D4, D5, D6, D7, D8, D9, D10, D11) in `.claude/skills/arch-create-ia/scripts/`: one library `ia-plan.ts` and two CLIs `plan-pages.ts` and `check-page-plan.ts`.

## 2. Acceptance criteria

The planned tests are in `.claude/hooks/tests/ia-spine.test.ts`, `describe('stage 4: IA tree and plan')` from line 2343, with helpers at 2163-2342. They already exist. You write and edit no test.

These must pass after your work:

1. `[ia-c3]` both tests: merge bands and the per-city refusal fold.
2. `[ia-c14] a superseded read file left in reads/ ...`
3. `[ia-c4] missing, past-the-cap ...` (the hand test).
4. `[ia-c5] geo pages join area and office ...` (the hand test).
5. `[ia-c7]`: the three hand assertions (`withArticle` exit 0, `empty-hub` and `footer-only` print `HUB_WITHOUT_ARTICLE`) must hold. The test then fails at `hubRows('buffalo')` with ENOENT on `fixtures/ia-spine/ia/buffalo/run/ia.md`. That is expected. The recordings come in a later unit.

These need recordings from a later unit and stay red for that cause only: `[ia-c4] Buffalo`, `[ia-c5] Buffalo`, `[ia-c1]`, `[ia-c2]`, `[ia-c13a]`, `[ia-c14] an accepted title suggestion ...` (fails on the missing recorded marks after its keyword steps pass), `[ia-c6]`, `[ia-c9]`, `[ia-c11]`. Your scripts must still implement every rule those tests call. Read those tests too.

6. `bunx tsc --noEmit -p tsconfig.hooks.json` exits 0.

## 3. Read first

- The stage 4 tests above. They are the spec for exit codes, stdout YAML and stderr codes.
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: shape helpers `str`, `text`, `num`, `bool`, `list`, `optional`, `object` (strict, refuses unknown keys), `Shape`, `Out`, `readYamlFile`, `toYaml`, `readPhrases`, `Phrases`, `readSettings` (`merge_bands`), `slugify`, `compareText`, `hasWord`, `cityOf`.
- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts`: `readReport`, `readSavedRead`, `readPlan` (the reads plan, not the keyword one), `readFile`, `CompetitionReadsError`, `runReadsCli`. Copy its CLI pattern.
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts`: `readGbpProfiles`, `readMarketFacts`, `GbpOffice`.
- `.claude/skills/write-research-voc/scripts/check-local-facts.ts:164` `parseLocalFacts`. Places are `scope.places[{place, location}]`. Entries match by exact `place`.
- `.claude/skills/write-content/scripts/map-unit-types.ts:100` `parseIaRows` (route, type, keyword per tree row).
- `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts`: the existing check style.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `.claude/skills/arch-create-ia/scripts/{ia-plan.ts,plan-pages.ts,check-page-plan.ts}`. Delete `scripts/.gitkeep` if you like. Nothing else.

Inputs:
- `--phrases`: `phrases.yaml` via `readPhrases`. Fields: `offices[{office, read_place, services[{service, head_term, city_phrase, unsure, terms[{term, volume}]}]}]`, `homepage{term}`, `geo_areas[{office, area}]`, `pages[{page, queries}]`.
- `--competition <dir>`: current reads are only `report.yaml` `reads[]` via `readReport`. Never scan `reads/`. `reads-plan.yaml` `unread[]` (via the competition `readPlan`) gives reasons `service_limit` or `hub_term`. Report `skipped_pages` and `unread_pages` are counts only.
- `--marks`: `competitors.yaml`.
- `--business <dir>`: `facts/local.md` (may be missing), `facts/gbp-profiles.yaml`, `facts/market.yaml`. The hand tests' business folder has no gbp-profiles, so `plan-pages.ts` must not require it.

D2 marks: `{marks: [{read, position, class}]}`. `class` is one of `competitor | directory | marketplace | article | local | other`. Exactly one entry per `{read, position}` of every result of every current read. Refuse with `MARKS_INVALID` naming the file and "rerun information architecture (arch-create-ia)" for: a read not current, a missing entry, a duplicate, an unknown key at any depth, or a bad class.

D3 merge rule. Settings `merge_bands`: `merge_min_shared` 3, `keep_max_shared` 1, `model_decides_shared` 2, `thin_real_competitors_below` 3.
- Cities come from local `pages` `city/<city>`. Area routes have one area.
- A service's read in a city is the current ok read whose `pages` hold `city/<city>/<service>` (or `offering/<service>`).
- Per city and pair, the band is:
  - `unread` if either read is missing, skipped, failed or past the cap.
  - `city_phrase` if both services have `city_phrase: true` at that city's office.
  - `thin` if either read has fewer than 3 real competitors on page 1.
  - Otherwise, shared = pages that are `competitor` on page 1 of both reads. A page is lowercased host + path without trailing slash. shared ≥3 gives `merge`, ≤1 gives `keep`, 2 gives `model`.
- Site decision per pair, in this order:
  - any `unread` → keep, reason `unread`.
  - any `city_phrase` → keep, reason `city_phrase`.
  - any `keep` → keep, reason `keep`.
  - any `thin` → keep, reason `thin`.
  - all `merge` → merge, reason `shared`.
  - otherwise `model`, reason `shared`.
- Every unordered pair is listed, services in `phrases.yaml` order. Cities are in page order.

D5 unread: every page key with no current ok read, reason `service_limit`/`hub_term` (from the reads plan), `skipped`, `failed`, or `missing`.

D6 geo:
- Rows are `geo_areas` in file order.
- Planned when a `facts/local.md` place has `place == area` and `location == office` and ≥1 entry. Otherwise refused `no_place` or `no_facts`. A missing file refuses every row `no_place`.
- An area (compareText-equal, case-insensitive per the hand test "Kenmore"/"kenmore") under two offices → exit 1 `GEO_AREA_SHARED` naming both offices.
- `read` = the parent office home read: the current read whose pages hold that office's `city/<city>`. Use `cityOf(read_place)` slugified. Check the test for the city key form.
- `facts` = entry count.

D7 suggestions (`--suggestions <f>`): `{suggestions: [{office, service, read, term, titles, volume}], none: [{office, service, read, reason: no_titles|no_agreement|business_type_only}]}`.
- Due = `unsure` non-empty, or a thin read.
- `titles` = page-1 titles (`titles[i]` belongs to `results[i]`) of the first 3 real competitors when the read has 3+, else the first real competitor's title.
- `volume` = that term's volume in the office service `terms`, else `null`.
- Refuse `SUGGESTIONS_INVALID` for:
  - a due service listed 0 or 2 times.
  - a non-due service listed.
  - wrong titles.
  - a read without titles not listed `no_titles`.
  - a wrong volume.
- `suggestions_due[{office, service, read, why}]` always prints. `why` holds `unsure` and/or `thin`.

D8 `plan-pages.ts --phrases --competition --marks --business [--suggestions]`.
- Prints selection YAML on stdout, exit 0: `pairs[{services:[a,b], decision, reason, cities[{city, reads:[ra,rb], band, shared}]}]`, `unread[{page, reason}]`, `thin[read ids]`, `geo_pages[{office, area, read, facts}]`, `geo_refused[{office, area, reason}]`, `suggestions_due`.
- Exit 1 prints `<CODE>: <detail>` on stderr for MARKS_INVALID, SUGGESTIONS_INVALID, GEO_AREA_SHARED, REPORT_INVALID/READ_INVALID, FIELD_INVALID.
- Exit 2 on usage.

D9 page plan `{routes: [entry]}`.
- Entry keys:
  - `route` (required).
  - `page_role` (required on local, optional on national/e-commerce).
  - `pages`, `services`, `reads` (lists, only where they apply).
  - `offices[{office, office_type}]` (gbp_landing_page only).
  - `locks[topic]` (gbp_landing_page only: the offices' secondary categories in record order).
  - `office` + `area` (geo_area only).
  - `parent{route, lock?}`.
- Strict keys. Unknown keys are refused `PAGE_PLAN_INVALID` naming "information architecture".
- Role → allowed tree TYPE:
  - home: HOME.
  - gbp_landing_page: HOME, LOCATION.
  - service: SERVICE.
  - city_service: SERVICE, SERVICE-LOCATION.
  - geo_area: SERVICE-AREA.
  - hub: CUSTOM.
  - utility: CUSTOM, SECONDARY.
  - trust_credentials_page: CUSTOM.
  - footer_support_hub: CUSTOM.
  - offering: SOLUTION, INDUSTRY, CATEGORY, PRODUCT, COLLECTION.
  - article: RESOURCE, BUYING-GUIDE, COMPARISON.
  - functional: FUNCTIONAL.

D10 `check-page-plan.ts --ia --plan --nav --phrases --competition --marks --business`. Exit 0 is silent. Exit 1 prints one `<CODE> <detail>` stderr line per problem. Exit 2 on usage. Codes:
- PAGE_PLAN_INVALID, ROUTE_UNPLANNED, PLAN_ROUTE_UNKNOWN.
- PLACEHOLDER_ROUTE (`[ ] < > { }`, TBD, TODO).
- PAGE_KEY_UNKNOWN, PAGE_UNCOVERED (a page key on no route), PAGE_TWICE.
- SERVICES_MISMATCH: `services` must equal the services of the entry's page keys.
- READS_MISMATCH: `reads` = the current ok reads whose `pages` hold one of the entry's page keys. For a geo entry it is the parent office home read.
- ROLE_MISSING, ROLE_TYPE_MISMATCH.
- PARENT_INVALID: the parent must be a gbp_landing_page entry.
- LOCK_MISMATCH: locks must equal the record secondary categories, and `parent.lock` must be one of them.
- OFFICE_TYPE_MISMATCH: against gbp-profiles.
- MERGE_MISSING: a `merge` pair not on one route at the city and the hub levels (D4).
- MERGE_REFUSED: a `keep` pair sharing a route.
- GEO_MISMATCH: geo entries must equal `geo_pages`, file order included.
- GEO_ROUTE: must be `<parent landing route>/<slugify(area)>`, and the parent must be the office's landing entry.
- HUB_WITHOUT_ARTICLE (D11): a `footer_support_hub` entry or tree route `/resources` or `/blog` with no RESOURCE row under it, or a `## Footer Navigation` link to `/resources` or `/blog` with no hub row.
- FRONTMATTER_MISMATCH: for local, `business-type` is `PLB` if any office is `plb`, else `SAB`. National `business-model` must equal market `business_model`. E-commerce `ecommerce-model` must equal market `ecommerce_model`. The route kind comes from the reads report `kind` (city = local) and the market facts.
- MARKS_INVALID: from the shared reader.

Other D10 rules:
- A route may hold several page keys only as a merged pair at one level, or `home` + `city/<city>` when the site has one city. The recorded Buffalo case has three offices, so `/` holds only `home`.
- Routes compare with the trailing slash removed.

The model step runs these CLIs at the stop and the targeted route, using the flag names above.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture or file outside the owned paths. Tests are locked after planning. If a planned test looks wrong, or stays red once your code follows it, return a mismatch with the assertion and the output.
- Do not scan `reads/`. Superseded files stay there and must never count (F7).
- Do not add fallbacks, catch-all handlers or defaults for missing required inputs, except: missing `facts/local.md` means every geo row is refused `no_place`, and missing market facts means no model to compare.
- Do not change any interface named in section 4. If one cannot satisfy a test, return a mismatch with the smallest correction. The exception is a revised brief from A.
- Do not stop processes by pattern.

Reasons restated: locked tests protect the planned criteria. Reading only `report.yaml` keeps superseded reads out. Fixed interfaces let U2's docs and U4's recordings match. A revised brief is the only exception.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. `ia-plan.ts`: shapes, readers and `selectPages` (D2-D7). Then `plan-pages.ts`. Run criteria 1-4 until green.
3. Plan checks in `ia-plan.ts`, then `check-page-plan.ts`. Run criterion 5.
4. Typecheck. Commit once with a plain message (no co-author line).

Advisory size: 3 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name u1-stage4 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern 'stage 4'`
- `akrogon run-check --name u1-tsc -- bunx tsc --noEmit -p tsconfig.hooks.json`

## 8. Done-when and report

Done when criteria 1-6 hold and every other stage 4 failure is a missing recording under `fixtures/ia-spine/ia/`, `ia/titles/` or `audit/`. Cite each `check <label>: <exit> <path>` line and list each remaining failing test with its first error line. Return the commit id.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
