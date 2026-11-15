# Design: build-routes

## Binding decisions, verbatim

### build-routes (issues/chart/website-url-rule/forks/build-routes.md, Taken)

A's pick, 2026-11-14, under full autopilot (operator's words in CHART.md Mode record and INTAKE.md Provenance). These are A's answers, not operator words. Reply: `1d 2-fork 3a 4`. Final shape checked by B, C and D; the check's corrections are applied below.

- Q1 1d (not a listed option; all four slots after rebuttal): one root rest route file per named family, `src/pages/[...<param>].astro`. `<param>` is the template type with every character outside `[A-Za-z0-9]` replaced by `_`, case kept (`SERVICE-LOCATION` -> `SERVICE_LOCATION`); the step-2 writer derives the params over the resolved family set from `family-membership.ts check` and gives a later family whose param clashes a numeric suffix, so no route file replaces another. Each file's `getStaticPaths` emits its own family's members at their writer-manifest IA routes (`loadWriterManifest` `route`), the param value being the route without outer slashes. One family per route file, so `checkCompositionParity` keeps presence and render-order checks unchanged. Page-assembly step 2 names this file; step 8 records the member's IA route as the binding `route`; whole-skill-default Membership branching points to step 2; Service Page Template links use members' recorded routes or the route projection hrefs, never `/services/${slug}`. Collections and `src/data/<family>/` stay data names, and one page-assembly line says data folder names say nothing about routes. Exact-string duplicate routes among writer-manifest units are refused by the existing `DUPLICATE_ROUTE`; slash variants, finalize-generated routes and offer routes against members are open items for fork blocks. The leaf claims static `dist` output only. Signpost: 3a (fewer parts, no shared dispatcher or member-list pre-step) and 4a (no change to a blocking check). Rejected 1a: degrades every family's order check to presence only unless a blocking check is rewritten; 1b: two placement modes and a remaining prefix derivation; 1c: keeps the derivation and cannot express `/<service>/<town>/`.
- Q2 its own fork, [emdash-routes](emdash-routes.md): leaving it out loses the `emdash-cms` extension on rule-built sites. Already converted sites stay out. Rejected out of chart: lost function; in the build leaf: unmeasured outside contract.
- Q3 3a: `has_child_pages` is true when the IA tree places deeper rows under the row, replacing path descent; depth is read by comparing each row's tree prefix length with earlier rows, never a fixed width; `strictDescendant` stays for `classify`. An input with no tree rows gets `false`, and the leaf names inventory-only relationship inference as outside its promise: no URL-descent fallback, no new refusal. The unit test asserting path descent for a flat inventory changes with the code. Breadcrumb trail sources stay out of this chart (no producer names one today), except the schema template's BreadcrumbList parent placeholder reads as the IA parent. Rejected 3b: two sources for one fact; 3c: hubs lose Overview copy.
- Q4: change route and href examples in write-content `kit/templates.md`, `kit/quickref.md`, `prep/init-manifest.md`, `prep/extract-unit-specs.md`; design-create-compositions `SKILL.md`, `kit/contracts.md`, `prep/page-planner.md`; dev-build-astro `libraries/content-separation-patterns.md`, `prep/shared-data-prepass.md`, `phases/whole-skill-default.md`, `phases/page-assembly.md`; test-audit-technical-seo `kit/schema-recommendations-template.md` (URL, `@id`, BreadcrumbList parent). Copyable format fields keep concrete root slugs (`/bed-bugs`) and the hub at `/services`; no file outside arch-create-ia `kit/contracts.md` gains rule prose. arch-create-ia templates and `output/site-tree-diagram.md` go to the rule-shape leaf, which nests root services under the hub row (Q3 depends on it). dev-build-astro `kit/README.md` and `kit/quickref.md` EmDash entry-route notes go to emdash-routes. Stay: fixtures, recordings, proof seeds, `src/data/services/` and other data names, design-create-components `kit/`, `docs/`.

Binding avoidance mechanisms carried into leaves: params derived over the resolved family set (Q1); route from the writer manifest, never a prefix (Q1); one family per route file (Q1); relative tree depth and no URL fallback (Q3); no rule prose outside contracts.md (Q4).

### Corrections at leaf drafting and leaf review (A under full autopilot, 2026-11-14; slots/leaf-review-merged.md; recorded in forks/build-routes.md Taken)

- BR-1 / LR-2 (Q3, ratified by B, C, D; keyed on rows per D): if any parsed IA row carries a tree prefix, tree nesting decides `has_child_pages` for every row, whatever the heading (a tree under "Site Tree Diagram" reaches `parseIaRows` through its whole-text branch). If no row carries one, today's URL descent decides. The existing inventory hub test stays. Reason: the committed client-voice-spine recordings (`hooks/tests/fixtures/client-voice-spine/website/{happy,neutral,no-voc-approved,...}/01-prep`) ran write-content prep over the inventory-only fixture `website/inputs/ia/ia.md`. The recorded model stage consumed `has_child_pages: true` for the `/services/` hub and for `/`. Under Q3 as taken, those flip to `false`, which changes a recorded model stage's input and would need every client-voice-spine case re-recorded, with no production gain: no framework skill writes a Page Inventory IA (searched 2026-11-14), and every arch-create-ia template writes the tree. One source per input format is not two sources for one fact. A tree IA never consults URLs, and an inventory has no other relation. The avoidance mechanism "no URL fallback" now reads: no URL fallback for a tree IA.
- LR-5 (Q1 example): the param derives from the family key `family-membership.ts check` prints, the template composition's `templateType` lowercased (`loadCompositions`), so `service-location` gives `[...service_location].astro`. The numeric clash suffix stays (Taken Q1).
- LR-6: criterion 2 covers the owned static producer and link surfaces. `kit/emdash/*` and `test/route-source-fixtures/fail-template-href-from-slug/` (a deliberate bad case) are out.
- LR-7: the page-assembly Page File Strategy Gate's named-family row is part of criterion 1.
- LR-8 (Q4): the `test-audit-technical-seo/kit/schema-recommendations-template.md` edit leaves this leaf for leaf schema-route-examples (second issue, blocked by url-rule and build-routes). Its README trigger requires re-recording the schema-spine producers and the worker that builds from producer-local output, and the template has no BreadcrumbList placeholder, only one guideline line.
- LR-9: this leaf owns the stage-10 capture's fixture data (see Leaf architecture). A's reading: the strings encode the old product shape, like a test expectation (signpost 3a). The launch, consumer and copy mechanism stays, so this is test input, not new machinery. Measured 2026-11-14 (scratch script over every committed IA fixture): tree nesting changes no flag on any tree-format IA a recording consumed. Only the inventory fixtures differ (client-voice-spine `inputs/ia/ia.md`: `/` and `/services/`; `inputs/rewrite/ia/ia.md`: `/`).

### Signposts that bind this leaf (issues/chart/form-delivery/forks/signposts.md, Taken; copy in forks/signposts.md)

- 3a: one simpler part doing the same job. Tests that encode the old route shape change with the fix.
- 4a: fix the producer. This leaf changes no blocking check. `DUPLICATE_ROUTE`, `checkCompositionParity`, Check 18 and the href gate keep their rules.
- 5a: model behavior is proven by a recorded real run. A changed model-facing input means a re-record.
- 6a: fix forward. Built sites keep their route files.
- 7a: the writer manifest's `route` is the one record of a member's route. Bindings, links and examples derive from it.
- N1: paid proofs inside the session's USD 15 cap, each named before it runs.

### Exclusions

- EmDash conversion, `route-families.ts`, `kit/emdash/*`, the `kit/README.md` and `kit/quickref.md` EmDash entry-route notes (leaf emdash-routes). A rule-built site's EmDash conversion stops with `CONVERT_UNFIT` (`TEMPLATE_NO_ROUTE`) before any write until that leaf lands (blocks Taken, Sequencing).
- Slash-variant duplicates, offer-route collisions and page-map writer collisions (W2 to W4, leaf block-changes).
- arch-create-ia files and the URL Rule (leaf url-rule).
- Breadcrumb trail sources.
- `routeParent` and `sibling_heroes` (chart rewrite-sibling-check).
- The technical-SEO schema template and the schema-spine re-records (leaf schema-route-examples, LR-8).
- `kit/emdash/*` and `test/route-source-fixtures/fail-template-href-from-slug/` (LR-6).
- Fixtures other than the stage-10 capture data and recording, proof-harness seed routes, data folder names, design-create-components `kit/`, `docs/`.
- Dev-server route matching. The leaf claims static `dist` output only.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:

- Criteria 1, 2 and 6 are instruction text. Literal forms (`/services/${`, a `[collection]/[...slug]` file name in owned files) are refused by one bun test that walks the owned folders. The rest is judged by reading the diff.
- Criterion 3 is Astro and checker behavior across components. It runs a real `bunx astro build` over a small fixture site inside a test, the way `schema-spine.test.ts` stage 8 and `composition-spine.test.ts` stage 11 already do, and then runs the kit page-map writer and `checkCompositionParity`. The test writes the route files and data itself. That is test input, not machinery. Charting measured the Astro part (readiness proof 1) and the writer and checker part (readiness proof P1, slot B).
- Criterion 4 is the one model stage whose recorded output is the changed product. Stage 10 loaded `page-assembly.md` and wrote `src/pages/services/[...slug].astro`. `capture.ts` stage 10 hardcodes that path in the work item, the import depths in its objective (`../../data`, `../../layouts`, `../../components`) and the copy of the output, and the staged assembly manifest and spec pin `/services/<slug>/` with no per-member writer routes (leaf review B F3, C 3). The leaf updates those strings and gives the staged inputs per-member writer routes, then re-records once, never hand-patched. The stage-2 composition and stage-6 page data are data inputs that do not change. Both hardcoded reads in `composition-spine.test.ts` (stage-10 assertions and stage 11) are outdated expectations and change with the reason "route file per family, build-routes Q1".
- Recordings checked and left as they are (2026-11-14, leaf review B, C, D):
  - schema-spine worker: loads `page-assembly.md` but assembled only static pages (`index`, `contact`, `thank-you`, `services/drain-cleaning.astro`). The changed Named Template Types steps apply only to named families. Its producer inputs do not change in this leaf (LR-8).
  - context-delivery: classifies host context delivery of historical runs against stored verdicts, not route content.
  - client-voice-spine website prep and write, composition-spine stage-2, landing compose, page-planner and write-content: these stages loaded files whose route examples this leaf edits (write-content `kit/quickref.md`, `kit/templates.md`, prep files; design-create-compositions contracts). A's reading (LR-14): each stage copies routes from its IA or manifest input, its test asserts voice, composition or binding properties and never route spelling, and only route example strings change. The same files' route examples changed on 2026-11-12 (leaf website-final-hrefs, slash-free form) with these recordings kept. BR-1 keeps the one computed input (`has_child_pages`) these runs consumed. None declares a re-record trigger.
  - composition-spine stage-6 (dev-extract-batch): its session loaded `libraries/content-separation-patterns.md` and `prep/shared-data-prepass.md`, which criteria 2 and 6 edit (leaf final check D). Its output is page data keyed by section (`output/page-data/services/*.json` holds no route), its test asserts the dispatch, pins and section keys, and stage 10 reads that output as data. Only route example strings in those files change, so the recording is kept.
- New behavior shows one deliberate break turning its test red: the leaf puts two families in one route file once and sees criterion 3's no-WARN check fail. It also restores path descent for a tree IA once and sees criterion 5's tree case fail.
- Paid: `capture.ts --stage 10`, at most 2 invocations, under N1. Its `claude-sonnet-5-5` medium parent only dispatches the Skill. The dev-assemble-batch child that writes the route file runs at that skill's pin, `claude-opus-5-5` medium (`capture.ts` `skillPin`, `dev-assemble-batch/SKILL.md`), which matches the operator's N1 words for the model doing the work (LR-11). The keyword-intent grant used the same reading for `capture.ts --stage producer-ecommerce`.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (Named Template Types steps 2 and 8, data folder line, route examples).
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (Membership branching pointer, Service Page Template links at line 1048, route examples).
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`, `subroutines/prep/shared-data-prepass.md` (examples).
- `.claude/skills/write-content/scripts/map-unit-types.ts` (`has_child_pages`), `kit/templates.md`, `kit/quickref.md`, `subroutines/prep/init-manifest.md`, `subroutines/prep/extract-unit-specs.md` (examples).
- `.claude/skills/design-create-compositions/SKILL.md`, `kit/contracts.md`, `subroutines/prep/page-planner.md` (examples).
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` Page File Strategy Gate named-family row (LR-7).
- Tests and fixtures: `hooks/tests/map-unit-types.test.ts` (tree case for criterion 5), one new test for criteria 1 to 3 and 6, `hooks/tests/composition-spine.test.ts` (both stage-10 output reads), `hooks/tests/fixtures/composition-spine/scripts/capture.ts` stage-10 block (route file path, import depths, output copy path), `hooks/tests/fixtures/composition-spine/family/assembly/manifest.yaml` and the staged spec (per-member writer routes), `hooks/tests/fixtures/composition-spine/recordings/stage-10/` (LR-9).

State the change alters, and who relies on it:

- Binding `route` in batch results and `.page-map.json`. `composition-page-map-resolver.js` `routeFileFor` reads route files from bindings, so parity, overflow and Check 18 follow the bindings with no change. The page-map writer, sitemap finalizer and href gate read binding routes. With IA routes recorded, built routes equal IA routes.
- Root rest files beside static pages. A static page wins over a rest member with the same route, and Astro warns and exits 0 (readiness proof 1). The existing `DUPLICATE_ROUTE` refuses an exact-string duplicate among writer-manifest units before the build. Slash variants and finalize or offer routes stay as today until block-changes (exclusions).
- `has_child_pages` feeds `custom-page.md` Step 6 Overview. Tree IAs now give the hub its Overview. IAs whose rows carry no tree are unchanged (BR-1, LR-2).
- dev-build-emdash `route-families.ts` classifies families from `src/pages/<family>/[slug].astro` directories, so a root-route build reports `TEMPLATE_NO_ROUTE` and conversion stops before writes. Named limit until emdash-routes lands.

Interfaces (literal):

- Route file: `src/pages/[...<param>].astro`, `<param>` = the `family-membership.ts check` family key (lowercased `templateType`) with `[^A-Za-z0-9]` replaced by `_`, numeric suffix on a clash (`service-location` gives `service_location`). Astro refuses a hyphen in a param name ("parameter name must match /^[a-zA-Z0-9_$]+$/").
- Param value: writer-manifest route without leading and trailing slashes (`bed-bugs/amherst-ny`).
