# Plan: writers-write-the-spec-sections

Slot A, plan.synthesis, 2026-11-24. Base 5351fc6f3f. Worktree `/home/ivan/.akrogon/worktrees/framework/writers-write-the-spec-sections`. Kept logs live under this leaf's `implementation/` folder. Every `check <label>` line below names its log there.

The design has no `Open for the plan:` line. `akrogon status writers-write-the-spec-sections` prints no `Missing:` line, and the design names no credential.

## Read first

1. `design.md` in this folder: seed decision #721 D1-D7, G1-G3, the 2026-11-19 correction, the 2026-11-24 refresh and correction, and the leaf architecture.
2. `.claude/skills/write-content/libraries/writer-brief.md`: § 4 (page job), § 5 (records, lock #724 paragraph), § 7 (page checks).
3. `.claude/skills/write-content/kit/contracts.md`: Required Unit Spec Fields (legal block, custom-page block), Render-Ready Field Contract, Unit Artifact Contract, Page-Type-Specific Requirements.
4. `.claude/skills/write-content/kit/quickref.md` and `kit/templates.md`.
5. `.claude/skills/write-content/subroutines/units/*.md` (17 files).
6. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2, the "Office phones (all scopes)" paragraph, with the team record line just above it and the "Allowed writer-owned fields remain unflagged" line in Step 2.6b.
7. `.claude/skills/test-verify/scripts/check-writing-pages.ts`: `readSpec`, `structureIssues`.
8. `.claude/skills/_shared/scripts/context-build.ts`: injects quickref and contracts whole into every write-batch worker. templates.md is not injected.
9. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` and `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`.
10. `learnings/LESSONS.md:64` (an input removal leaves stale kit docs), `:277` (capture inputs stranded by a prep contract change), `:127` (missing deps poison tsc).

## Interfaces

- `readSpec(specPath)` returns `{ content_origin, sections, h1, carried }`. `h1: string | null` is `inputs.seo.h1` when it is a string, else `null`. It never throws for `h1`.
- `structureIssues(source, route, sections, h1)`. It gives one `structure` finding when `sections[0]` matches `^hero(-|$)`, that marker is on the page, and either `h1` is `null` or the first `# ` line in that section, trimmed, differs from `h1`. It compares verbatim. A missing hero marker stays the existing `section-missing` finding with no H1 finding. The literal-`hero` line at `check-writing-pages.ts:285` is replaced.
- The capture case `spec-sections` in `capture-website.ts` writes `website/spec-sections/` with the same layout as `happy` (`meta.json`, sessions `prep`, `write-1`, `verify`, `scripts.json`, `artifacts/workspaces/website/`).

## Decisions

- D1. G1 is implemented as the Interfaces section states. The detail text names the hero id and either "inputs.seo.h1 is missing" or the found H1 and the expected H1. The finding is one per page. A spec whose first section is not a hero gets no H1 check, even when a later section id is `hero` (the design matches the first section).
- D2. writer-brief § 4 gets seed #721 D1's three paragraphs with seed #722 decision 2's clause: "it covers every `required_topics` entry as far as § 5 allows" replaces "and stays within `word_ceiling` words when that is a number". No other `word_ceiling` text is added. § 5 gets the area-row use rule once, beside the unchanged lock #724 paragraph (seed #721 D2). § 7's two bullets become seed #721 D3's text.
- D3. Each of the 17 unit files gets seed #721 D4's single "Write the Page" step and keeps only the page-type constraints D4 lists. The fixed section lists, heading templates, shape hints, minimum counts, "Render-ready interpolation rule" and "Display-line mapping" paragraphs, developer-guidance blocks, area-facts copies and `kit/templates.md` input lines are deleted. location-page keeps its `inputs.area_facts` input line (`research-route.test.ts:78`). Validation keeps "H1 equals `inputs.seo.h1` verbatim" and "One section per `inputs.sections` id, in order". core-homepage Step 2 and custom-page Step 4 are replaced by the single step. custom-page keeps its child-page rule, D4's framing-copy sentence and the Status pages block, whose precedence clause names the hero form in writer-brief § 4.
- D4. Required inputs follow seed #721 D7 in the unit files. Common fields plus each type's display-label or constraint field are required. `business.usps`, `team.people`, `location_details.services`, `features`, `pricing_tiers` and similar become used-when-present. service-page's list gains `seo.h1` and `page_brief`.
- D5. core-contact Input replaces `inputs.phone` with `inputs.offices` (`[{label, phone}]`, optional). Its constraint line reads: phone numbers come from `inputs.offices`, and email, address and hours from `inputs.email`, `inputs.address` and `inputs.hours`, copied as written and used when present. `inputs.conversion` is not added (correction 2026-11-19).
- D6. The prep "Office phones (all scopes)" paragraph changes its unit scope from every `custom-page` unit to every `custom-page` and `core-contact` unit, in the same one instruction. The team record line above it and the Step 2.6b "Allowed writer-owned fields remain unflagged" line stay byte-identical (`blueprint-team-record.test.ts:60-61`, `client-voice-spine.test.ts:1013`).
- D7. contracts.md:
  - G2: the "Required Sections (All Pages)" and "Section Markers" blocks are replaced by one line pointing to writer-brief § 4. The Required Frontmatter Fields block above them stays, including the `page_type ... custom` line (`custom-page-registration.test.ts:51`).
  - The ":380" sentence "Canonical examples live in `kit/templates.md`" is removed, and its paragraph is reworded without the pointer.
  - G3: the legal required inputs add `seo.h1` and `sections`. The Legal Pages requirements say the H1 goes in the hero and the legal text in the remaining spec sections.
  - The Render-Ready "Hero display line" rule exempts a `hero-minimal` hero.
  - The per-type `business.usps` lines stay. They match the hard-coded `USPS_REQUIRED_UNIT_TYPES` in `validate-handoff-schema.ts:175-183`, which is outside the owned surfaces (see R2).
- D8. quickref.md loses "## Unit Templates (Quick Reference)" through the end of its Location Page Structure block (today lines 78-144). Its LOCAL/NATIONAL/ECOMMERCE SCOPE blocks stay (`custom-page-registration.test.ts:55`). templates.md keeps its header (lines 1-6) and "## Reusable Blocks". Everything else is deleted by heading, including "## Section Marker Reference" (correction 2026-11-24). Both files still exist (`build-routes.test.ts:105`).
- D9. SKILL.md: "See `kit/templates.md` for skeletons." becomes "See `kit/templates.md` for structure examples." "Required sections per page type" becomes "One section per `inputs.sections` id, in spec order".
- D10. Proof case `spec-sections` (owned, correction 2026-11-24):
  - A three-page synthetic IA: home, `/services/sports-injury/` and `/privacy/`.
  - The service wireframe has 18 sections opening on `hero-centered`, shaped like Buffalo's `bed-bugs.yaml` with no client text. The legal wireframe opens on `hero-minimal`, whose brief asks for the title and effective date only.
  - A business overlay adds "Effective date (legal docs): 2026-11-01", so the shared `website/business/` fixture stays byte-identical to the chart copy.
  - It runs happy's lane (`runWriterLane`): prep, batch-lane create, write slot, sync, verify, in one scratch consumer. It is in `SOLO_CASES`.
  - Home is included so prep stays on the single-root path the happy case proves.
- D11. No existing recording is re-recorded (correction 2026-11-24).
- D12. The retired-rules test "a heading starting with the title-cased parent slug passes" is deleted. It moves under G1 as "a slug-derived H1 that differs from inputs.seo.h1 is one structure finding", with its reason in the comment (correction 2026-11-19 point 5). The three checker fixtures gain `seo.h1` equal to their page H1.

## Waves

| Wave | Unit | Owns | Shared test resource | Prerequisites |
|---|---|---|---|---|
| 1 | U1 checker G1 | `.claude/skills/test-verify/scripts/check-writing-pages.ts` | none | test commit |
| 1 | U2 shared kit and prep | `libraries/writer-brief.md`, `kit/contracts.md`, `kit/quickref.md`, `kit/templates.md`, `SKILL.md`, `subroutines/prep/extract-unit-specs.md` (Office phones paragraph only), all under `.claude/skills/write-content/` | none | test commit |
| 1 | U3 local and core units | `subroutines/units/{service-page,location-page,core-homepage,core-about,core-contact,core-pricing,legal-page,custom-page}.md` | none | test commit |
| 2 | U4 national and ecommerce units | `subroutines/units/{solution-page,industry-page,resource-page,case-study-page,product-page,category-page,buying-guide,comparison-page,commerce-functional}.md` | none | test commit |
| 3 | U5 paid capture and record | `.claude/hooks/tests/fixtures/client-voice-spine/website/spec-sections/` (recording, written only by the driver) | the paid `claude -p` capture under the grant | U1-U4 landed and committed, clean tree |

U4 is in wave 2 only because of the three-unit wave cap. U5 is done by A after the workers. Its scratch consumer is the one shared resource, and it forces prep, write and verify to run in order within the one invocation.

Restart boundary: the capture invocation. A failed case stops the leaf and reports the failed case and its kept workspace (grant stop_line). It is rerun whole and never patched.

## Affected docs

- `.claude/skills/write-content/libraries/writer-brief.md`: § 4 section rule, § 5 area-row use rule, § 7 bullets (U2).
- `.claude/skills/write-content/kit/contracts.md`: G2, G3, hero-minimal exemption, templates pointer removed (U2).
- `.claude/skills/write-content/kit/quickref.md`: Unit Templates block removed (U2).
- `.claude/skills/write-content/kit/templates.md`: only Reusable Blocks kept (U2).
- `.claude/skills/write-content/SKILL.md`: D9's two lines (U2).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: Office phones paragraph scope (U2).
- `.claude/skills/write-content/subroutines/units/*.md`: 17 unit files (U3, U4).
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`: spec-sections inputs, replay and recapture line (in the test commit).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` header: spec-sections case description (in the test commit).
- No human-facing doc outside these is affected.

## Criteria, observations and tests

### C1. Rendered workers hold no fixed section list, hard-coded section id or minimum link count

- Boundary: the real write-batch render, `bun .claude/skills/_shared/scripts/inject-context.ts write-batch <handoff>`, which pastes quickref, contracts, libraries and one unit subroutine.
- Before: quickref "Unit Templates" and unit files hard-code `<!-- section: hero -->`, `service-intro`, `faq` and link minimums. After: none.
- Failure caught: a worker following a fixed skeleton instead of `inputs.sections`.
- Command: four renders after U1-U4 land. The handoffs are written to this leaf's `implementation/renders/{service-page,location-page,legal-page,core-contact}.json` with one `work.items` entry each (`unit_id`, `unit_type`, `spec_path`, `source_paths`, `output_path`). Each runs as `akrogon run-check --name render-<type> -- bun .claude/skills/_shared/scripts/inject-context.ts write-batch <handoff>`. Probe at planning: a minimal handoff exited 0 with 1122 lines, including quickref's Unit Templates.
- Reader: the reviewing seat reads the four render logs. No text scan (locked).
- Size: seconds. Rerun trigger: any edit to a write-content unit file, writer-brief, quickref or contracts.
- Model-choice reading: none. This is an instruction-text property read by the reviewer by decision.

### C2. An 18-section service page carries all 18 sections in order and passes check-writing-pages

- Boundary: one real `capture-website.ts --case spec-sections` invocation (model stage), replayed by `client-voice-spine.test.ts`.
- Model-facing inputs: `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/spec-sections/` (IA, page plan, meta mapping, wireframes, overrides, business overlay), `website/inputs/writer-objective.md`, the voc research fixture, and the write-content skill files as landed.
- Recording: `.claude/hooks/tests/fixtures/client-voice-spine/website/spec-sections/`.
- Replay consumers: the real `checkWritingPages` (`check-writing-pages.ts`) over the recorded workspace, and the real `readWireframes`/`joinRoute` over the inputs.
- Before: no recording. After: the recording's service page has 18 markers equal to its carried spec, and the checker returns `[]`.
- Failure caught: a writer dropping, adding, renaming or reordering spec sections, or a page failing structure, blank-section or proper-noun checks.
- Test (new, in the test commit): `client-voice-spine.test.ts` describe "website lane (replayed spec-sections run: 18-section service and hero-minimal legal)":
  - meta.json names `--case spec-sections`, a 40-hex source_revision and sessions prep, write-1, verify;
  - the carried service spec equals the wireframe list, has 18 sections and starts with `hero-centered`, and the privacy spec starts with `hero-minimal`;
  - every page's markers equal its spec, and `checkWritingPages` returns `[]`.
- Command: `akrogon run-check --name spine-spec-sections -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t "spec-sections"`.
- Red at planning (recording missing): `check plan-red-spine-spec-sections: 1 .../check-plan-red-spine-spec-sections-1795542228623-3476441.log`. 3 fail: "missing spec-sections recording: .claude/hooks/tests/fixtures/client-voice-spine/website/spec-sections/meta.json" and "missing spec-sections recording file: .../spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml".
- Capture command (U5, under the grant): `akrogon run-check --name capture-website-spec-sections -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case spec-sections`. It costs about 2 USD (happy: 394 s, 2.10 USD).
- Size: minutes (capture), seconds (replay). Rerun trigger: a fresh paid run only when the model-facing inputs above change after the recording, and under the grant. The replay reruns on every test run.
- Model-choice reading: whether the writer fills each section well is the model's choice, read by the reviewer on the recorded pages. Section presence and order are spec facts, checked mechanically.
- Checked conditions:
  - Prep, write and verify run in order in one consumer. D10 routes `spec-sections` through `runWriterLane`, which runs the three sessions sequentially on one `consumer` path. Traced reason it cannot break: the steps are awaited in sequence, and each reads the files the previous one wrote.
  - The recording is never hand-patched. Traced reason: only the driver's `writeRecording` writes `spec-sections/`. U5 commits the driver's output unchanged, and the replay asserts meta.json's capture_command.
  - The spec reaches the writer unaltered. Covered by the replay's spec-equals-wireframe assertion. That assertion is red with no recording, and its `joinRoute` input passed the offline prep steps (`check plan-driver-inputs: 0 .../check-plan-driver-inputs-1795541680878-3091230.log`).

### C3. The hero-minimal legal page has an H1 and the date, with no hook or CTA, and passes check-writing-pages

- Boundary and recording: the same run and replay as C2. G1 (C4) makes the checker compare the privacy hero H1 with `seo.h1` "Privacy Policy" in the replay's `checkWritingPages` call.
- Failure caught: a legal page missing its H1, or an H1 differing from `inputs.seo.h1`, under a `hero-minimal` first section.
- Model-choice reading: "has the date, no hook or CTA" is read by the reviewer on the recorded `legal-pages/privacy.md` hero section. The date's source is fixed (2026-11-01 in the overlay `business/info.md`), but its rendered format is the writer's, so no text match is planned. What stays unproven mechanically: the date's presence and the absence of a hook or CTA.
- Command and red: the same as C2.

### C4. G1 checker behavior

- Boundary: `checkWritingPages` in process, and the CLI `bun check-writing-pages.ts gate` spawned against a temp project root.
- Before: only a literal `hero` marker is checked, for any `# ` line, with no comparison to `inputs.seo.h1`. After: D1.
- Failure caught: a `hero-*` page with a wrong or missing H1 passing, a legacy spec throwing, and a non-hero page getting false findings.
- Test (in the test commit): `check-writing-pages.test.ts`, describe "hero H1 against inputs.seo.h1" (12 cases) plus one CLI step. The three fixtures gain `seo.h1`.
- Command: `akrogon run-check --name check-writing-pages -- bun test ./.claude/hooks/tests/check-writing-pages.test.ts`.
- Red at base: `check plan-red-check-writing-pages: 1 .../check-plan-red-check-writing-pages-1795542153258-3126112.log`. 49 pass, 9 fail:
  - slug-derived H1 differs;
  - hero-centered differs;
  - hero-centered with no H1;
  - hero-minimal differs;
  - hero-minimal with no H1;
  - hero-minimal with no seo.h1;
  - non-string seo.h1;
  - no seo block;
  - the CLI.
- A temporary correct G1 passes all 58: `check plan-g1-correct: 0 .../check-plan-g1-correct-1795542206425-3468294.log`.
- Checked conditions. Each was shown red by a temporary break of that temporary G1, and all breaks were discarded. The checker diff is empty in the test commit.

| Condition | Case | Break | Red |
|---|---|---|---|
| `hero-*` first sections are checked | hero-centered/hero-minimal differs, no H1, no seo.h1 | match only `^hero$` | `check plan-g1-exact: 1 .../check-plan-g1-exact-1795542206956-3468769.log`: 5 fail, all hero-centered/hero-minimal cases |
| a page with no hero first section is unaffected | "no hero first section is unaffected" | check every first section | `check plan-g1-any: 1 .../check-plan-g1-any-1795542207481-3469180.log`: 1 fail, that case |
| compared field is `inputs.seo.h1`, missing or non-string is a finding | no seo.h1, non-string seo.h1, CLI | compare `seo.title` | `check plan-g1-title: 1 .../check-plan-g1-title-1795542207978-3469704.log`: 3 fail |
| never throws | no seo.h1, non-string, no seo block, CLI exit 1 not 2 | throw on non-string h1 | `check plan-g1-throw: 1 .../check-plan-g1-throw-1795542208453-3470678.log`: 5 fail |
| missing hero marker stays one section-missing finding | "missing hero marker stays one section-missing" | drop the marker-present guard | `check plan-g1-nomarker: 1 .../check-plan-g1-nomarker-1795542208969-3470999.log`: 1 fail |
| an equal H1 passes | hero-centered/hero-minimal equal passes | compare against `h1 + " "` | `check plan-g1-always: 1 .../check-plan-g1-always-1795542224293-3475069.log`: 28 fail, including both equal cases and the passing fixtures |

- Size: seconds. Rerun trigger: any edit to `check-writing-pages.ts` or its fixtures.
- Existing checker replays (website happy and review/website/after) start every page with `hero` and match `seo.h1` (design correction 2026-11-24, B dry run). The implement seat runs the full spine test once after U1 to confirm.

### C5. writer-brief clause, core-contact inputs, prep paragraph, hero-minimal exemption

- Boundary: the four C1 renders (the service render carries writer-brief and contracts, and the core-contact render carries core-contact.md) plus `extract-unit-specs.md`, which is prep's subroutine and not in a write-batch render. The reviewer reads the paragraph in the file.
- Before: § 4 has no section rule, core-contact reads `inputs.phone`, prep writes offices on custom-page only, and the hero display-line rule has no exemption. After: D2, D5, D6, D7.
- Failure caught: a `word_ceiling` cap still binding writers, contact phones invented instead of taken from records, a second copy of the offices instruction, and a hook demanded on a `hero-minimal` page.
- Reader: the reviewing seat (locked: "Read by the reviewing seat on the rendered workers").
- Size: seconds. Rerun trigger: as C1.

### C6. No live pointer names a removed heading, and contracts no longer points to templates.md

- Boundary: the repo's live files.
- Command after U2: `akrogon run-check --name removed-heading-pointers -- rg -n -F -e "Unit Templates (Quick Reference)" -e "Service Page Structure" -e "Location Page Structure" -e "Service Page Template" -e "Location Page Template" -e "Core Homepage Template" -e "Section Marker Reference" -e "Metadata Delimiter (All Scopes)" -e "National Templates" -e "Solution/Industry/Resource Page Template" -e "E-commerce Templates" -e "Product/Category Page Template" -e "Buying Guide Template" -e "Comparison Page Template" --glob '!**/fixtures/**' --glob '!learnings/**' --glob '!issues/**' .`. Pass is exit 1 (no match).
- Second command: `akrogon run-check --name contracts-templates-pointer -- rg -n "templates\.md" .claude/skills/write-content/kit/contracts.md`. Pass is exit 1.
- Before: the headings exist in quickref/templates only, and contracts.md names `kit/templates.md`. After: no match.
- Failure caught: a dangling instruction sending a worker to a deleted skeleton.
- Size: seconds. Rerun trigger: any edit under `.claude/`.
- These are literal reference checks (text that runs literally as a path or heading pointer), not wording checks.

## Pinned text the edits must keep (Explore pass, spot-checked)

- `research-route.test.ts:78`: location-page `inputs.area_facts` (D3 keeps the input line).
- `custom-page-registration.test.ts:51`: `/page_type.*custom/` in contracts.md's Required Frontmatter Fields block, just above the G2 deletion.
- `custom-page-registration.test.ts:55`: quickref's three SCOPE blocks name `custom-page`.
- `client-voice-spine.test.ts:1013` and `website-writer-context.test.ts:257-258,311`: Step 2.6b line with `area_facts[]`.
- `blueprint-team-record.test.ts:60-61`: the team record line above the Office phones paragraph.
- `build-routes.test.ts:105`: templates.md and quickref.md exist.
- `website-writer-context.test.ts:317-320`: contracts `location_details:` and `area_facts:` blocks.
- `parallel-execution-mandate.test.ts:515`: 17 unit files remain.

## Final verification (implement seat)

1. `akrogon run-check --name check-writing-pages -- bun test ./.claude/hooks/tests/check-writing-pages.test.ts` (green after U1).
2. The four render logs (C1, C5) for the reviewer.
3. The C6 pointer scans.
4. The U5 capture, then `akrogon run-check --name spine-spec-sections -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t "spec-sections"`.
5. `akrogon run-check --name cheap -- bun run framework:verify:cheap` (configured `checks.cheap`).

## Risks and open limitations

- R1. Held disagreement (design): custom-page's "framing copy only" sentence and § 7's placing of `section: child-links` links disagree on hub pages until writers-write-full-unique-pages lands its carve-out. It is built as written.
- R2. D4 makes `business.usps` used-when-present in the unit files. `validate-handoff-schema.ts` still requires it for seven unit types at handoff validation, and contracts.md's matching lines stay. A spec without usps is still refused before the worker, so the unit never fails for it itself. Changing the validator is outside the owned surfaces.
- R3. Existing recordings (happy, refine, repair, rewrite, review/website, verify/website, ecommerce, local) go stale in content only (D11). Their replays do not re-run a model.
- R4. The capture is one paid model run. A failed case stops the leaf per the grant stop_line, with the failed case and kept workspace reported.

## Test commit

The test commit holds:
- the G1 cases;
- the fixture `seo.h1` lines;
- the retired-rule flip;
- the spine replay describe;
- the `spec-sections` driver case and inputs;
- the README lines.

It is committed before any product code with `Test-Change` trailers for `check-writing-pages.test.ts` and `client-voice-spine.test.ts`.

Driver consumers stay green with the driver change: `check plan-driver-consumers: 0 .../check-plan-driver-consumers-1795542261168-3482405.log` (capture-failure-layouts, capture-ecommerce, recording-driver-inputs, website-rewrite: 50 pass).

## Implementation notes

2026-11-24 (A, implement):

- Refines D3 (legal-page): a present `inputs.legal_source` is copied unchanged into the non-hero spec sections in order, with no rewording and no business insertions. The hero holds the H1 and only what its brief asks for. This joins seed #721 D4's legal Step 2 with the existing verbatim rule.
- Refines D3/D4 (unit files): any non-structural rule a unit file held that D4 does not list is removed and named in the worker report, so the reviewer sees each one.
- Refines D2 (§ 4 wording): the swapped clause leads the brief sentence: "it covers every `required_topics` entry as far as § 5 allows, resolves what `resolution_brief` names, and follows `heading_directive` when present."
- Model-choice readings stand as written under C1, C2, C3 and C5.
- Leaf refresh before wave 1: base 5351fc6f3f → 4055186fd7, head 8f9b987a57 → 710c1323ff. The rebase had no conflicts, and no main commit touched an owned path.
- 2026-11-25 (B, check.repair): run the missing C4 outcomes through the existing checker CLI fixture and show each added outcome red with a deliberate break, as brief criterion 4 requires.
