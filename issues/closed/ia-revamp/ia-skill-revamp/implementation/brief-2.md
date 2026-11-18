# Brief 2: arch-create-ia skill docs (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/ia-skill-revamp-u2`. Wave 1. Needs nothing landed first. No shared test resource. U1 builds the scripts in parallel. Use their CLI names and flags exactly as given in section 4.

## 1. Goal

Rewrite `arch-create-ia` so it plans pages from phrases and competition reads, writes a page plan, and checks it (plan D1, D2, D7, D9, D11-D17, D19, D23). Also remove the four dropped subroutines and every ask-the-user step.

## 2. Acceptance criteria

1. `[ia-c8]` passes for this skill. No file under `.claude/skills/arch-create-ia` names `detection/business-scope`, `detection/business-type`, `mapping/plb-locations` or `mapping/sab-service-areas`, and those four files are gone. No line there matches `/\bask (the )?(user|operator|client)\b|AskUserQuestion/i`. U3 removes the hits outside this skill. Check your share with `grep -rnE "<the four names>" .claude/skills/arch-create-ia .claude/hooks/tests/context-loading-coverage.md .claude/workflow`.
2. `bun test ./.claude/hooks/tests/map-unit-types.test.ts` passes (D23). `subroutines/mapping/local-pages.md` holds exactly three table rows starting `| LOCATION |`, `| SERVICE-LOCATION |`, `| SERVICE-AREA |`. Columns: type, description, example route, TYPE, with the TYPE equal to the first column, distinct routes, for example `| SERVICE-AREA | Geo area page | /locations/buffalo/kenmore | SERVICE-AREA |`.
3. `bun .claude/hooks/tests/scan-context-loading.ts --check` exits 0 after regenerating `.claude/hooks/tests/context-loading-coverage.md` with `bun .claude/hooks/tests/scan-context-loading.ts`.
4. `bun run contracts:verify` exits 0 after regenerating `.claude/workflow/skill-dependencies.yaml` with `bun .claude/workflow/scripts/generate-skill-deps.ts`.
5. `bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts` passes. "At most 2" levels stays the rule, with one exception added (D19).

You write and edit no test.

## 3. Read first

- `.claude/skills/arch-create-ia/SKILL.md`, `kit/*.md`, `subroutines/**`, `libraries/geo-hierarchy-guide.md`, `libraries/location-page-guide.md`.
- `.claude/skills/arch-extract-competition-data/SKILL.md`: an example of a skill using script-checked YAML with strict keys. Copy its frontmatter and route shape.
- `.claude/hooks/tests/ia-spine.test.ts:2163-2753`: what the recordings must hold. Handoff Notes `Open` and `Decisions` are found by the heading regex `^#{2,4} .*Open` in `ia.md` or `log.md`.
- `.claude/workflow/skill-shape-contract.md`: a forked skill cannot call Skill or spawn agents.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `.claude/skills/arch-create-ia/{SKILL.md,subroutines/**,kit/**,libraries/**}`, `.claude/hooks/tests/context-loading-coverage.md` (regenerated only), `.claude/workflow/skill-dependencies.yaml` (regenerated only). Do not touch `scripts/`.

SKILL.md frontmatter:
- Inputs:
  - Add required `phrases_path` (default `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml`).
  - Add required `competition_report_path` (default `.../architecture/competition/report.yaml`). The competition dir is its folder.
  - Add `business_data_path` (default `/.spec/shared/business/`).
  - Drop `business_type`, `business_scope`, `location_addresses`, `service_areas`, `has_ecommerce`. Scope comes from the route and office type from records.
- Produces (D15), all in the deliverable dir `/.spec/workspaces/[workspace]/deliverables/architecture/ia/`:
  - `ia_path` `[project].md` (unchanged).
  - `navigation_path` `navigation.md`.
  - `page_plan_path` `page-plan.yaml`.
  - `competitor_marks_path` `competitors.yaml`.
  - `suggestions.yaml` is written but not declared.
- Routes (D14):
  - `default`: detection/competitors, mapping/title-suggestions, mapping/local-pages, structure/url-design, output/site-tree-diagram.
  - `national-brand`: detection/competitors, mapping/title-suggestions, detection/business-model, mapping/solution-hierarchy, mapping/industry-verticals, mapping/content-hub, structure/url-design, output/site-tree-diagram.
  - `ecommerce`: detection/competitors, mapping/title-suggestions, detection/ecommerce-model, mapping/product-catalog, mapping/commerce-pages, mapping/buying-guides, structure/url-design, output/site-tree-diagram.
  - `targeted`: targeted/apply-change.
- `context_loading`: `mapping/local-pages` loads `location-page-guide` and `geo-hierarchy-guide`. `targeted/apply-change` loads libraries by scope (D14). New subroutines load none.
- The model pin stays `claude-opus-5-5`.

SKILL.md body:
- Subroutine table rows for the new and changed subroutines.
- Step 0.5: drop the `customers/testimonials` category.
- Steps 1 and 2 merge into one validation. Scope comes from the route (default local, national-brand national, ecommerce ecommerce). Office type per office comes from `facts/gbp-profiles.yaml`. A missing required record halts `MISSING_BUSINESS_DATA` naming the file.
- Step 3.5: keep the pageType rules and drop the Template Type Registry prose.
- Step 4 writes the five outputs.
- Add one blocking "Page Plan Check (BLOCKING, every route)" step beside the Keyword Duplicate Check, running both:
  - `bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/plan-pages.ts" --phrases <f> --competition <dir> --marks <competitors.yaml> --business <dir> [--suggestions <suggestions.yaml>]`: selection YAML on stdout. Exit 1 prints `<CODE>: <detail>`. Exit 2 on usage.
  - `bun ".../scripts/check-page-plan.ts" --ia <[project].md> --plan <page-plan.yaml> --nav <navigation.md> --phrases <f> --competition <dir> --marks <f> --business <dir>`: exit 1 prints one `<CODE> <detail>` per problem. Codes: PAGE_PLAN_INVALID, ROUTE_UNPLANNED, PLAN_ROUTE_UNKNOWN, PLACEHOLDER_ROUTE, PAGE_KEY_UNKNOWN, PAGE_UNCOVERED, PAGE_TWICE, SERVICES_MISMATCH, READS_MISMATCH, ROLE_MISSING, ROLE_TYPE_MISMATCH, PARENT_INVALID, LOCK_MISMATCH, OFFICE_TYPE_MISMATCH, MERGE_MISSING, MERGE_REFUSED, GEO_MISMATCH, GEO_ROUTE, HUB_WITHOUT_ARTICLE, FRONTMATTER_MISMATCH, MARKS_INVALID.
  - Fix the deliverable and rerun until both exit 0. The plan follows the selection.
- Final log, Handoff Notes (D16):
  - Decisions: every merge with its reason. A `model` pair holds the model's decision and reason. Also holds the homepage/offering duplicate choice (D12).
  - Open: unread pages with reasons, title suggestions (source titles, volume), every geo page with area, parent office and fact count and no volume, refused areas with reasons.
  - These are the six items the `information-architecture` stop shows: keyword groups, page list, merges with reasons, title suggestions, geo pages, and areas with no fact. There is no stop before the reads.

New subroutines:
- `detection/competitors.md` (D1, D2):
  - Runs on the skill's own model.
  - Reads `report.yaml` `reads[]` and each read file.
  - Writes `competitors.yaml` `{marks: [{read, position, class}]}`. `class` is one of `competitor | directory | marketplace | article | local | other`. Exactly one entry per saved result position (pages 1 and 2) of every current read.
  - On national-brand and ecommerce, a local business is `local`, never `competitor`.
  - Marks of a superseded read are never written.
- `mapping/title-suggestions.md` (D7):
  - Due services: `unsure` non-empty, or a thin read. Run `plan-pages.ts` without `--suggestions` and use `suggestions_due`.
  - Source titles: page-1 titles of the first 3 real competitors, or of the first one when thin (1-2 real).
  - Suggest a term when at least 2 of the first 3 agree. For a thin read, take the first real competitor's title.
  - Strip rules, stated once here: brand words (host compared), plan place names, and other offerings. A bare business-type phrase is never suggested (`business_type_only`).
  - `volume` comes from `phrases.yaml` terms, else null.
  - Writes `suggestions.yaml` `{suggestions: [{office, service, read, term, titles, volume}], none: [{office, service, read, reason: no_titles|no_agreement|business_type_only}]}`, then validates with `--suggestions`.
- `mapping/local-pages.md` (D13, D6, D23):
  - One office city: the homepage is the GBP landing page, and menu service pages are the city service pages.
  - Offices in one city (including a hidden-address office whose `read_place` is that city) share one landing page listing all.
  - Offices in different towns get full city sets plus `/<service>` hubs.
  - Landing routes keep live URLs the records list, else `/locations/<city-slug>`.
  - Geo pages come from `geo_pages`, routed `<landing route>/<slugify(area)>`, TYPE and pageType `SERVICE-AREA`, page_role `geo_area`, `office` and `area` set, `reads` = the parent office home read.
  - Refused areas go to Open.
  - Holds the three-row type table.
  - No SAB county-with-parentheses rule. No ask steps.

Changed subroutines:
- `detection/business-model.md`, `detection/ecommerce-model.md`: drop the ask sections. Read `facts/market.yaml` `business_model` / `ecommerce_model`. When unresolved, halt `MISSING_BUSINESS_DATA` naming `facts/market.yaml`. Write the value into deliverable frontmatter.
- `mapping/content-hub.md`, `structure/url-design.md` (D11): a `/resources` or `/blog` hub exists only with at least one RESOURCE article row, never empty. The footer link is only with the hub.
- `targeted/apply-change.md` (D17, D11):
  - Loads libraries by scope.
  - Accepted suggestion chain: the operator's pick runs the keyword skill `targeted` with `office` + `head_terms`, then the competition skill `targeted` (reads only the new read). Then this route marks the new read, removes the superseded read's marks, reruns `plan-pages.ts` and `check-page-plan.ts`, and edits only that service's routes.
  - The first article adds the hub row, the article row, their nav entries and the `## Footer Navigation` entry in one change.

Kit:
- `kit/contracts.md` holds the tree format once.
- Page plan (D9): `{routes: [entry]}`.
  - Entry keys: `route`, `page_role`, `pages`, `services`, `reads` (lists, only where they apply), `offices[{office, office_type}]` and `locks[topic]` (gbp_landing_page only, locks = secondary categories in record order), `office` + `area` (geo_area only), `parent{route, lock?}`.
  - No `serp`, `geo_areas`, singular `service`/`read`/`page`, or version field. Strict keys.
  - Closed `page_role` enum with allowed TYPEs:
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
  - `page_role` is required on local, optional elsewhere.
- Keyword cells (D12):
  - `/` holds `homepage.term`.
  - A city landing page holds the homepage term plus the city.
  - A city service page holds its head term plus the city, unless `city_phrase` is true or the term already names the city.
  - Hubs and offerings hold the bare query.
  - When the homepage term is also an offering's query, exactly one row holds it, and the choice goes in Decisions.
- URL Rule (D19): add one exception. A geo page under an office location may sit at `/locations/<location-slug>/<area-slug>/` (3 levels).
- Frontmatter:
  - local `business-type` is `PLB` if any office is `plb`, else `SAB`.
  - national `business-model`.
  - e-commerce `ecommerce-model`.
  - `project`.
- Process kits keep only their checklists. Drop lines the forks contradict: "Every page has sections listed", the "page detail tables" note, "Each location has physical address", "Service areas same as physical location".
- National Pricing page, and any page: none is planned when it contradicts a recorded fact (for example no pricing page when `business/info.md` says prices are not published). Log the conflict in Open.
- Templates keep frontmatter, Legend, the five-column tree under `## Page Hierarchy`, Content Hub Map (national), Page Summary, Page Details, and Handoff Notes Decisions and Open.
- Templates drop Business Context, Handoff Notes Completed, Writer Note, Template Type Registry prose, persona map, funnel map, competitor gap analysis, breadcrumb and feature-flag maps, and `confidence`.
- Remove the Resources placeholder branches in `architecture-template-b2b.md` and `-b2c.md`.
- Remove the quickref decision tree.
- Use one output name everywhere: `ia/[project].md` and `navigation.md` (never `architecture.md` or `[project]-navigation.md`).
- `libraries/geo-hierarchy-guide.md`: remove the county-with-parentheses keyword rule.

## 5. Do-not, reasons and exceptions

- Do not edit tests, scripts, fixtures, blueprints or docs outside the owned paths. U1 owns scripts, U3 owns blueprints and docs, and tests are locked. If a needed change falls outside, return a mismatch.
- Do not hand-edit the two regenerated files. Run their generators.
- Do not add trust slots, sections, locks beyond secondary categories, a support hub without an article, or a stop before the reads. The binding forks forbid them.
- Do not change the five tree columns. `parseIaRows` and downstream readers depend on them.
- Do not keep Page Summary or Page Details out. Their readers move in a later leaf.

Reasons restated: owned paths keep the three parallel units disjoint. Generators keep the coverage and dependency files consistent. The forks bind the content. Downstream readers need the tree and the page sections. A revised brief from A is the only exception.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Delete the four subroutines. Write the three new ones (criterion 2 after `local-pages.md`).
3. Edit the kept subroutines, kit and libraries.
4. Edit SKILL.md. Run both generators. Then run criteria 1-5.
5. Commit once with a plain message (no co-author line).

Advisory size: about 25 files, under 80 turns.

## 7. Commands

- `akrogon run-check --name u2-map -- bun test ./.claude/hooks/tests/map-unit-types.test.ts`
- `akrogon run-check --name u2-scan -- bun .claude/hooks/tests/scan-context-loading.ts --check`
- `akrogon run-check --name u2-contracts -- bun run contracts:verify`
- `akrogon run-check --name u2-url -- bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts`
- `akrogon run-check --name u2-c8 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern '\[ia-c8\]'`. Expected: the only remaining hits are outside `.claude/skills/arch-create-ia` (U3's files).

## 8. Done-when and report

Done when criteria 1-5 hold. Cite each `check <label>: <exit> <path>` line. Return the commit id.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
