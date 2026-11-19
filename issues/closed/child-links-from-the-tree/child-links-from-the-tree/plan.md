# Plan: child-links-from-the-tree

Slot A, plan.synthesis, 2026-11-19. Worktree `/home/ivan/.akrogon/worktrees/framework/child-links-from-the-tree`, base `6e5e75854`. Logs cited as `implementation/<file>` sit under this leaf folder.

## Read first

- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` (whole file, 114 lines)
- `.claude/skills/arch-create-wireframe/libraries/section-patterns.md` and `scripts/wireframe-scripts.ts:117-131` (`PATTERN_ROW`, `sectionPatterns`)
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts:116-192` (`operatorSection`, operator sections appended last)
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts:100-139` (`PLAN_ENTRY_SHAPE`, `readStampedPlan`), `:409-411` (`landingOf`, not exported)
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:77-86` (`PageBrief.office`), `:346-368` (`joinRoute`, `sectionBriefs`)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:781-796` (Step 5c)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:294-322` (`tableRows`, `parseLink`), `:439-444` (`child-listing`)
- `.claude/hooks/tests/ia-spine.test.ts` stage 6 helpers `:4036-4366`, stage 8 `:5549-5800` (new `clt-` cases sit there)
- `.claude/docs/canonical-data-sources.md:30-32` (nav-closure), `.claude/skills/dev-build-astro/verification-gates.json` (`nav-closure` blocking on `default`, `build-verify`, `page-assembly-finalize`)
- `learnings/LESSONS.md` 2026-11-12 (changed output breaks sibling tests: run the whole `ia-spine.test.ts`) and 2026-11-04 (one break per run, judge the observed failure)

Gap: `akrogon.yaml` names no `grounding.index`, so no index or AREA file was read. Docs were found by grep from the brief's paths.

## Decisions

- D1. `section-patterns.md` gains a `## Child Pages` table before `## Footer` holding one `child-links` row. The row is one line with no `|` inside a cell. The purpose carries: link every child page, or the parent when there are none; the row source "one row per `inputs.internal_links` entry tagged `section: child-links`", in that order, and no other link; the table form in words (two columns with a header row: page name linked, one line on what it covers); the heading rule keyed on `inputs.office_type` (`plb`, `sab`, absent) with the lock's examples; the `rel: parent` row under a different heading; pool-stems never adds it, only an operator `required_sections` entry does. `tableRows` drops the first table row as the header, so the purpose names the header row.
- D2. Carry reads the plan with `readStampedPlan` instead of `readPagePlan`, so every entry has `name` and `keyword`. All plans the existing stage 8 and joined-run cases feed are stamped (full `ia-spine.test.ts` green on the temporary build, `implementation/check-temp-ia-spine-full-1795063532910-3694577.log`).
- D3. Rows apply only when `view.sections` holds `child-links`. Children are the plan entries whose `tree_parent` is the route, in plan order, taken from the whole plan and never from the specs being carried, so a Rewrite Mode run of one unit writes the same rows. Child row: `{to_route, href: <route>, anchor_text: <child name>, keyword: <child keyword>, section: child-links}`.
- D4. A route with no children and a `tree_parent` gets one row for the tree parent: `{to_route, href, anchor_text: <parent name>, keyword: <parent keyword>, section: child-links, rel: parent}`. `href` is the lock link's href (route plus lock fragment) when the plan `parent` has a lock and `parent.route` equals `tree_parent`, else the route. A root with no children (no `tree_parent`) gets no row. A `tree_parent` missing from the plan refuses `TREE_PARENT_UNKNOWN` naming the route, so no row is written without a name.
- D5. Open for the plan, prep anchor versus child `name`: the plan `name` wins. Before adding, carry drops every row whose `to_route` is a target or whose `section` is `child-links`, so prep's anchor to a target is gone and the added row carries the name. Added rows follow the kept links.
- D6. `inputs.office_type` is written on every carried route whose page brief holds `office`, whether or not it holds `child-links` (brief: "Carry writes `inputs.office_type` only when the page brief holds `office`"). The value is the verbatim `office_type` of the `offices[]` entry naming that office on a `gbp_landing_page` entry. No such entry refuses `OFFICE_UNKNOWN`. The key is absent otherwise.
- D7. Open for the plan, footer placement: confirmed. `operatorSection` entries follow the sidecar sections (`assemble-wireframes.ts:187`, `:273`), so `child-links` is last in the stem list and page brief. No stem list holds `footer` (none of the recorded ia-spine stem lists does), and the footer is composition chrome (`design-create-compositions/subroutines/finalize/composition-validator.md:222`). Where the composition renders the section is the composition's choice and stays unproven.
- D8. The row fields `section` and `rel` and `inputs.office_type` are documented in the carry script's header comment (design). Step 5c in `extract-unit-specs.md` states what carry writes and its exit codes, so it gains one sentence naming the child-links rows and `office_type` by pointing to the script header, and its exit list adds `TREE_PARENT_UNKNOWN`, `OFFICE_UNKNOWN` and `PAGE_PLAN_UNSTAMPED`. Note for review: Step 5c is prep-model input. No replay reads it and no fixture README lists it as a re-record trigger.
- D9. Criterion 2's case extends `extract-template-family-spine.test.ts` (extend before adding files). The behavior already exists, so the case is shown red by a deliberate break.
- D10. No gate, no composition change, no writer-brief or kit change (design exclusions). The kit ban "never enumerates child pages" stays beside the section brief until writers-write-full-unique-pages lands.
- D11. Serial-solo: two units, each in its own wave, because U2's proof needs U1's row to get past `OVERRIDE_STALE`. A implements with no workers.

Implementation notes from the temporary build. It was discarded and is kept, non-binding, at `/var/tmp/akr-1000/6855/1c12e0ca/claude-1000/-home-ivan--akrogon-worktrees-framework-child-links-from-the-tree/c032ea63-80da-4838-9a19-2c71f83765c8/scratchpad/temp-product.diff`. It passed all planned cases, `hooks:typecheck` and `lint`, but failed `skills:typecheck` (`implementation/check-temp-skills-typecheck-1795063552751-3705195.log`): `Map.groupBy` is outside the skills `lib`, and `lockLinks` typed `Yaml[]` needs to be `YamlRecord[]` for `.find` and `.filter` on record fields. `skills:typecheck` runs in `checks.cheap`.

## Interfaces

- `inputs.internal_links[]`: `{to_route, href, anchor_text, keyword?, section?: 'child-links', rel?: 'parent'}`.
- `inputs.office_type?: 'plb' | 'sab'`.
- Carry refusals added: `TREE_PARENT_UNKNOWN`, `OFFICE_UNKNOWN`. `PAGE_PLAN_UNSTAMPED` comes from `readStampedPlan` as an `IaPlanError`, which carry already catches.

## Units and waves

| Wave | Unit | Owns | Shared test resource | Needs first |
|---|---|---|---|---|
| 1 | U1 pattern row | `.claude/skills/arch-create-wireframe/libraries/section-patterns.md` | `ia-spine.test.ts` hand set (temp dirs) | none |
| 2 | U2 carry | `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 5c) | same | U1 |

Docs: `extract-unit-specs.md` Step 5c and the carry script header comment (D8). No human doc or other agent doc is affected.

## Criteria, observations and tests

The tests are committed before product code, with `Test-Change` trailers for both existing files. Red outputs below come from `akrogon run-check`. Size: seconds for every command (`clt-` cases about 1 s, the whole `ia-spine.test.ts` 23 s, the extract case under 1 s).

### C1. Each enabled parent stem ends with `child-links` and carry writes the rows (mechanical)

- Boundary: the `assemble-wireframes.ts` and `carry-wireframe-briefs.ts` CLIs on the stage 8 hand set `clSet`. It is `handSet(['ants'])` with Alden appended after Amherst, Amherst's plan parent on the landing's kept lock, and overrides `required_sections: [child-links]` on the stems of `/`, `/locations/buffalo-ny`, `/locations/buffalo-ny/amherst` (Alden shares it) and `/ants`. The stem of `/ants/buffalo-ny` has no entry. Specs come from `wcpSpecs`, plus a prep link from the landing to Amherst and a stale tagged row to `/no-longer-a-child`.
- Before: `OVERRIDE_STALE` on every `child-links` entry, no rows. After: stem lists and page briefs end with `child-links`; landing rows Amherst then Alden; `/ants` row `/ants/buffalo-ny`; one `rel: parent` row each on Amherst and Alden; none on the root; `/ants/buffalo-ny` unchanged.
- Product failure caught: a parent page with no link to its children, or a duplicated or stale link.
- Proof: `bun test ./.claude/hooks/tests/ia-spine.test.ts` (the five `[clt-c1]` cases). Rerun trigger: a change to carry, `section-patterns.md`, `assemble-wireframes.ts`, the wireframe reader, plan reading or stamping in `ia-plan.ts`, or the stage 6 hand-set helpers.
- Red, missing behavior: all 7 `clt-` cases fail with `assemble-wireframes: OVERRIDE_STALE: ... home.required_sections.child-links, location.required_sections.child-links, service.required_sections.child-links` (`implementation/check-red-clt-missing-1795063465515-3671178.log`). With the row only and base carry, the row-order, parent-row and office cases fail and 4 pass (`implementation/check-red-clt-carry-missing-1795063466161-3672806.log`).
- Green on the temporary build: 7 pass (`implementation/check-green-clt-temp-1795063482472-3681563.log`).

Conditions, each case shown red by one temporary break of the temporary build, one break per run:

| Condition | Decision | Case | Break and red |
|---|---|---|---|
| Rows in plan order | D3 | `[clt-c1] carry writes one child-links row per tree child in plan order...` | children sorted by route: `- Expected - 7 + Received + 7` (`implementation/check-break-order-1795063483007-3681973.log`) |
| A prep row to a target is replaced, each `to_route` once | D5 | same case, plus `[clt-c1] a childless page links its tree parent once...` and `[clt-c1] every spec names each to_route once...` | drop by tag only: 3 fail, `Expected length: 1 Received length: 2` (`implementation/check-break-keep-prep-target-1795063483479-3682344.log`) |
| A stale tagged row is dropped | D5 | `[clt-c1] carry writes one child-links row...` | drop by target only: `+ Received + 5` (`implementation/check-break-keep-tagged-1795063484016-3682666.log`) |
| The parent row keeps the lock fragment | D4 | `[clt-c1] a childless page links its tree parent once...` | fragment never used: `- Expected - 1 + Received + 1` (`implementation/check-break-lock-fragment-1795063484626-3683031.log`) |
| The parent row is tagged `rel: parent` | D4 | same | `rel` dropped: `- Expected - 1` (`implementation/check-break-no-rel-1795063485220-3683400.log`) |
| A stem without the entry gets no rows | D3 | `[clt-c1] a stem without the entry gets no section and no rows` | guard removed: `+ Received + 8` (`implementation/check-break-rows-without-section-1795063503930-3693279.log`) |
| Children come from the whole plan in Rewrite Mode, and a second run changes nothing | D3 | `[clt-c1] every spec names each to_route once, and a second carry run and a one-unit rewrite run match the first run` | no children when unit ids are passed: `Expected: 0 Received: 1` (`implementation/check-break-children-from-carried-1795063502010-3688452.log`) |

Traced, no case: carry computes every spec from its own file plus the read-only plan and wireframes, and no state passes between specs in one run, so an earlier spec cannot change a later one. The second run is a separate invocation over the written files, which the idempotence case covers.

### C2. A written `child-links` table yields `child-listing` items (mechanical)

- Boundary: the `extract-template-family.ts` CLI over a hand composition (`content_mapping: child-links`, `shape: child-listing`) and a writer page with a two-row table under a header row.
- After: `data['child-links'].items` equals `[{title, href, description}]` for Amherst and Alden.
- Product failure caught: a child table that reaches the build without links or descriptions.
- Proof: `bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` (`a child-links table extracts as child-listing items`). Rerun trigger: a change to `extract-template-family.ts` or `_shared/schemas/section-shape-contract.ts`.
- Green on base: 3 pass (`implementation/check-green-extract-child-listing-1795063505223-3693687.log`). Red by a break (description read from the third cell): `- Expected - 2 + Received + 2` (`implementation/check-break-child-listing-description-1795063504572-3693526.log`).

### C3. No new gate, and nav-closure still runs on build (record read by B)

- The leaf adds no gate: `git --no-pager diff --stat "$AKROGON_BASE"...HEAD` lists no `dev-build-astro/scripts/verify-*` file and no `verification-gates.json` change.
- nav-closure still blocks on build: the `verification-gates.json` entry `nav-closure` (`blocking: true`, routes `default`, `build-verify`, `page-assembly-finalize`), and `bun test ./.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts ./.claude/skills/dev-build-astro/test/nav-closure-resolution.test.ts` green.
- Unproven: a real built site where a parent's child links make a geo page reachable. No build runs in this leaf.

### C4. Model choice: the section brief and its record

Mechanical record, proven by tests:

- `[clt-c4] the carried child-links section brief is the pattern purpose`: every enabled route's `sections.child-links.brief.resolution_brief` equals `sectionPatterns().get('child-links')`. Red with no row: `OVERRIDE_STALE` (log above).
- `[clt-c4] carry writes inputs.office_type verbatim ...`: `plb` on the landing, Amherst and `/ants/buffalo-ny`; absent on `/` and `/ants`, whose page briefs hold no office; `sab` after the plan's landing entry is edited to `sab`. Red: a fixed `plb` gives `Expected: "sab" Received: "plb"` (`implementation/check-break-office-type-fixed-1795063502663-3690448.log`), and writing it without an office gives `Received: [ ..., "office_type" ]` (`implementation/check-break-office-type-everywhere-1795063503276-3692418.log`).

The choice (how the writer phrases the heading and descriptions) takes no test. B reads:

- the `child-links` row in `section-patterns.md` for the heading rule per `office_type`, the table form and the row source;
- the rendered write-batch worker context, which implement A keeps at `implementation/write-batch-context.txt` through `akrogon run-check --name wb-render-child-links -- sh -c 'for i in $(seq 1 10); do bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 <handoff> --page $i; done'`, with the one-item `location-page` handoff saved beside it. The worker reads the section brief from the unit spec, and `[clt-c4]` proves the spec carries the purpose;
- whether the kit ban "The writer never enumerates child pages" is still in the render. It was there at planning (scratch render, line 441). B records it.

Unproven: the composition binding of `child-links` to role `child-listing` (design-create-compositions, excluded), and any writer output, since no recorded writer case enables `child-links`.

## Verification at implement end

1. `bun test ./.claude/hooks/tests/ia-spine.test.ts`, whole file (lesson 2026-11-12: carry's plan reader changes for every stage 8 and joined-run case).
2. `bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts`.
3. The C3 commands.
4. `checks.cheap` (includes `skills:typecheck`, `hooks:typecheck` and `lint`).

## Recordings and limits

- Stage 6 becomes formally stale by the fixture README trigger (`arch-create-wireframe` prose: `section-patterns.md`). The re-record belongs to claims-need-a-record, which is blocked by this leaf. No replay test fails: the full file was green with the row in place.
- No paid or live call. No credential: the design names none, and `akrogon status` prints no `Missing:` line.
- Restart boundary: none needed. Every command runs in seconds.

## Notes for review

- Brief and design agree. D6 follows the brief's wording: `office_type` is written on every office page, not only on `child-links` routes.
- D8 touches Step 5c, which the design does not name, because Step 5c lists what carry writes and its exit codes, and both change.
- Held disagreement (design): C's writer-brief routing stays rejected. The purpose carries the row-source instruction.
