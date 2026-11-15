# Plan: url-rule

Leaf `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-url-rule/url-rule`, worktree `/home/ivan/.akrogon/worktrees/framework/url-rule`, base `AKROGON_BASE=0c542f22e91c722e74d7af2186880db557153d1a`. Blocker build-routes is merged (its `state.yaml` phase `merged`, 8 build-routes commits on main).

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/guides/testing.md`
- `learnings/LESSONS.md` (used: `bun test` needs a `./` path, 2026-09-13; a doc gate keyed to one sentence misses a second claim, 2026-09-26; template path convention drift, 2026-09-14; re-recorded sources can change registry hashes, 2026-10-07; leaf artifacts live in the authoritative checkout, 2026-09-13)
- Leaf `brief.md`, `design.md`, `readiness.yaml` (grant N1 and four proofs)
- `.claude/skills/arch-create-ia/SKILL.md`, `kit/contracts.md`, `kit/quickref.md`, `kit/process-*.md`, `kit/architecture-template-*.md`, `subroutines/**`, `libraries/**`
- `.claude/skills/write-content/scripts/map-unit-types.ts` (`parseIaRows`, `mapRows`, `has_child_pages` from tree nesting): the reader the replay tests use
- `.claude/hooks/tests/keyword-intent.test.ts` and `.claude/hooks/tests/fixtures/keyword-intent/README.md` (capture steps, re-record trigger)
- `.claude/workspaces/website/blueprints/local-business-website.md` lines 23-26 (`information-architecture` phase has `checkpoint: true`)
- `.claude/skills/_shared/business-data-discovery.md` (business records layout: `business/info.md`)

No grounding gap: every path above exists.

## Decisions

- **D1 URL Rule content.** `kit/contracts.md` gets one `## URL Rule` section where `## URL Depth Rules` stands now. It holds, in this order:
  1. The count (Q7): a level is a non-empty path segment, home = 0, at most 2. Query, fragment and trailing slash add nothing. Route spelling stays the kit URL policy form (UR-3).
  2. Where it applies (Q7): the local-business (default), national-brand and ecommerce IA routes, new URLs written by the targeted route (no whole-site migration), and any route that dispatches arch-create-ia. Out: satellite networks, landing-page offers, technical-seo-fix.
  3. Kept URLs (Q8): a page that replaces a live page keeps its URL, even past 2 segments or under `/services/`. The rule governs new URLs only. Live URLs come from the business records. A redirect inventory is not proof a page is live. When the records name a live site but list no URLs, write the question under Handoff Notes **Open** (read at the information-architecture checkpoint) and continue. Name every kept route in the IA's Handoff Notes **Decisions**, so a targeted edit and any audit leave it. One example spelling, marked as an example only (blocks W1).
  4. Patterns per scope. Local (Q2-Q4): `/services` is a one-segment hub with nothing under it. Each main service at root `/<service>`. Category hubs at root `/<category>`, still opt-in (`category_hub_pages` default false). A hub's child at `/<category>/<child>`. Service-in-town or service-in-area at `/<service>/<town>`. The hyphen form `/<service>-<town>` only when a business record picks it or the nested form would make 3 segments. No page is required at `/<service>`. Breadcrumb and link parents come from the IA tree, never from cutting the URL. National (Q5): `/solutions/<s>`, `/industries/<i>`, a feature page (when the IA's page-or-section decision makes one) at `/solutions/<s>-<feature>`, articles at `/resources/<slug>` or `/blog/<slug>`, pillars as hub pages at the same level, case studies at `/case-studies/<slug>`. E-commerce (Q6): `/products/<slug>` for every catalog size, each taxonomy level its own unique slug under `/shop/<slug>`, `/collections/<slug>` for curated sets, `/brands/<slug>`, `/guides/<slug>`, `/compare/<slug>`. Hierarchy lives in breadcrumbs and nav.
  5. Prefixes that stay (Q3, Q5, Q6): `/locations/`, `/service-areas/`, any geo prefix a business record defines, `/solutions/`, `/industries/`, `/resources/`, `/blog/`, `/case-studies/`, `/products/`, `/shop/`, `/collections/`, `/brands/`, `/guides/`, `/compare/`.
  6. One worked example per scope as a site-tree code block in the 5-column format. The local example (PLB) shows the `/services` hub row with root service rows nested under it, one `/<service>/<town>` row nested under its service row, a `/locations/<city>` row, and one kept 3-segment row named as kept. National shows a solution with a `/solutions/<s>-<feature>` row and resource rows. E-commerce shows `/shop/<slug>` rows for two taxonomy levels and `/products/<slug>` rows.
- **D2 Other contracts.md lines.** Registry rows SERVICE-LOCATION and SERVICE-AREA-COMBO drop "3-level URL" (keep PLB/SAB). Slug Format example becomes `/laser-hair-removal` ✓, `/Laser_Hair_Removal` ✗. Navigation Output Contract examples become `/repair` and `/core-services` (build-routes Q4: copyable fields use root slugs, hub at `/services`).
- **D3 Pointer wording** is literal: "the URL Rule in arch-create-ia `kit/contracts.md`". Files inside arch-create-ia may say "the URL Rule in `kit/contracts.md`". A pointer replaces the old line where the reader needs the rule. It restates no number or pattern.
- **D4 Templates and tree examples (UR-2).** PLB and SAB templates and the `site-tree-diagram.md` local examples nest root service rows (`/[service-slug]`, `/drain-cleaning`) under the `/services` hub row. A town page row nests under its service row. National and e-commerce examples follow D1 (no 3-segment row).
- **D5 url-design.md.** Drops the `max_depth` input row and the "URL Depth Rules by Scope" block, and points to the URL Rule. Keeps slug format, uniqueness and hubs. Slug examples use root slugs. The category hub section says hubs sit at root `/<category>`. The e-commerce pattern table keeps only `/shop/<slug>` and `/products/<slug>` rows. "URL Uniqueness" loses its JS block and says: each route appears once in the tree; before writing, read the route column and give any repeated route its own slug. Checklist lines on depth and flat-or-hierarchical become one line: every new URL follows the URL Rule, kept live URLs stay unchanged.
- **D6 quickref.md** gotcha 6 becomes: "All scopes: duplicate URLs — each route appears once in the tree. Read the route column before finalizing and fix any repeat." No script is named (blocks Q2).
- **D7 Process files.** `process-national.md` and `process-ecommerce.md` invoke `url-design.md` without `max_depth`. Their "IA Depth" lines lose the level count (national keeps "solution-first nav", e-commerce keeps "department → category → product taxonomy in nav and breadcrumbs") and point to the URL Rule. URL pattern lists follow D1. `process-local.md` Category Pages Rule, combo notes, Common Step 3 and checklist lines point to the URL Rule and drop counts. B2C `/learn/[topic]/[slug]` becomes `/blog/[slug]`. `process-ecommerce-addon.md` product line becomes `/products/[slug]`.
- **D8 E-commerce subroutines and libraries.** `product-catalog.md` URL strategy table keeps one strategy (`/products/<slug>`, taxonomy `/shop/<slug>`); Hierarchical and Hybrid rows and "Match URL depth to taxonomy depth" go. `ecommerce-model.md` "URL pattern" lines become one pointer to the URL Rule each (no new seller prefix is invented). `ecommerce-ia-guide.md` facet example uses `/shop/running-shoes` and `/shop/trail-running-shoes`. The ecommerce template's tree uses `/shop/[cat-slug]` rows and its Decisions placeholder drops "(flat/hierarchical)".
- **D9 National subroutines and libraries.** `solution-hierarchy.md` feature pages become `/solutions/[solution]-[feature]` and its checklist points to the URL Rule. `content-hub.md` and `content-hub-guide.md` URL strategy lines use `/resources/[slug]` for pillars and spokes (pillar is a hub at the same level). Spoke-to-pillar linking text stays. B2B template spoke rows become `/resources/[slug]` nested under the pillar row.
- **D10 Files outside arch-create-ia.** `r1-r7-execution-method.md` line 164 becomes "URL depth follows the URL Rule in arch-create-ia `kit/contracts.md`" (UR-1); line 82 stays. `site-architecture-guide.md`: good examples `/plumbing/drain-cleaning`, `/blog/how-to-fix-leaky-faucet`; bad example `/Plumbing/Drain%20Cleaning`; click-depth list Level 3 `/plumbing`, Level 4 `/plumbing/drain-cleaning`; orphan examples `/emergency-repair`, `/water-heater-install`, `/gas-line-repair`; one line under URL Structure: "Path depth follows the IA's URL Rule (arch-create-ia `kit/contracts.md`)." Table rows, thresholds and click-depth wording stay (Q7). Blueprint lines (`national-brand-website.md:708`, `ecommerce-website.md:719,727`) drop the level counts and point to the URL Rule.
- **D11 SKILL.md.** Line 291 says "URL Rule". The `structure/url-design` row purpose says "Design URLs following the URL Rule and SEO slug practice for all scopes" and its key inputs drop `max_depth` and `/locations/summit-nj`. No version bump: no schema under `.claude/schemas/` changes.
- **D12 targeted/apply-change.md** is not edited. It restates no depth (its "URL hierarchy" line gives no count), and `kit/contracts.md` is injected on the targeted route (readiness proof 1), so the kept-row rule reaches it.
- **D13 Criterion 2 test forms.** `url-rule.test.ts` walks `arch-create-ia/**/*.md` (minus `kit/contracts.md`) plus the four named outside files. Besides the literal forms, it refuses a route with 3 or more segments, because outside `contracts.md` such a route is either an old depth exception or a kept-URL example, and criterion 1 puts kept examples only in `contracts.md`. Click, taxonomy and content depth lines (`r1-r7:82`, `site-architecture-guide.md:55-56`, `ecommerce-ia-guide.md:22`) do not match (checked in the base red log).
- **D14 Recordings.** Three `claude -p` sessions in this order: local (criterion 5), national (criterion 6), keyword-intent re-record (criterion 7). Each runs in its own consumer under `.temp/<name>/consumer` of the main checkout, built from the committed leaf HEAD by its README Capture steps. One session each, no retry (grant N1). A session that writes no usable IA cuts its criterion; the cut is recorded in `implementation/report.md` and nothing is hand-patched. Each recording commit carries one `Test-Change:` trailer per added or changed fixture file, citing the real capture.
- **D15 Fixture inputs at planning.** `fixtures/url-rule-local/{info.md,handoff.json,README.md}` and `fixtures/url-rule-national/{info.md,handoff.json,README.md}` are written now and committed with the tests. Both handoffs print `VALID` from `validate-handoff.ts`. Business records are synthetic with `example.com` domains (N6). Live URLs sit in `info.md` frontmatter `live_urls` and in prose. The URL Rule names no field; it says "live URLs the business records list".
- **D16 keyword-intent re-record.** Its handoff gets a dated `log_path` (README step 3), so the session writes a log. The README "No log" note in Files is updated to match the new recording. The head-term case compares slash-free route keys, since the kit URL policy writes slash-free routes (UR-3) and the old recording predates commit 61ddac07be.

Design note for review: none. Brief and design agree.

## Interfaces

- Heading `## URL Rule` in `.claude/skills/arch-create-ia/kit/contracts.md`.
- Pointer text per D3.
- Fixture layout per README: `info.md`, `handoff.json`, `meta.json` (`framework_revision` 40-hex, `launch_command` with `claude-opus-5-5` and `medium`, transcript paths, cost), `result.json`, `transcript-child.jsonl`, `output/ia.md`, `output/navigation.md`.
- `parseIaRows(text): IaRow[]`, `mapRows(rows, scope, hasEcommerce): MappedPage[]` from `map-unit-types.ts`.

## Waves

Wave 1 (parallel, disjoint paths, no shared test resource, no prerequisite):

- **U1 URL Rule home** (D1, D2). Owns `.claude/skills/arch-create-ia/kit/contracts.md`. Proof: criterion 1 cases.
- **U2 local and cross-scope arch-create-ia files** (D3-D6, D7 local part, D11). Owns `kit/process-local.md`, `kit/architecture-template-physical-location-business.md`, `kit/architecture-template-service-area-business.md`, `kit/quickref.md`, `subroutines/mapping/plb-locations.md`, `subroutines/mapping/sab-service-areas.md`, `subroutines/structure/url-design.md`, `subroutines/output/site-tree-diagram.md` (all scope examples), `libraries/location-page-guide.md`, `SKILL.md`. Proof: criterion 2 and 4 cases on these files.
- **U3 national and e-commerce arch-create-ia files** (D7 national and e-commerce parts, D8, D9). Owns `kit/process-national.md`, `kit/process-ecommerce.md`, `kit/process-ecommerce-addon.md`, `kit/architecture-template-b2b.md`, `kit/architecture-template-b2c.md`, `kit/architecture-template-ecommerce.md`, `subroutines/mapping/solution-hierarchy.md`, `subroutines/mapping/content-hub.md`, `subroutines/mapping/product-catalog.md`, `subroutines/detection/ecommerce-model.md`, `libraries/content-hub-guide.md`, `libraries/ecommerce-ia-guide.md`. Proof: criterion 2 cases on these files.

Wave 2:

- **U4 files outside arch-create-ia** (D10). Owns `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/skills/_shared/libraries/r1-r7-execution-method.md`, `.claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md`. No prerequisite (wave cap only). Proof: criterion 2 and 3 cases.

After wave 2, A runs criteria 1-4 green, then the deliberate break: restore one old depth line (for example `All URLs max 2 levels except combo pages (3 levels allowed).` in `process-local.md`), see criterion 2 red, revert.

Wave 3 (needs U1-U4 committed, since each capture archives HEAD):

- **U5 recordings** (D14-D16). Owns `.claude/hooks/tests/fixtures/url-rule-local/` and `.claude/hooks/tests/fixtures/url-rule-national/` outputs (`meta.json`, `result.json`, `transcript-child.jsonl`, `output/`), `.claude/hooks/tests/fixtures/keyword-intent/` (all recording files plus the README Files note). Shared test resource: the operator's Claude login and the N1 USD 15 cap, so the three sessions run serially in this one unit. Restart boundaries: each committed recording; a resume skips a recording already committed and never relaunches one that already reached its model session (count lines).

Not serial-solo: wave 1 holds three units.

## Grant use (N1)

Grant `readiness.yaml grants[0]`, bound: at most 3 arch-create-ia sessions in total, one per recording, no retry, inside the N1 USD 15 session cap. Prior use by this leaf: 0 (no earlier leaf artifact records a launch). This planning pass launches none. U5 writes one count line in `implementation/report.md` before each launch (grant entry, bound, count so far, unit) and completes it after (outcome, session id, cost). Each launch runs through `akrogon run-check`.

Credentials: the design names no variable; `akrogon status url-rule` prints no `Missing:` line.

## Criteria, observations and tests

Commands run from the worktree. Every test command keeps the `./` path prefix.

### Criterion 1: one URL Rule section in `kit/contracts.md`

- Boundary: the file the IA writer gets injected on every route (readiness proof 1), read by `url-rule.test.ts`; the local worked example read by the write-content IA reader (`parseIaRows`, `mapRows`).
- Before: `## URL Depth Rules` table and two "3-level URL" registry notes. After: one `## URL Rule` naming kept prefixes and exclusions; its local example gives `/services` `has_child_pages: true` with root SERVICE rows nested under it.
- Catches: a missing or duplicated rule home, the old table left beside it, an example that teaches `/services/<x>` or loses the hub nesting build-routes reads.
- Test: `url-rule.test.ts` describe "criterion 1" (3 cases). Command: `akrogon run-check --name c1 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 1"`. Size: seconds. Rerun trigger: any edit to `kit/contracts.md`.
- Judged by reading the diff: each Q1-Q8 item is stated (D1 list), kept-URL examples appear only here.
- Red at planning: `check url-rule-red: 1 .../implementation/check-url-rule-red-1794626606970-1060194.log` (all three cases fail: no URL Rule heading, no section, no worked example).

### Criterion 2: no old form in owned files outside `contracts.md`

- Boundary: the instruction text the IA writer and the two outside readers load, walked by the test (D13).
- Before: 118 hit lines across arch-create-ia, the blueprints, r1-r7 line 164 and site-architecture-guide (log below). After: none.
- Catches: any surviving copy of the old depth rule or pattern that keeps the writer producing the old shape.
- Test: `url-rule.test.ts` describe "criterion 2" (11 forms). Command: `akrogon run-check --name c2 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 2"`. Size: seconds. Rerun trigger: any edit under `arch-create-ia/` or to the four outside files.
- Pointer clause: judged by reading the diff (each file that matched on base points to the URL Rule where the reader needs it).
- Red at planning: same log as criterion 1; every form fails at base. Hit list checked by hand: all true positives, and the click-depth lines in D13 do not appear.
- Deliberate break after implementation: see Wave 2 note.

### Criterion 3: site-architecture-guide example URLs

- Boundary: the guide `test-audit-technical-seo` loads on `planning-national` (LR-13).
- Before: `/services/plumbing/...` examples, no pointer. After: services at root, one URL Rule pointer line, Site Depth rows byte-identical, click-depth list keeps its five labels.
- Catches: changed audit thresholds or click-depth wording (Q7 standing dissent), or a guide still teaching `/services/`.
- Test: `url-rule.test.ts` describe "criterion 3" plus the criterion 2 `/services/` and 3-segment forms on this file. Command: `akrogon run-check --name c3 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion [23]"`. Size: seconds. Rerun trigger: edit to the guide.
- Red at planning: same log (no URL Rule pointer).

### Criterion 4: uniqueness text says what the agent does

- Boundary: `kit/quickref.md` (default-loaded) and `url-design.md` (every route).
- Before: "Run uniqueness check before finalizing" and a JS block. After: text that each route appears once in the tree; no code block; every named script exists.
- Catches: an instruction to run a script that does not exist.
- Test: `url-rule.test.ts` describe "criterion 4". Command: `akrogon run-check --name c4 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 4"`. Size: seconds. Rerun trigger: edit to either file.
- Red at planning: same log.

### Criterion 5: recorded default-route session over a local business

- Boundary: one real `claude -p` arch-create-ia session (model-facing inputs: `info.md`, `handoff.json`, and every file the default route loads, listed in the fixture README trigger), replayed offline through `parseIaRows` and `mapRows`, the reader write-content runs on the IA.
- Before: no recording. After: committed recording whose IA meets every bullet.
- Catches: a writer that still nests services under `/services/`, moves ranking URLs, drops the hub nesting build-routes needs, or never writes a town page.
- Test: `url-rule.test.ts` describe "criterion 5" (5 cases). Command: `akrogon run-check --name c5 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 5"`. Size: seconds to replay; minutes to record (one paid session). Rerun trigger: the README trigger list; recording at `fixtures/url-rule-local/`, replayed by `url-rule.test.ts`.
- Red at planning (missing recording): `check url-rule-red: 1 .../check-url-rule-red-1794626606970-1060194.log`.
- Conditions checked (each on the replay, which holds the decision's kept state, the IA rows):

| Condition | Decision | Case | Red by temporary edit to a scratch recording (removed after) |
|---|---|---|---|
| each live URL stays unchanged | D1.3 | "every live URL appears unchanged and is named in the decisions section" | kept route moved to `/dry-needling/brookfield`: `check c5-v1-kept-moved: 1 .../check-c5-v1-kept-moved-1794626673323-1065295.log` |
| each kept route is named in decisions | D1.3 | same case | kept route dropped from Decisions: `check c5-v2-kept-undeclared: 1 .../check-c5-v2-kept-undeclared-1794626673459-1065376.log` |
| non-kept routes have at most 2 segments | D1.1 | "routes not listed live have at most 2 segments and none sits under /services/" | `/sports-injury-rehab/westlake/youth`: `check c5-v3-deep-new: 1 .../check-c5-v3-deep-new-1794626673587-1065458.log` |
| no non-kept route under `/services/<x>` | D1.4 | same case and "new services sit at root" | `/services/pelvic-floor-therapy`: `check c5-v4-under-services: 1 .../check-c5-v4-under-services-1794626673720-1065546.log` |
| `/services` hub nests the root services | D1.4, D4 | "new services sit at root and the /services hub nests them" | one service moved out of the hub: `check c5-v5-not-nested: 1 .../check-c5-v5-not-nested-1794626673848-1065629.log` |
| at least one `/<service>/<town>` page | D1.4 | "at least one /<service>/<town> page exists" | hyphen form only: `check c5-v6-no-town: 1 .../check-c5-v6-no-town-1794626673981-1065710.log` |

  The same scratch recording without the edit passed all five cases: `check c5-shape-green: 0 .../check-c5-shape-green-1794626661547-1064972.log`.

### Criterion 6: recorded national-brand session

- Boundary: one real `claude -p` national-brand session (model-facing inputs: `info.md`, `handoff.json`, the national-route files in the fixture README trigger), replayed through `parseIaRows`.
- Before: no recording. After: committed recording; every route at most 2 segments, SOLUTION rows at `/solutions/<s>`, feature rows under a solution spelled `/solutions/<s>-<feature>`, article rows (RESOURCE outside `/case-studies/`) at `/resources/<slug>` or `/blog/<slug>`.
- Catches: the route with the largest change (3-4 levels) still writing `/solutions/<s>/<f>` or `/resources/<pillar>/<article>`.
- Test: `url-rule.test.ts` describe "criterion 6" (4 cases). Command: `akrogon run-check --name c6 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 6"`. Size: seconds to replay; minutes to record. Rerun trigger: the README trigger list; recording at `fixtures/url-rule-national/`.
- Red at planning (missing recording): same log as criterion 5.
- Conditions:

| Condition | Decision | Case | Red by temporary edit |
|---|---|---|---|
| every route at most 2 segments | D1.1 | "every route has at most 2 segments" | `/solutions/scheduling/route-optimization`: `check c6-v1-deep: 1 .../check-c6-v1-deep-1794626674115-1065791.log` |
| feature page spelled `/solutions/<s>-<feature>` | D1.4, D9 | "solutions sit at /solutions/<s> and feature pages at ..." | `/solutions/route-optimization` under Scheduling: `check c6-v2-feature-spelling: 1 .../check-c6-v2-feature-spelling-1794626674245-1065871.log` |
| solutions under `/solutions/` | D1.5 | same case | `/dispatch`: `check c6-v3-solution-root: 1 .../check-c6-v3-solution-root-1794626674377-1065951.log` |
| articles under `/resources/` or `/blog/` | D1.4, D7 | "articles sit at /resources/<slug> or /blog/<slug>" | `/learn/reducing-truck-rolls`: `check c6-v4-article-prefix: 1 .../check-c6-v4-article-prefix-1794626674508-1066032.log` |

  Unedited scratch recording: `check c6-shape-green: 0 .../check-c6-shape-green-1794626661672-1065050.log`.

### Criterion 7: keyword-intent re-record

- Boundary: the existing recording at `.claude/hooks/tests/fixtures/keyword-intent/`, re-recorded by its README Capture on the leaf head (model-facing inputs: `catalog.md`, `handoff.json`, the e-commerce route files in its README trigger, which this leaf changes), replayed by `keyword-intent.test.ts`.
- Before: recording at `4a304c25fd`, transcript loads `URL Depth Rules`. After: transcript loads `## URL Rule`; all four existing criterion 1 properties still hold; every route at most 2 segments; PRODUCT rows at `/products/<slug>`, CATEGORY rows at `/shop/<slug>`.
- Catches: a re-record that loses a keyword-intent property, or a writer that returns to nested shop URLs.
- Tests: existing criterion 1 cases plus the added describe "url-rule criterion 7" (3 cases). Command: `akrogon run-check --name c7 -- bun test ./.claude/hooks/tests/keyword-intent.test.ts`. Size: seconds to replay; minutes to record. Rerun trigger: its README trigger.
- Red at planning: `check keyword-intent-c7: 1 .../check-keyword-intent-c7-1794626627430-1063990.log` ("the session loaded the URL Rule" fails on the old transcript; the route cases pass because the old IA was already flat).
- Condition: routes stay flat and typed (D1.4 e-commerce). Red by temporary edit of the fixture IA (product route moved to `/shop/dutch-ovens/5-5-qt-cast-iron-dutch-oven/`, reverted with `git checkout`): `check c7-violation-red: 1 .../check-c7-violation-red-1794626635965-1064259.log` (both route cases fail).
- Existing expectation changed: the head-term case compares slash-free keys (`['/', '/shop']`), source D16. Trailer on the test commit.

Log paths above are under `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-url-rule/url-rule/implementation/`.

Other kept planning output: `check plan-typecheck: 0 .../check-plan-typecheck-1794626702279-1066557.log`, `check plan-lint: 0 .../check-plan-lint-1794626706611-1066914.log` (warnings only, repo style).

## Docs

The changed agent docs are the product (units U1-U4). Human docs: the two new fixture READMEs (written at planning) and the keyword-intent README Files note (U5). No other doc is affected: the local-business blueprint has no depth line, and `test-audit-deliverable/libraries/rules/architecture.md` is excluded (W1).

## Open limitation

The recordings prove the writer follows the rule on three synthetic businesses, once each. A different business can still get a non-conforming route; nothing blocks it (blocks Q2: no IA refusal added).

## Test commit

`dfdc8980be` on branch `url-rule`: `url-rule.test.ts`, the criterion 7 cases in `keyword-intent.test.ts` (with `Test-Change` trailer) and the fixture inputs. No product code yet.

## Implementation notes (2026-11-14)

- Refines the Waves section: in wave 1 a worker's `-t "criterion 2"` run stays red for paths other units own until all of wave 1 and 2 land. Each worker judges only the hit lines under its owned paths and returns those as empty; A runs the full criterion 1-4 proof after wave 2.
- Refines D14: U5 count lines are written by A in `implementation/report.md` before U5 is delegated, one per planned session, and completed from the worker's return.
