# Intake: thin-and-geo-templates

## Scope

K3: geo pages have their own template, a collection section with 0 or 1 items has one declared thin state shown in the library and read by the review, and a section may take writer framing plus canonical items.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#797
- GitHub: Tamdoma/tamdoma-framework#805
- GitHub: Tamdoma/tamdoma-framework#818
- Operator: 2026-11-22 /chart-issues message in door t1xr

## Source: Tamdoma/tamdoma-framework#797

# geo_area pages take their parent page's wireframe stem, so town pages reuse the homepage or office template and render pointer copy as empty card grids and header-only tables

Source: Tamdoma/tamdoma-framework#797
URL: https://github.com/Tamdoma/tamdoma-framework/issues/797

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-21)

- This is systemic.
- Geo pages need their own template, similar to a location page or a location-service page.

Not in scope: rebuilding Buffalo Exterminators. The fix is for future projects.

## Observation

Buffalo Exterminators, local-business-website blueprint, client review on 2026-11-21. Town (geo area) pages read as filler or gibberish:

- `/locations/buffalo-ny/kenmore`, section "Pests we treat in Kenmore": "...and Bed bugs in Kenmore and Cockroaches in Kenmore each have their own page..." It is one centered paragraph inside a services grid with no cards.
- The same page ends with a "Pest control in Buffalo" section holding one link tile and an empty "Page / What's there" table.

Page template per page family (wireframe briefs under `deliverables/architecture/wireframes/buffalo-exterminators/wireframes/briefs/`):

- 25 pages have `page_role: geo_area` in `page-plan.yaml`.
- 16 Buffalo-office towns use the `home` template, because their parent route is `/`. They get the homepage section list and homepage components: services grid, local pests, service-area map, testimonials.
- 4 Niagara Falls towns use the `location` template, and 5 Sanborn towns use `location-sanborn`, the templates of their office pages.
- Geo service pages (`page_role: city_service`, for example `/bed-bugs/kenmore-ny`) share one template family with their service hub. For example, the `service-location-bed-bugs` family holds `/bed-bugs` and 27 town pages.

A DOM census of the built site (134 routes, headless Chromium) counted:

- 378 sections on 113 pages that render only a heading and an intro inside a card component with zero cards. By component: feature-blocks 221, services-grid 76, testimonials 55, local-pests 26.
- 20 pages with meta-page copy ("has its own page", "The main page covers...").
- 61 header-only tables on 58 pages.

Example from `/ants/niagara-falls-ny`: "What draws ants inside", then one sentence, "The main page covers the common species, including carpenter, odorous house, pavement and pharaoh ants."

## Location

- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:393-404` `resolveStem`: `if (entry.page_role === 'geo_area') return stemOfRoute(entry.parent.route);`. A geo page always takes its parent's stem. `BASE_STEMS.local` (`:370-379`) already has `'SERVICE-AREA': 'service-area'`, which this branch never reaches.
- `.claude/skills/arch-create-wireframe/kit/contracts.md:66`: "A `geo_area` page uses the stem of its parent route."
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts:50-54`: a geo page also borrows its parent's competition read as its evidence.
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md:40-47`: geo pages are typed `SERVICE-AREA`, `page_role: geo_area`, with `reads` set to the parent office home read and `parent.route` set to the office landing route.
- `.claude/skills/write-content/libraries/writer-brief.md:29-33,68`: town-page sections are at most two sentences that point to the parent page. This is the copy that lands in the borrowed card sections.

## Reproduction

Any local site with geo area pages under an office. Run IA, then wireframes. Every geo page's brief sits under its parent's stem folder, and composition binds it to the parent family's components. On this project it shows on all 25 town pages. Geo service pages show the same thin sections through their shared service family.

## Expected behavior

Per the operator decision above. Otherwise not provided.

## Urgency

High for every local site with geo pages. The pages look empty or broken to the client, and the copy reads as filler: thin sections, pointer sentences, empty tables. Workaround on this project: a compact component for heading-plus-pointer sections, and copy fixes. The template stays shared.

## Suspected cause

Supported hypothesis (agent, confirmed by operator). Geo pages have no section list or components of their own. The stem rule gives them the parent's template, which was designed for a page with full content (the homepage or an office page). The writer brief then tells the writer to keep geo sections short and point to the parent. Short pointer copy in sections built for cards renders as empty grids, lonely paragraphs and leftover tables. Contributing: the geo page borrows the parent's competition read, so its wireframe evidence describes the parent page, not a town page.

Whose view: both.

Files read: `_shared/libraries/wireframe/wireframe.ts`, `arch-create-wireframe/kit/contracts.md`, `arch-create-wireframe/scripts/plan-units.ts`, `arch-create-ia/subroutines/mapping/local-pages.md`, this project's `page-plan.yaml` and wireframe brief folders. Consultant triage (AGY Neon, Claude Fable) also pointed at `writer-brief.md:29-33,68` and at `unit-specs/kenmore.yaml:86-89` (required links with page-name anchor text).

Not inspected: how `city_service` pages get grouped with their hub into one family; whether `design-create-compositions` has its own geo rule; any satellite or national use of `geo_area`.

Related reports:
- Tamdoma/tamdoma-framework#703 (closed): local IA planned no service-in-geo-area pages. Same page family, different defect (page planning, not the template).
- Tamdoma/tamdoma-framework#724 (closed): write-content placed area facts as standalone town trivia. Related copy quality on the same pages.
- Searched `Tamdoma/tamdoma-framework`, all states: "geo_area stem" (limit 10) and the filing account's reports since 2026-11-19 (limit 40).

## Source: Tamdoma/tamdoma-framework#805

# Town pages shipped card sections with no cards or one card, the browser review then flagged the approved thin state as a library mismatch, and a repair split 10 templates into 49

Source: Tamdoma/tamdoma-framework#805
URL: https://github.com/Tamdoma/tamdoma-framework/issues/805

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) added a thin-state rule to the site's own library notes. That rule becomes canonical in the framework after the operator verifies the walk's results.

## Observation

Buffalo Exterminators, local-business-website blueprint, 2026-11-21.

- Template members share one composition and one card component per section. Members differ in item count. Town pages rendered collection sections (cards, steps, tiles, quotes, FAQ) with zero or one item.
- All extraction and build gates passed on those pages.
- A composition repair then split the 10 stem templates into 49 template files, 38 of them `templateType` SERVICE-LOCATION, with names such as `service-location-7.json` that match no wireframe stem. `family-membership.ts check` passed all 49. The split was reverted. Claude Fable, consulted during the walk, had advised it.
- The only thin-state rule that exists is in this site's library notes, written during the walk.

Second browser review, 2026-11-22 (test-verify log `2026-11-21-3758b46d-…md`):

- About 36 `library-match` findings (Claude Fable's count of the second review) were on thin states the site's notes approve (`_component-notes.md:113-116`). The reviewer compares against the library page and map only. `test-verify/subroutines/verify/finished-site-review.md:51` lists `_component-library.html` and `_component-map.json` and never `_component-notes.md`. The thin state is not a specimen in the library either.
- The note thin state has no length rule. Long content was crammed into one note card.

## Location

- `.claude/skills/design-create-compositions/kit/contracts.md:263`: "Required means shown" waiver.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:1030-1039`: the waiver in code.
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md:117`: split rule.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:51`: the review's design inputs, which omit `_component-notes.md`.
- `.spec/workspaces/website/deliverables/design/components/buffalo-exterminators/_component-notes.md:113-116`: the site-only thin-state rule.

## Reproduction

1. Bind a card component to a template section whose members have 3, 1 and 0 list items in their copy.
2. Run composition, extraction and build. All pass.
3. Open the 1-item and 0-item pages. One shows a one-card grid. The other shows an empty grid or a stray paragraph.

Frequency: every local site whose template members differ in item count.

## Expected behavior

The framework defines how a collection section renders with 0 or 1 item, the component library shows that state as a specimen, and the browser review reads it, so a correct thin state is not a finding. A template file that is not a wireframe stem fails the composition gate.

## Urgency

High. Every local site with town or service-in-town families is hit. Each layer guesses, and the guesses disagree.

## Suspected cause

Supported hypothesis: no framework rule covers a collection section with fewer than 2 items, so each layer guesses.

- `CC:263` lets a blank shown prop bound by `ref` pass when any body unit from that source renders, "so list and prose members of one template both pass". The code is `check-extracted-entries.js:1030-1039`. This came from #749 (closed), which fixed false failures on list-or-prose templates.
- The thin-state rule exists only in `_component-notes.md:113-116`. A search for thin-state wording in `design-create-components`, `design-create-compositions` and `dev-build-astro/kit` finds nothing.
- A section with nothing for a thin member cannot leave the page. `conditional: true` is judged only by whether the section marker exists (`.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:947-950`), the writer brief requires every section to keep its marker (`.claude/skills/write-content/libraries/writer-brief.md:32-33`), review cannot remove a marker (`write-review-copy/scripts/check-review-edit.ts:156`), and a heading-only section fails finalize (`check-extracted-entries.js:1029-1041`). So a thin member must render something in every bound section.
- `page-planner.md:117` splits a template only by wireframe stem. No gate refuses a split by item count, so a repair could write 49 files and pass.

Whose view: agent and Claude Fable group this as one mechanism. AGY Neon puts the `CC:263` waiver with the rendered-check gap, and folds the split into #797.

Left out of this report on purpose: finalize naming `dev-extract-batch` for a blank shown prop the copy never had (`bed-bugs-niagara-falls-ny` testimonials intro, dev-build-astro log `2026-11-21-7e768876-…md:9`) is the #750 mechanism, closed as completed on 2026-11-22. This site's framework copy predates that fix. Pointer copy on town pages from `writer-brief.md:32-33` is the #797 and #722 mechanism.

Files read: `CC` lines 255-268, `check-extracted-entries.js` lines 85-100 and 1015-1060, `candidate-binding.js:845-855`, `page-planner.md:110-120`, `_component-notes.md:108-115`, dev-build-astro log `7e768876`.

Not inspected: `composition-validator.md`, the 49 reverted files, `family-membership.ts check` code paths.

Related reports:
- Tamdoma/tamdoma-framework#750 (closed 2026-11-22, completed): finalize blamed dev-extract-batch, which includes `blank-shown`. It does not cover the thin-state rule or the split gate.
- Tamdoma/tamdoma-framework#797 (open): geo pages take the parent stem. It lowers how often town copy is thin. It does not add a thin-state rule.
- Tamdoma/tamdoma-framework#749 (closed): introduced the `CC:263` list-or-prose waiver.
- Tamdoma/tamdoma-framework#722 (open): writer pages come out thin. Copy side, not the render rule.
- Tamdoma/tamdoma-framework#719 (open): one local fact per geo page. Copy side, not the render rule.
- Searched "thin collection section", "blank-shown waiver", "single item card", "template split stem", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#818

# Thin town pages could not show their nearby-town links as tiles, because a composition section cannot take its heading from writer copy and its tiles from canonical route data

Source: Tamdoma/tamdoma-framework#818
URL: https://github.com/Tamdoma/tamdoma-framework/issues/818

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, 2026-11-22.

- The browser review flagged town pages whose service-area section was one sentence instead of town tiles.
- The town list exists as canonical route data (`location-family-routes`). The section's heading and intro come from writer copy.
- The compositions run found it could not bind both: "The service-area-map town tiles cannot be bound to `location-family-routes` without a component change and a composition contract change." (compositions log `2026-11-22-116e69d0-…md:25`). Its fix needs a `routes` prop on the component and a contract change that lets a route projection sit beside a writer source (same log, line 100).
- The thin town pages kept a one-sentence note with inline town links.

## Location

- `.claude/skills/design-create-compositions/kit/contracts.md:75`: "`content_source` or `dataSource`: Exactly one content authority." A `content_source` may list several writer sections, but it cannot be combined with a `dataSource`.
- `.claude/skills/design-create-compositions/kit/contracts.md:81`: the canonical projections, including `location-family-routes`.

## Reproduction

1. Bind a service-area section on a town template that needs a writer heading and intro plus the canonical town list as tiles.
2. The contract allows `content_source` or `dataSource`, not both.

Frequency: every local site with town or geo pages that show nearby towns.

## Expected behavior

A section can take its heading and intro from writer copy and its tiles from a canonical route projection.

## Urgency

Low to medium. Pages render. Thin town pages show a sentence where a designed list of towns belongs.

## Suspected cause

Supported hypothesis: the one-content-authority rule (`contracts.md:75`) has no case for writer framing plus canonical items.

Whose view: agent and the design-create-compositions run of this walk.

Files read: `contracts.md:70-85`, compositions log `116e69d0` lines 25 and 100.

Not inspected: `.claude/docs/canonical-data-sources.md`, the component's props.

Related reports:
- none found. Searched "dataSource content_source", "service area tiles", all states, limit 6.

## Source: operator 2026-11-22 /chart-issues

I just pulled a bunch of issues. Right now, we're only going to focus on the ones that are coming from the Buffalo Exterminators repository. These are the systemic framework issues. You need to get all of them, consolidate them, and categorize them, find the actual systemic problems, and then chart them out. You will use two consultants. Slot B will be Claude Code Fable 5.2 High Effort, and Slot C will be AGY Neon High Effort. Your task and the consultant's task is to find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible. Full autopilot mode, even the signposts. After every chart, nudge the w-framework watcher agent to start the process.

## Agent findings

See CHART.md and the opening map under the page-data-by-script chart, slots/map-A.md, map-B.md, map-C.md (2026-11-22).
