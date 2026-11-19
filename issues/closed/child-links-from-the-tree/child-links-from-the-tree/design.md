# Design: child-links-from-the-tree

## Binding decisions, verbatim

Copied from the chart `issues/chart/place-pages/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #711 (issues/chart/place-pages/forks/seed-decision-711.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

Operator constraint: the child-link section is not hard-coded into every site. It is a process option the operator turns on per project and per case.

Design (O1, smallest):
1. Add one pattern row `child-links` to `arch-create-wireframe/libraries/section-patterns.md`. `service-area-map` means "Coverage area visualization" (`:35`) and is the wrong id. The purpose text carries the heading rule below.
2. The operator enables it per stem with `required_sections: [child-links]`. A split stem (`base_stem`) covers a subset of parent pages. No entry means no section. An operator-added section takes the pattern purpose as its brief (`assemble-wireframes.ts:131`), and `required_topics.child-links` shapes it per project (`kit/contracts.md:278-290`).
3. `carry-wireframe-briefs.ts` writes the links when a route's sections hold `child-links`: every page-plan entry whose `tree_parent` is that route, or the `tree_parent` when the page has no children. They go into `inputs.internal_links`, which is exempt from `CANONICAL_SOURCE_VIOLATION` (`extract-unit-specs.md:250`).
4. The writer renders them as the `child-listing` table (link, one-line description), which the build already parses (`dev-build-astro/scripts/extract-template-family.ts:439-444`).

No new check: the `nav-closure` build gate already fails any indexable built page not reachable from `/` (`canonical-data-sources.md:32`).

Heading rule (in the pattern purpose, keyed on `office_type`):
- The heading names what the children are. Areas: "Bed bug treatment in the towns around Buffalo". Non-area lists: "Pests we treat", "Industries we serve".
- PLB may name the office as the base. Do not say customers come to the office: in field service the technician goes to the customer.
- SAB must not imply a place to visit, e.g. "We also serve customers in these areas".
- A page with no children links its parent under a different heading.

Rejected, O2: a new `child-page-routes--<page-route-slug>` projection fed by the page plan plus a heading binding. It makes a dropped link impossible but touches compositions, the validator (`design-create-compositions/subroutines/finalize/composition-validator.md:301`) and the build.

### Step 3 source: `tree_parent`

The page plan cannot give the child list. By contract, `parent` is always a `gbp_landing_page` route plus an optional lock (`arch-create-ia/kit/contracts.md:278`). So `/cockroaches/alden-ny` has `parent.route: /` (project `page-plan.yaml:643-652`), while the IA tree puts it under `/cockroaches` (`ia/buffalo-exterminators.md:96-99`). The contract already says link parents come from the IA tree (`contracts.md:92`). Read as written, step 3 would give `/cockroaches` and `/bed-bugs` no children.

Simplest fix: arch-create-ia writes `tree_parent: <route>` on every non-root page-plan entry, copied from the tree it already builds, and `check-page-plan` confirms it matches the tree. `parent` keeps its current meaning (link up to the landing page's lock). Step 3 then reads `tree_parent` instead of `parent.route`. A script reads one field, the IA markdown is never parsed, and the two meanings of "parent" stay apart.

Done when: Each parent page in the IA hierarchy ends, just before the footer, with a section linking every child page; children come from the IA page plan; a check confirms every non-nav page has an inbound link from its parent.

seed decision from Tamdoma/tamdoma-framework#711, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Child links (#711) (issues/chart/place-pages/forks/child-links.md, Taken)

A's picks under full autopilot, 2026-11-19, not operator words.

1. A's reading of the Done when: "a check" is the leaf's own proof (carry writes every `tree_parent` child of a route whose sections hold `child-links`, shown on fixtures) plus nav-closure at build for orphans; "each parent page" is proven on a fixture that enables `child-links` on every parent stem. Other reading: a new product gate comparing built links with the plan, which the same decision forbids ("No new check"). No stdout line (D).
2. Carry writes, for a route whose sections hold `child-links`: one `inputs.internal_links` row per page-plan entry whose `tree_parent` is the route, `{to_route, href, anchor_text: <child name>, keyword: <child keyword>, section: child-links}`, in plan order; a route with no children gets its parent row instead, tagged `section: child-links, rel: parent`, merged with the existing lock-parent link so each `to_route` appears once (lock fragment kept). Carry also writes `inputs.office_type` from the `offices[]` entry of the landing holding the page brief's `office`. The `child-links` pattern purpose in `section-patterns.md` carries the lock's heading rule and the table form (two columns: linked page name, one line on what it covers), and says pool-stems never adds it on its own (operator-only). The child-page bans in `write-content/kit/contracts.md` and `subroutines/units/custom-page.md` gain a `child-links` carve-out. The table parse is proven free through `extract-template-family.ts`; the composition binding stays unproven and is named so in the leaf. C's writer-brief routing rejected: the section brief is the pattern purpose (lock).

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 2 (B): before adding its rows, carry drops every existing `inputs.internal_links` row whose `to_route` is a child-links target or whose `section` is `child-links`, so prep's own link to a child and a second carry run (Rewrite Mode) leave one row per target.
- 2 (B, D): `inputs.office_type` is written only when the page brief holds `office`; it is absent otherwise (`/services`, `/locations`, a home that is not a landing), and the heading rule's non-office wording applies.
- 2 (C): the `child-links` row in `section-patterns.md` stays one table line with no `|` in its purpose (`wireframe-scripts.ts` `PATTERN_ROW`); the table form is described in words ("a two-column table: page name linked, one line on what it covers").
- 2 (C, D): the purpose names its rows' source ("one row per `inputs.internal_links` entry tagged `section: child-links`"), and `write-content/libraries/writer-brief.md` §7 gains one line defining the tag: a link row carrying `section: <id>` goes only in that section. Reason: no write-content text gave the tag a meaning, and unit files place links across body sections. The tag's meaning is general, the section's rules stay in the purpose (lock).

Correction 2026-11-19 after the second check (A's under autopilot; slots/final-check-2-{B,C,D}.md). These narrow or revert earlier corrections and add no mechanism:
- 2 (B): the `writer-brief.md` §7 tag line is dropped. The `child-links` purpose already names its rows ("one row per `inputs.internal_links` entry tagged `section: child-links`"), and it reaches the writer as that section's brief. Reason: a writer-brief change is model-facing input for every recorded writer case (signposts 4a), while the purpose reaches only projects that enable the section, and no recorded case does. C's concern (unit files place links across body sections) is covered by the purpose's direct instruction. The leaf proves the rendered worker context for a child-links spec carries it.

### Recordings and split (issues/chart/place-pages/forks/recordings-and-split.md, Taken)

A's picks under full autopilot, 2026-11-19, not operator words.

1. #710, #709 and #711 leaves regenerate script output by running the scripts (`plan-units.ts` route facts, assembly briefs) and make stage 6 formally stale by the README's literal trigger (plan-units output, kit/contracts.md and section-patterns.md prose). Effect on the model stage, investigated: pool-stems sees `office` on more pages and the §Local Area literal `<office>`; assembly maps any `locations/<segment>/` to the page's office, so recorded sidecars stay valid inputs; `child-links` is operator-only and no recorded case enables it. The re-record is deferred to claims-need-a-record, whose state gains blocked-by on the three leaves (C dissent kept). The #719 leaf re-records client-voice-spine local from S4 and SAB S2 under its own grant and waits for the operator's approval of that grant.
2. Four standalone issues, one leaf each: `page-sources-follow-the-office` (#710, no blocked-by); `page-briefs-name-their-area` (#709, blocked-by page-sources-follow-the-office: its topic takes the section source that leaf computes); `child-links-from-the-tree` (#711, blocked-by page-plan-carries-identity for `tree_parent`, `name`, `keyword`, and page-sources-follow-the-office for `PageBrief.office`); `area-facts-follow-the-place` (#719, blocked-by page-sources-follow-the-office and page-briefs-name-their-area for `office` and `area` on the brief).

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B, C): client-voice-spine `local/inputs/wireframes/` and `sab-inputs/wireframes/` hold flat stem lists with no page briefs, route facts or page plan, and `capture-local.ts --from` only resumes an interrupted run (C). The #719 leaf rebuilds those wireframe inputs in the current layout by running the wireframe scripts on synthetic inputs (free), then recaptures both cases from S1 under its grant (paid, waits for the operator). D said M10 holds; this correction rests on the B and C file facts.
- 1 (C): when #710 and #709 regenerate Buffalo stage 6 script output, `wireframes/buffalo/first/` regenerates alongside `run/`, or the stage 6 and 9 first-round checks fail.

Correction 2026-11-19 after the second check (A's under autopilot; slots/final-check-2-{B,C,D}.md). These narrow or revert earlier corrections and add no mechanism:
- 1 (C): the #719 fixture rebuild covers `local/inputs` and `local/sab-inputs`. Each gets a tree-form `ia.md`, a stamped `page-plan.yaml`, synthetic sidecars and the wireframe script outputs, and `capture-local.ts` passes `page_plan_path` to both cases. Sidecars are hand-written synthetic inputs, never recordings (B).

### Charting proofs (issues/chart/place-pages/forks/charting-proofs.md, Taken)

Observations only, recorded by A 2026-11-19.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the rows are mechanical with one right answer (page-plan `tree_parent`), proven by the carry CLI test with deliberate breaks. How the writer phrases the heading and descriptions is the model's choice, read by the reviewing seat on the rendered worker context. No write-content recording enables `child-links`, so no writer recording goes stale (forks/child-links.md correction after the second check). The `section-patterns.md` row is stage 6 model-facing prose by the fixture README's literal trigger, so stage 6 becomes formally stale. claims-need-a-record re-records it and is blocked by this leaf. No paid call.

## Held disagreements

- not a decision, the decision stands. Against forks/child-links.md 2. C: the writer brief should route `section`-tagged links, because unit files place `inputs.internal_links` across body sections (slots/final-check-C.md M5). State: A kept the rule in the pattern purpose (lock), dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/arch-create-wireframe/libraries/section-patterns.md` (`child-links` row), `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` (child rows, parent row, dedupe, `inputs.office_type`), new stage 8 cases in `.claude/hooks/tests/ia-spine.test.ts`, and a test over `dev-build-astro/scripts/extract-template-family.ts` for the `child-listing` table.

Interfaces: `inputs.internal_links[]` row `{to_route, href, anchor_text, keyword?, section?: 'child-links', rel?: 'parent'}`. `inputs.office_type?: 'plb' | 'sab'`, copied verbatim from the `offices[]` entry of the landing whose `office` the page brief names (`arch-create-ia/scripts/ia-plan.ts` `PLAN_ENTRY_SHAPE` `offices`), and the pattern purpose keys the heading rule on these values. The row fields `section` and `rel` are documented in the carry script's interface comment.

Exclusions: composition binding and compositions (design-create-compositions, unproven, named); nav-closure (unchanged); a new product gate (the lock forbids it); writer-brief.md (unchanged, see the held disagreement); the child-page ban carve-outs in `write-content/kit/contracts.md` and `subroutines/units/custom-page.md` (writers-write-full-unique-pages, accepted in its design; leaf review B: a kit change is writer input for every recorded writer case, signposts 4a). Consequence until that leaf lands: a project that enables `child-links` gives the writer the ban beside the section brief.

State changes and consumers: `carry-wireframe-briefs.ts` runs in write-content prep Step 5c after prep Step 5 and 6 wrote links, so dropped rows are rows prep wrote to the same targets (Open for the plan: the prep anchor of a dropped row versus the child's `name`). `lockLinks` keeps the lock fragment on the merged parent row. `assemble-wireframes.ts` `operatorSection` appends operator-added sections after the sidecar sections, which places `child-links` last in the stem list (Open for the plan: confirm no stem list ends with a section the build places after the footer). Prep Step 2.6b `CANONICAL_SOURCE_VIOLATION` exempts `inputs.internal_links` (lock point 3).
