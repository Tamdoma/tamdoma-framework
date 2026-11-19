# Intake: local-page-plan

## Scope

Destination: the local page plan states each page type, template and keyword by the operator rules, accepts the planned page families (multi-office home, service-in-geo, segment pages), and seo-planning targets the IA keyword. Proposed grouping (A, autopilot): one epic in framework, one issue per report.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#694
- GitHub: Tamdoma/tamdoma-framework#696
- GitHub: Tamdoma/tamdoma-framework#697
- GitHub: Tamdoma/tamdoma-framework#703
- GitHub: Tamdoma/tamdoma-framework#704
- GitHub: Tamdoma/tamdoma-framework#707
- Operator: door message 2026-11-19 (chart-issues arguments), mid-turn message 2026-11-19, late message 2026-11-19T01:23:02Z

## Source: Tamdoma/tamdoma-framework#694

# arch-create-ia v4 output drops the Page Summary and Template Registry, and page-plan.yaml carries no TYPE or pageType

Source: Tamdoma/tamdoma-framework#694
URL: https://github.com/Tamdoma/tamdoma-framework/issues/694

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

The IA tells every later phase, in one place an agent or script can read directly, the type of each page: a one-off custom page, a page on a shared template (and which template), or a secondary prose page. Agents should not have to re-parse tree rows to learn it.

## Observation

The v4 information architecture no longer states which pages are custom, which share a template, and what each template is. The pre-v4 IA for Buffalo Exterminators (`.spec/workspaces/website/deliverables/architecture/ia/buffalo-exterminators.md`, 2026-11-12) had three parts that later phases used for this:

- a `## Page Summary` table: count per `TYPE / pageType` and the pages in each template type (line 167)
- a `## Template Registry` table: chrome and content area per pageType (line 507)
- one `## <TYPE> Template` section per template type, plus the CUSTOM pages listed one by one (lines 520-679)

The v4 output has none of them. The recorded v4 Buffalo IA (`.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/ia.md` in the framework repo) has only Legend, Page Hierarchy and Handoff Notes. TYPE and pageType survive only as columns 3 and 4 of each prose tree row. `page-plan.yaml`, the machine contract later phases read, has strict keys and no type field.

Reporter wants the type tokens back so later phases know what a custom page is, what a custom template is and which pages share a template, and wants the result to be more efficient for agents than the old prose sections.

## Location

- `arch-create-ia` output: `kit/architecture-template-physical-location-business.md` (and the other `kit/architecture-template-*.md` files), `subroutines/output/site-tree-diagram.md`
- Page plan contract: `.claude/skills/arch-create-ia/kit/contracts.md` `## Page Plan` (keys `route`, `page_role`, `pages`, `services`, `reads`, `offices`, `locks`, `office`, `area`, `parent`; "Keys are strict")
- Local website blueprint, phases `information-architecture` and later (wireframing, write-content, design-create-compositions, dev-build-astro)

## Reproduction

1. Run `arch-create-ia` v4 on a local business (the recorded Buffalo run is enough).
2. Look for a page summary, a template registry or per-template sections in `ia.md`, or a type field in `page-plan.yaml`.
3. None exist. The only type data is the TYPE and pageType columns of each tree row.

Frequency: every v4 run.

## Expected behavior

See the operator decision above.

## Urgency

Medium. Later phases still run, because they parse the tree columns. But design-create-compositions plans bespoke compositions for CUSTOM pages and shared compositions per template type from that classification. The per-template chrome and content-area guidance the old registry gave is gone. Workaround: later phases parse the TYPE and pageType tree columns.

## Suspected cause

Suspected (agent): the v4 rewrite made `page-plan.yaml` the machine contract, with `page_role` as its only classification and a strict key list. The `page_role` to TYPE table in `contracts.md` is many-to-one in places (`utility` allows CUSTOM or SECONDARY, `city_service` allows SERVICE or SERVICE-LOCATION, `gbp_landing_page` allows HOME or LOCATION), so the plan alone cannot tell custom from template. The kit templates dropped the Page Summary and Template Registry sections. Each consumer now re-parses prose rows on its own:

- `write-content/scripts/map-unit-types.ts:98-100` (`parseIaRows`)
- `arch-create-wireframe/scripts/plan-units.ts:28` (types from `parseIaRows`) and `_shared/libraries/wireframe/wireframe.ts:393` (`resolveStem` keys on `template_type` CUSTOM)
- `design-create-compositions/subroutines/prep/page-planner.md:86` (reads the pageType column)

Whose view: reporter (missing tokens) and agent (cause).

Files read: the installed copies in Tamdoma/buffalo-exterminators at framework release 33ddfafc: `arch-create-ia/kit/contracts.md`, `arch-create-ia/scripts/ia-plan.ts` (`ROLE_TYPES`), the consumer files above, and the framework repo fixture `ia-spine/ia/buffalo/run/ia.md` and `page-plan.yaml`. These are installed copies, not the destination source.

Not inspected: the git history of the kit templates (when the sections were removed and why), and whether dev-build-astro or dev-build-emdash read the old Template Registry.

Related reports: none found. Searched Tamdoma/tamdoma-framework with all states for "template registry" (limit 8) and "pageType page-plan" (limit 8), plus the filing account's issues since 2026-11-16 (limit 30). #620 changed the same IA contract but covers URLs only.

## Source: Tamdoma/tamdoma-framework#696

# Local page keywords keep "near me" plus the place, service hubs get no wider area, and geo service pages get no keyword rule

Source: Tamdoma/tamdoma-framework#696
URL: https://github.com/Tamdoma/tamdoma-framework/issues/696

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

- One main keyword per service across all offices, never a "near me" variant.
- `/<service>`: main keyword + wider area (market region).
- Location page: homepage term + location. Location service page: main keyword + location.
- Geo page: homepage term + geo area. Geo service page: main keyword + geo area.

## Observation

On the Buffalo Exterminators IA redo (3 offices: Buffalo, Niagara Falls, Sanborn, 12 services, 25 geo areas), `phrases.yaml` picks a head term per service per office. Some picks carry "near me", and the picks differ between offices for the same service. Examples from the current run:

- mice: Buffalo "mouse exterminator near me", Niagara Falls and Sanborn "mouse exterminator"
- mosquitoes: Buffalo and Niagara Falls "mosquito exterminator near me", Sanborn "mosquito exterminator"
- bees: Buffalo and Sanborn "bee removal near me", Niagara Falls "bee removal service"
- wasps: Sanborn "wasp exterminator near me", the other two "wasp exterminator"

The IA keyword cells then append the place to whatever the head term is. The reference recording `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/ia.md` shows the result:

- `/mice/buffalo-ny` → "mouse exterminator near me buffalo"
- `/rodents/niagara-falls-ny` → "rodent control near me niagara falls"
- `/ants/sanborn-ny` → "ant exterminator near me sanborn"
- `/bees/buffalo-ny` → "bee removal near me buffalo"

Nobody searches "X near me buffalo". These are not real target keywords.

Operator's rule, stated for this report:

- Keyword research's job is to find the main variant of each service keyword: bed bug exterminator, rodent exterminator, ant exterminator, bee removal, cockroach exterminator, and so on. That part works.
- Top-level service pages (`/<service>`) target the main keyword plus the wider area (the market region, for example "Western New York" or "Buffalo Niagara"), not a city and not the bare term.
- Location pages target the main keyword plus their location. Location service pages target the service's main keyword plus their location.
- Geo pages and geo service pages (service × town) do the same: main keyword plus the geo area.
- "near me" variants are never the target keyword.

## Location

- `arch-research-keywords`: `scripts/keyword-research.ts` `localHeadTerm` (about lines 668-677) picks the head term per office. `subroutines/mapping/group-terms.md:29` counts "near me" as a provider-seeking marker (T1), so "near me" terms qualify as head terms.
- `arch-create-ia`: `kit/contracts.md` "Keyword Cells" (about lines 229-233):
  - hub and offering pages hold their bare query
  - a city landing page holds the homepage term plus the city, and a geo page holds the homepage term plus the area
  - a city service page holds its head term plus the city
  - there is no rule for geo service pages (service × geo area)
- `phrases.yaml` `homepage.region` is null in this run, even though `facts/market.yaml` lists the regions Western New York and Buffalo Niagara.

## Reproduction

1. Run `arch-research-keywords` on a local multi-office business where the top-volume variant of a service in some office is a "near me" term.
2. Run `arch-create-ia`.
3. Read the city service keyword cells in `ia.md`.

Seen in the Buffalo Exterminators run (2026-11-18) and in the framework's ia-spine Buffalo recording.

## Expected behavior

See the operator decision above.

## Urgency

Every location service page whose head term has "near me" gets a keyword nobody searches, and the hubs target a term with no area. The keyword cells feed titles, H1s and content targeting downstream (wireframing, seo-planning, write-content), so the error spreads to every later phase. Workaround: the operator corrects the keyword cells by hand at the IA checkpoint.

## Suspected cause

Agent view, supported by the files read:

- Head terms are chosen per office by volume, and "near me" passes the provider-seeking test (group-terms T1). Nothing removes "near me" before the term becomes a page keyword, and nothing makes the term the same across offices. In thin offices most terms tie at 10, so the pick between "near me" and plain variants comes down to a tie-break.
- The IA Keyword Cells rule appends the place to the head term as is, and gives hubs the bare term. The rule has no notion of the wider market region for hubs, and no case for geo service pages.

Files read: `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (around 668-743, 857), `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md:29`, `.claude/skills/arch-create-ia/kit/contracts.md:215-245`, the fixture `ia/buffalo/run/ia.md`, and the client's `phrases.yaml`. These were read in the consumer repo's installed copy at framework release 33ddfafc, which is not the destination source.

Not inspected: how `city_phrase` reads are scored, `mapping/title-suggestions.md` beyond line 29, and whether seo-planning or write-content rewrite the keyword before use.

Related reports: Tamdoma/tamdoma-framework#694 (IA output drops TYPE, pageType and the Page Summary; same IA output, different defect). No covering report found. Searched Tamdoma/tamdoma-framework, all states: my issues since 2026-11-16 (limit 30), "keyword cells near me" (limit 10) and "city service page head term" (limit 10).

## Source: Tamdoma/tamdoma-framework#697

# Keyword research picks the wider-area region by volume alone and refuses regions that name an office city, so a region covering every office is dropped

Source: Tamdoma/tamdoma-framework#697
URL: https://github.com/Tamdoma/tamdoma-framework/issues/697

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

- Pick the region that covers every office. Among those, pick the one people know and search the most.
- When volume cannot separate them (all null or tied), still pick by coverage and familiarity rather than dropping to no region.
- When no single region covers every office, keep both regions.
- A region whose name contains an office city is not refused just for that, if it covers every office.
- The chosen region is recorded in `phrases.yaml` for the IA hub keyword cells (#696), not only for the homepage.

## Observation

Buffalo Exterminators has 3 offices: Buffalo, Niagara Falls and Sanborn. `facts/market.yaml` lists two regions, Western New York and Buffalo Niagara. Both regions cover all three offices.

In the keyword run (`plan.yaml`):

- `regions:` keeps only Western New York, measured as "pest control western new york".
- `refused_regions:` drops Buffalo Niagara with `office_city: Buffalo`, because the region name contains an office city.
- `phrases.yaml` `homepage.region` is `null`, because the only region phrase came back with no volume.

A follow-up volume pull on 2026-11-18 (Google Ads, New York state 21167) for the main keyword plus each region form returned almost nothing:

- "pest control wny" 10, "bee removal wny" 10
- every other "<term> western new york", "<term> western ny", "<term> wny" and "<term> buffalo niagara" returned null, below the Ads reporting floor
- the terms were pest control plus the 12 service main keywords

So the region choice cannot be decided by volume, and the process ends with no region at all.

Operator's rule, stated for this report:

- The wider area should be the region that covers all of the business's locations if possible, and the one people know and search the most.
- If no single region does that, use both.

This feeds #696: top-level service pages should target the main keyword plus this wider area.

## Location

`arch-research-keywords`:
- `scripts/keyword-research.ts` about lines 397-408 (`regions` / `refused_regions`: a region is refused when its name contains an office city)
- about lines 761-767 (homepage region: sorted by volume only, and null when the top region phrase has no volume)

Inputs: `.spec/shared/business/facts/market.yaml` `regions`. Setting: `region_limit`.

## Reproduction

1. Run keyword research for a multi-office local business whose market regions include one named after an office city, such as "Buffalo Niagara".
2. Read `plan.yaml` `regions` / `refused_regions` and `phrases.yaml` `homepage.region`.

Seen in the Buffalo Exterminators run on 2026-11-18.

## Expected behavior

See the operator decision above.

## Urgency

With no region, service hubs have no wider-area term to target, and the homepage falls back to the bare main term. Workaround: the operator picks the region by hand at the IA checkpoint. For Buffalo Exterminators it will be Western New York, which covers all offices, is the familiar local name and has the only nonzero reading ("wny").

## Suspected cause

Agent view, supported by the files read:

- Region selection only serves the homepage term and uses volume as the only signal.
- The office-city word match refuses regions to avoid clashing with a city page, but it also removes regions that cover every office.
- There is no coverage or familiarity test, and no "both" outcome.

Files read: `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` around 397-427 and 755-768, the client's `plan.yaml` (`regions`, `refused_regions`), `phrases.yaml` (`homepage`), and the volume answer `.spec/workspaces/website/deliverables/architecture/keywords/page-terms/answers/search-volume-129fb5bfdf2d62cf.json`. These were read in the consumer repo's installed copy at framework release 33ddfafc, which is not the destination source.

Not inspected: whether `region_limit` or market-record docs define region coverage, and how the IA uses `homepage.region`.

Related reports: Tamdoma/tamdoma-framework#696 (hub pages get no wider-area keyword; this report covers how the region is chosen). No covering report found. Searched Tamdoma/tamdoma-framework, all states: my issues since 2026-11-16 (limit 30), "refused_regions region" (limit 10).

## Source: Tamdoma/tamdoma-framework#703

# Local IA plans no service-in-geo-area pages and no commercial segment pages; operator-added ones fail check-page-plan with SERVICES_MISMATCH and READS_MISMATCH

Source: Tamdoma/tamdoma-framework#703
URL: https://github.com/Tamdoma/tamdoma-framework/issues/703

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19): commercial segment pages, settled, not open for redesign

Scope: this decision covers the commercial segment (facility) pages only. The service-in-geo-area part of this issue stays open.

Reached after consulting Fable 5.2 (high) and Gemini 4 Neon (high). New fact: the 8 facility pages were typed `INDUSTRY | INDUSTRY` with `page_role: offering` on the IA targeted route. Every check passed them until write-content prep, where `map-unit-types.ts:58` refused them (`UNMAPPED_IA_PAGE`, LOCAL scope), four phases late. Log: `logs/writing/write-content/2026-11-19-buffalo-content-writing-prep.md`.

Ruling: on a local site, a service sold to one customer segment (restaurants, healthcare, warehouses, schools, offices, government, multifamily) is a service page. TYPE `SERVICE`, `page_role: service`, wireframe stem `service` (`_shared/libraries/wireframe/wireframe.ts:374`), writer `service-page` (`map-unit-types.ts:55`). It is never INDUSTRY.

Implement exactly this (two edits):
1. `arch-create-ia/scripts/ia-plan.ts:399-402`: refuse a tree row whose TYPE `classify()` (`write-content/scripts/map-unit-types.ts:144`, already imported at `ia-plan.ts:39`) cannot map in the plan's scope, with the existing `UNMAPPED_IA_PAGE` code. The writer's mapping stays the single source of which TYPEs each scope allows, so the IA and the writer cannot disagree.
2. `arch-create-ia/kit/contracts.md:19`: SERVICE reads "Service page, including a service sold to one customer segment", with `page_role: service`.

Boundary, enforced by edit 1 both ways:
- National: INDUSTRY stays (`contracts.md:30`, `map-unit-types.ts:58`). It needs vertical records (`write-content/subroutines/units/industry-page.md:118-151`).
- Ecommerce: no INDUSTRY. A "for restaurants" page is a COLLECTION, writer `category-page` (`map-unit-types.ts:62`).

Rejected (do not reopen): a scope-split copy of `ROLE_TYPES` (a second table that can drift from `classify()`), scoping `ALL_BASE_STEMS` in `wireframe.ts:391` (the IA refusal already keeps wrong TYPEs out, so it would guard nothing), mapping local INDUSTRY to `service-page` (keeps the wrong type upstream), a new local TYPE or role for segments (SERVICE already does the job).

Evidence: on scratch copies of the Buffalo Exterminators files, retyping the 8 rows to SERVICE gave `check-page-plan.ts` no new problems, and `map-unit-types.ts` then failed only on `/thank-you` and `/form-error` (separate issue).

Done test: a local plan with an INDUSTRY row fails `check-page-plan.ts` with `UNMAPPED_IA_PAGE`. A national plan with INDUSTRY passes. Local segment rows typed SERVICE map to `service-page`.

## Observation

Buffalo Exterminators (3 offices, 12 services, 25 geo areas) needs two page families the new local process never plans:

1. **Service-in-geo-area pages** (pest-in-town): bed bugs and cockroaches in each of the 25 geo areas, plus rats in North Buffalo and mosquitoes in Amherst, for 52 pages at `/<service>/<town>-ny`. The client asked for them, and the old site ranked with them.
2. **Commercial segment pages:** a hub at `/commercial-pest-control` and 8 facility pages (restaurants-hospitality, healthcare-assisted-living, industrial-manufacturing, warehouses-distribution, retail-offices, schools-public-facilities, government-buildings, multifamily-housing) from the services records.

`arch-research-keywords` only writes page keys for home, city, city/service and service. `arch-create-ia` v4 only plans those plus geo pages, so neither family appears.

The operator added them on the IA `targeted` route (2026-11-18). After that, `check-page-plan.ts` exits 1 on every pest-in-town route:
- `SERVICES_MISMATCH /bed-bugs/alden-ny: services must be []` (52 routes)
- `READS_MISMATCH /bed-bugs/alden-ny: reads must be []` (52 routes)

The check works out `services` and `reads` only from the `pages` keys in `phrases.yaml`. A route with no page key must therefore hold no services and no reads, which leaves a pest-in-town page with no evidence for wireframing. The 9 commercial pages pass, because they hold no reads (page_role hub and offering, TYPE CUSTOM and INDUSTRY), but their wireframes will be facts-only.

The wireframe library still has a base stem for this page family: `SERVICE-AREA-COMBO: 'service-area-combo'` in `_shared/libraries/wireframe/wireframe.ts` (BASE_STEMS.local). No IA step produces it.

Operator's method, used locally for this run:
- **Volume:** measure the main keyword plus the town for every pest-in-town page, in both the "<term> <town>" and "<term> <town> ny" forms, and keep the higher. For Buffalo this was one DataForSEO search-volume task at New York state.
  - Most of these terms returned null. Bed bugs register 10 in Hamburg, Lancaster, Williamsville, Tonawanda and Lockport only.
- **Sections:** a pest-in-town page takes its sections from its office's service-location page. In practice the entry holds the same read as `/<service>/<office>` (for example `/bed-bugs/amherst-ny` holds the Buffalo bed-bug read). This works the same way a geo page borrows its office landing read.
- **Commercial pages:** facility terms were measured ("commercial pest control" 590, "apartment pest control" 210, "restaurant pest control" 170 statewide; nearly nothing with "buffalo"). The pages have no Google read, so they are facts-only.

## Location

- `arch-research-keywords`: `scripts/keyword-research.ts` builds the `pages:` keys (home, city/*, city/*/<service>, service/*). It has no service × geo-area or segment keys.
- `arch-create-ia`: `scripts/ia-plan.ts` `entryProblems` (about lines 380-395) works out `services` / `reads` from `pages` keys, with a borrow only for `geo_area`. `ROLE_TYPES` has no role for a service × area page other than `city_service`.
- `_shared/libraries/wireframe/wireframe.ts` BASE_STEMS.local `SERVICE-AREA-COMBO` (unused by the IA).
- Client records: `.spec/shared/business/goals/client-requested-pages.md`. Volumes: `.spec/workspaces/website/deliverables/architecture/keywords/page-terms/page-terms.yaml`.

## Reproduction

1. Run keyword research, competition reads and `arch-create-ia` for a local business with geo areas and a client request for service-in-area pages.
2. Add those pages to `page-plan.yaml` with the office service read.
3. Run `check-page-plan.ts`.

Seen in the Buffalo Exterminators run on 2026-11-18 (`logs/architecture/arch-create-ia/2026-11-18-buffalo-ia-client-pages.md`).

## Expected behavior

- Keyword research can plan service × geo-area pages when the records ask for them, and measures each one's main keyword plus the town (both forms).
- The IA plans them under their service and office, with their own role or TYPE (for example SERVICE-AREA-COMBO). Each borrows the office's service-location read, the same way a geo page borrows the landing read, and `check-page-plan.ts` accepts that borrow.
- The IA can plan segment or facility pages from the services records (commercial categories), with a keyword rule and a defined evidence source.

## Urgency

Client-requested pages cannot pass the IA check, so every such project ends the IA phase PARTIAL and needs operator overrides. Without a sanctioned borrow, the pages either lose their evidence or fail the check. Workaround used here: the additions keep the office read and the refusals are recorded under IA Handoff Notes Open.

## Suspected cause

Agent view, supported by the files read:

- The v4 local process is built around one Google read per page key, plus a single borrow for geo pages.
- Page families with no own read and no page key were left out, apart from geo pages. The old 3-level combo pages (removed with #620's URL rule change) had no v4 replacement.

Files read: `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (ROLE_TYPES 80-94, plan shape 96-108, entryProblems around 380-405, geoProblems 465-470), `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` 1-90, `.claude/skills/_shared/libraries/wireframe/wireframe.ts` 370-403, `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (page building around 740-860, partly). These were read in the consumer repo's installed copy at framework release 33ddfafc, which is not the destination source.

Not inspected: `kit/process-local.md`, how the v4 wireframe finalize treats a stem whose pages span two template types sharing one read, and write-content handling of INDUSTRY on a local site.

Related reports: Tamdoma/tamdoma-framework#620 (closed URL-rule change that removed 3-level combo pages; this is the missing v4 replacement), #696 (keyword rule for geo service pages), #694 (TYPE/pageType missing from page-plan.yaml). No covering report found. Searched Tamdoma/tamdoma-framework, all states: my issues since 2026-11-16 (limit 30), "SERVICE-AREA-COMBO", "service area combo pages", "sharingAllowed MERGE_REFUSED" (limit 10 each).

## Source: Tamdoma/tamdoma-framework#704

# check-page-plan refuses a multi-office site whose homepage is its main office landing page (MERGE_REFUSED home + city)

Source: Tamdoma/tamdoma-framework#704
URL: https://github.com/Tamdoma/tamdoma-framework/issues/704

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

On this site `/` is the Buffalo office landing page, and there is no separate `/locations/buffalo-ny`. Navigation lists `/` as the Buffalo location.

On a multi-office site, `/` can be the landing page of one office, when that office's live landing URL is `/` or the operator records the decision (for example in `goals/homepage-*.md`). The other offices keep `/locations/<office>`. The check accepts `home` plus exactly one `city/*` page on `/`.

## Observation

Buffalo Exterminators has 3 offices: Buffalo, Niagara Falls and Sanborn. The homepage `/` ranks well today, and the Buffalo Google Business Profile links to it.

The operator decided that `/` is the Buffalo office landing page, and that there is no separate `/locations/buffalo-ny`. Navigation lists `/` as the Buffalo location. A separate Buffalo page would compete with the ranking homepage, and the homepage cannot be rewound.

`arch-create-ia` v4 planned this: `/` has page_role `gbp_landing_page` and holds the pages `home` and `city/buffalo`. `check-page-plan.ts` then exits 1 with:

`MERGE_REFUSED /: home, city/buffalo may not share a route; only a merged pair at one level shares one`

The IA run therefore ends PARTIAL on every rerun. That includes the targeted route, which tries to get every check to exit 0 before it returns.

## Location

`.claude/skills/arch-create-ia/scripts/ia-plan.ts` about lines 365-368, `sharingAllowed`. It lets `home` share a route with a city page only when `cityPages.length === 1`, that is, a single-office site.

Elsewhere, `ROLE_TYPES.gbp_landing_page` already allows TYPE HOME, and `kit/contracts.md` (around line 86) says an office landing page keeps the live URL the records list.

## Reproduction

1. Run `arch-create-ia` for a local business with 2 or more office cities.
2. Put `home` and the main office's `city/<city>` page on `/` (page_role gbp_landing_page).
3. Run `check-page-plan.ts`.

Seen 2026-11-18 (`logs/architecture/arch-create-ia/2026-11-18-buffalo-ia.md`).

## Expected behavior

See the operator decision above.

## Urgency

Every multi-office client whose ranking homepage serves as the main office page ends the IA phase PARTIAL. The orchestrator log then carries LOG_RESIDUE. Workaround: the operator records the refusal under Handoff Notes Open and keeps the plan.

## Suspected cause

Agent view: `sharingAllowed` treats home + city sharing as a single-city shortcut. It has no case for a multi-office site where the homepage is one office's GBP landing URL, even though the GBP records and the page role already support it.

Files read: `.claude/skills/arch-create-ia/scripts/ia-plan.ts` 80-94 and 360-382 in the consumer repo's installed copy at framework release 33ddfafc, which is not the destination source. The client record is `.spec/shared/business/goals/homepage-buffalo-landing.md`.

Not inspected: whether `plan-pages.ts` or the wireframe stem rules treat a gbp_landing_page on `/` differently. `resolveStem` returns `home` for `/`.

Related reports: Tamdoma/tamdoma-framework#703 (other check-page-plan refusals in the same run). No covering report found. Searched Tamdoma/tamdoma-framework, all states: my issues since 2026-11-16 (limit 30), "sharingAllowed MERGE_REFUSED" (limit 10).

## Source: Tamdoma/tamdoma-framework#707

# seo-planning takes each page's Target Keyword from its competition read query, not the IA keyword cell, so titles and H1s miss the page's place

Source: Tamdoma/tamdoma-framework#707
URL: https://github.com/Tamdoma/tamdoma-framework/issues/707

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19): settled, not open for redesign

This decision supersedes the title-tag part of "Expected behavior" below. The example title tag there ("Amherst Bed Bug Exterminator, Gone in 1-2 Treatments | Buffalo Exterminators") is the old loose style and no longer applies. Reached after consulting Fable 5.2 (high) and Gemini 4 Neon (high) with web research: Google Search Central title links, Zyppy 80,959-title study, Ahrefs rewrite studies, SearchPilot and SplitSignal split tests, Whitespark.

Terms: "title tag" is the HTML `<title>`. "H1" is the main on-page heading. Never say "title" alone.

Implement exactly this:
0. **Separator rule, every title tag on every page of every website type:** segments are joined by ` - ` (hyphen with one space each side). Never `|`, `:`, `•` or brackets. State it as its own rule line in `on-page-elements-guide.md` and apply it in every scope subroutine and template that shows a title tag example.
1. **One title tag rule, all scopes**, stated once in `test-audit-technical-seo/libraries/on-page-elements-guide.md:127-130` (bound to all three planning subroutines at `SKILL.md:226-237`). Each scope subroutine keeps only its slot values. Delete the copies at `subroutines/planning/meta-tag-generation.md:144-151,173-177`, `national-meta-tag-generation.md:146-153,177-179,203`, `ecommerce-meta-tag-generation.md:146-153,178-180,207` and `kit/planning-meta-mapping-template.md:75-80`.
2. **Commercial pages: strict.** `[IA keyword words in keyword order] - [City, ST] - [ending]`, separator ` - ` (hyphen with spaces, not `|`).
   - Local commercial (home/office landing, service, service-in-location, geo, commercial and industry hubs): place is `City, ST`, written once, never twice. The ending is one site-wide short call to action, e.g. `Bed Bug Exterminator - Lockport, NY - Call Us Today!`.
   - National commercial (service, solution, industry, comparison, pricing): no place, ending is the brand.
   - Ecommerce product: product name first, no price, no category name, ending is the store. Category and collection: category keyword, ending is the store.
3. **Non-commercial pages** (about, contact, blog or guide, legal, functional), all scopes: loose, `[page name or headline] - [Brand]`.
4. **Length:** no length limit. Put everything that matters (keyword and place) in the first 50 characters. The ending may run past that, and truncation is acceptable. Remove the 60-character title tag failure (`test-verify/scripts/meta-plan-summary.js:7,23`, `test-verify/subroutines/verify/meta-content-coverage.md:74`) for title tags. Description caps are unchanged.
5. **H1: loose.** Aimed at the audience and persuasion. Contains every IA keyword word with the same meaning, in any order and word form. A two-letter state code is optional in the H1. Never claim what no business record backs. Operator examples are examples, not templates. H1 quality is model judgment, with no script check.
6. **One script check only**, in the existing planning gate `test-audit-technical-seo/scripts/check-seo-plan.ts` (repair loop at `SKILL.md:446`): when `primary_keyword` is not `-`, every keyword word appears in the title tag, ignoring case and punctuation. Skip `-` rows. Order, separator, `City, ST` form, ending and place-twice stay model judgment. A dry run on the Buffalo Exterminators meta-mapping (126 keyword pages) gave 0 false faults. It catches this issue's failure, a title tag naming the wrong place.
7. Prerequisite: the keyword source fix in this issue. `primary_keyword` is the IA keyword cell, not the read query.

Rejected (do not reopen): an H1 keyword check (90 of 126 false faults on live data), a place-twice check, a pixel estimate, a fixed character range or minimum, a brand tail for local sites, and the `|` separator. The last was rejected on operator choice after the Zyppy finding that pipes are rewritten about twice as often as dashes.

## Observation

In the Buffalo Exterminators IA (2026-11-18), each page's IA keyword cell holds the term it should rank for, e.g. `/bed-bugs/amherst-ny` "bed bug exterminator amherst", `/mice` "mouse exterminator buffalo ny". The operator asked what title these pages will get and expects the title and H1 to target that keyword, with tree names like "Bed Bugs in Amherst" being labels only.

The seo-planning meta mapping does not read the keyword cell. `test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:142` sets the Target Keyword to `page_brief.evidence.read.query`, the Google query of the page's competition read. write-content then takes `inputs.seo.h1` from that meta-mapping row (`write-content/subroutines/prep/extract-unit-specs.md:221`, `:780`).

Results on this project:
- `/bed-bugs/amherst-ny` and the other 51 pest-in-town pages hold their office's read, so their Target Keyword is "bed bug exterminator" (read `buffalo-new-york-united-states--bed-bug-exterminator.yaml`, `query: bed bug exterminator`, place Buffalo). The town is missing.
- `/mice` holds read `buffalo-new-york-united-states--mouse-exterminator-near-me`, `query: mouse exterminator near me`. The Target Keyword becomes the "near me" form the operator banned (see #696), not the IA cell "mouse exterminator buffalo ny".
- Geo pages borrow their parent's read (arch-create-wireframe plan-units), so a geo page gets its office's query, not "pest control <area>".
- Pages with no read (8 commercial facility pages, hubs) get `-`, though the IA gives them keywords like "restaurant pest control buffalo".

## Location

Phase seo-planning (test-audit-technical-seo planning, meta-tag-generation P1), feeding write-content seo.title / seo.h1. Upstream: arch-create-ia keyword cells (`kit/contracts.md` Keyword Cells).

## Reproduction

1. Local multi-office site with geo pages, service-in-town pages or "near me" head terms.
2. Run arch-create-ia; note the keyword cells.
3. Read meta-tag-generation P1: the Target Keyword is the read query, not the cell.
Frequency: every page whose read query differs from its IA cell. Read from skill text, not from a seo-planning run on this project.

## Expected behavior

The operator expects the page's IA keyword cell (main keyword + its place, approved at the IA checkpoint) to travel to seo-planning and write-content as the page's focus keyword. The read query is evidence for sections, not the page's keyword.

The focus keyword is a target, not a string to paste. The writer (title, H1, content) writes organic, persuasive text for the reader, a potential customer, that contains all the keyword's words, not necessarily verbatim or in that order. Example: focus "bed bug exterminator amherst" → H1 "Bed Bug Exterminator Serving Amherst Homes and Businesses" or title "Amherst Bed Bug Exterminator, Gone in 1-2 Treatments | Buffalo Exterminators". A forced exact-match line that reads badly to a customer is a failure, as is text that drops the place or the service words.

The current title rule already asks for this style (`meta-tag-generation.md` P2: names the page's main concepts and entities, "not necessarily as an exact match, and is persuasive"). What is missing is the transition: the IA keyword cell has no path into the meta-mapping row, `inputs.seo`, or the write-content unit as a named focus, so the writer never sees the approved keyword. Operator's statement (2026-11-18): the keyword "doesn't need to be verbatim passed to force the writer. It needs to tell the writer this is a focus, and then the writer writes something organic that contains that keyword", "something that contains all the words but in a persuasive way for the actual reader".

## Urgency

High for local sites: every geo page, every service-in-town page and every "near me" read gets titles and H1s without the page's own place, so pages for different towns share one target and the approved IA keywords are lost. Workaround: not provided; the operator would have to correct every meta-mapping row by hand.

## Suspected cause

Agent view: meta-tag-generation P1 was written when each page had its own read, so the read query stood in for the page keyword. Shared and borrowed reads (geo pages, operator-added service-in-town pages) and the IA keyword-cell rules from #696 broke that equivalence, and no step passes the IA keyword cell to seo-planning.
Files read: `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:130-150`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:221,780`, `.claude/skills/arch-create-ia/kit/contracts.md:225-236`, competition reads in the project. These are installed framework copies in the consumer repo (release 33ddfafc53), not the framework source.
Not inspected: whether `read-wireframes.ts` view or the meta-mapping template exposes the IA keyword elsewhere; whether a later step rewrites the title from the IA. A seo-planning run showing titles that use the IA cell would disprove this.
Related reports: #696 (keyword cell rules; its body assumes the cells feed titles and H1s, which this contradicts), #703 (service-in-geo pages hold borrowed reads), #603 (closed, e-commerce keyword overlap). Searched Tamdoma/tamdoma-framework, all states, "meta-tag-generation target keyword" and "read.query keyword cell", limit 8, plus own reports since 2026-11-16.

## Source: operator door message 2026-11-19

Door start message (2026-11-19, A's terminal t1xr, chart-issues arguments), verbatim:

I just pulled another series of issues. You will use 3 consultants: Slot B will be Claude Fable 5.2 on medium effort. Slot C will be AGY with Neon on high effort. And slot D will be Pi with Muse Wonderful 1.0 on high effort, which is default. Most of these issues are coming from the netreachconsulting herdr session, buffalo-exterminators space. We were fixing the problems directly in there today (me together with the m-buffalo-exterminators tab agent). So, if you need any clarifications, you can always ask that agent over there. You have my full permission. Some of these decisions have already been made. I need you to think about these problems  systemically From a systems thinking perspective, tell the consultants to do that as well. We need to fix things on a systemic level. For lifecycle implementation, use Opus 5.5 high effort as slot A. When you are done with one chart, give it to the w-framework agent so it can fire akrogon next. Full autopilot mode, including the signposts.

Mid-turn message (2026-11-19, same terminal), verbatim:

I'm going to sleep. You and the watcher agent have full autonomy over night. Don't let anything stop you from charting, implementing, and merging the issues. I should not be involved in this at all. You have my full permissions to do whatever is needed.

## Source: operator message 2026-11-19 (late, A's terminal t1xr)

Verbatim:

I forgot to add, if you find holes in my decisions, you can fight it and come up with better solutions. Thanks, good night!

## Agent findings

- Seed decision sections: account check run 2026-11-19 after pull 2026-11-19T01:05:22Z; author and every body editor `ivanjuras`, permission `admin`; no body edit at or after the pull time.
- Buffalo live evidence for fresh A (read 2026-11-19, old A): prep log `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/workspaces/website/logs/writing/write-content/2026-11-19-buffalo-content-writing-prep-3.md` "## Decisions" point 1 (#707 focus keyword: `inputs.seo.keywords` is the IA keyword cell, H1 from meta-mapping).
- From writer-follows-spec (A, 2026-11-19): `carry-wireframe-briefs.ts` will mark page-plan `geo_area` and `city_service` entries with `inputs.sibling_place` (seed #722). Pest-in-town pages (#703) get the mark when their page-plan entries carry a role that leaf adds a case for; that leaf owns adding the case.
- From writer-follows-spec (A, 2026-11-19): Buffalo's live page plan has `geo_area` entries with no `office`, `area` or `parent` (`.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml:13-16`), while the framework fixture's geo entries carry all three. The writer-follows-spec town mark stops with exit 1 on a `geo_area` entry with no `parent`.
