# Plan: writers-write-full-unique-pages

Slot A, plan.synthesis, 2026-11-25. Base 880da6e233. Worktree `/home/ivan/.akrogon/worktrees/framework/writers-write-full-unique-pages`. Kept logs live under this leaf's `implementation/` folder as `check-<label>-<stamp>.log`. Every `check <label>` line below names its log there.

`akrogon status writers-write-full-unique-pages` prints no `Missing:` line, and the design names no credential. The blocking leaf writers-write-the-spec-sections has landed on this base.

## Read first

1. `design.md` in this folder: the binding decisions (T1, T2, T5, T6, T9, T10, the record definition, the town rule, the #844 link rule), the 2026-11-24 corrections, Interfaces (line 148) and the standing model-choice interpretation (line 134).
2. `.claude/skills/write-content/libraries/writer-brief.md`: § 4 (section rule at line 27), § 5 (lines 35-39, the #724 paragraph stays), § 7 (lines 51-52).
3. `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` (164 lines) and `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (`StampedEntry`, `ROLE_TYPES`, `PLAN_ENTRY_SHAPE`).
4. `.claude/hooks/tests/ia-spine.test.ts` stage 8 (`clSet`, `clSpecs`, `carry`, `[clt-c1]`) and the new `[wfu-c4]` describe after it.
5. `.claude/skills/write-content/kit/contracts.md`: line 95 (`target_word_count`), the Local service-page/location-page block (`primary_location`), line 275 (child-page ban), the `internal_links` schema.
6. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: line 252 (Step 2.6b allowlist), line 414 (template comment), Step 5c (lines 782-794).
7. `.claude/skills/write-content/subroutines/units/custom-page.md` lines 177, 179, 204, 230 and `.claude/skills/write-content/SKILL.md:172`.
8. `.claude/skills/write-content/kit/templates.md:84-106` (Canonical Service Area Grid Framing).
9. `.claude/skills/write-review-copy/subroutines/lanes/website.md` (line 12 Facts, steps 4, 8, 9, 12) and `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`.
10. writer-follows-spec chart `INTAKE.md` from line 243 (T9 and T10 source text).
11. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `website/README.md`, and `.claude/hooks/tests/client-voice-spine.test.ts` (unique-pages describe after spec-sections).
12. `learnings/LESSONS.md:277` (capture inputs stranded by a prep contract change: it happened again here, see F1) and `:64` (an input change leaves stale kit docs).

## Interfaces

- Spec field `inputs.sibling_place: {parent_route: <route>}` (design line 148). No `place` or `office` key: place is the spec's existing `inputs.primary_location`, and #710 adds the office later. This closes the design's line 49 "Open for the plan" on the office display label.
- `carry-wireframe-briefs.ts` gains `CarryCode` `SIBLING_PARENT_MISSING`. Its stderr line is `carry-wireframe-briefs: SIBLING_PARENT_MISSING <route>: <reason>; rerun arch-create-ia so the page plan names the parent`, exit 1, nothing written.
- Capture case `unique-pages` in `capture-website.ts` writes `website/unique-pages/` with happy's layout (`meta.json`, sessions `prep`, `write-<n>`, `verify`, `scripts.json`, `artifacts/workspaces/website/`).

## Decisions

- D1. The mark. For each spec route, from its stamped page-plan entry:
  - `page_role: geo_area`: `parent_route` is `parent.route`. No `parent`: SIBLING_PARENT_MISSING.
  - `page_role: geo_service`, and `page_role: city_service` whose `pages` lack `service/<services[0]>`: `parent_route` is the route of the plan entry whose `pages` include `service/<services[0]>`. No such entry: SIBLING_PARENT_MISSING.
  - Any other entry, or a route with no plan entry: no mark.
  - A stale `inputs.sibling_place` is dropped before the spec is rebuilt, so a re-carry after a role change removes it.
- D2. Order inside `carrySpec` (the design's line 113 "Open for the plan"): prep links, then the lock link (unchanged), then the sibling link, then child-links rows.
  - Sibling link: when no row to `parent_route` survives the lock step, append `{to_route: parent_route, anchor_text: <parent entry name>}` with no `href` and no `section`. An existing row, including the lock link with its fragment, is kept and not duplicated. `parent_route` missing from the plan is SIBLING_PARENT_MISSING.
  - Child-links dedupe exempts the untagged `parent_route` row, so a childless town page keeps one untagged row beside its tagged `rel: parent` row.
  - The temporary implementation used at planning (discarded) followed exactly this order and turned every `[wfu-c4]` case green with the three `[clt-c1]` updates below.
- D3. `[clt-c1]` updates (in the test commit, reasons in comments): Amherst and Alden now hold an untagged and a tagged row to the landing page. The stem-without-entry city page gains its `/ants` sibling row. "Each to_route once" is checked per section tag.
- D4. `client-voice-spine/local/inputs/page-plan.yaml`: the three merged `city_service` service entries gain `pages: [service/<slug>, city/summit/<slug>]` (the Buffalo merged shape), so they stay unmarked and their carry output is unchanged. In the test commit, with a README line. See F1.
- D5. writer-brief:
  - § 4: T1 replaces the section-rule sentence's room clause. The town rule (design binding text, applies only when the spec has `inputs.sibling_place`) follows the hero paragraph.
  - § 5: T2 replaces line 35. The record definition (design claim-rule point 2 with its corrections) replaces the "Area rows are used as recorded" paragraph and keeps its `research`/`folder` row use. The #724 paragraph stays byte-identical.
  - § 7: T6 replaces "Proper nouns only from the records." The #844 link rule replaces the "Real links only" bullet. Its placement clause ("in its `section` when named, at `href` else `to_route`") is stated once, and the contact-links sentence stays.
- D6. contracts.md:
  - Line 95 becomes `target_word_count: null    # Prep Step 5c` (T3).
  - `sibling_place: {parent_route}` joins the Local service-page/location-page block as a 2-space sibling of `primary_location`, never inside `location_details` (`website-writer-context.test.ts:342-346`).
  - Line 275 gets the carve-out: a `child-links` section lists its `section: child-links` rows, and child pages are listed nowhere else.
- D7. custom-page.md lines 177, 179, 204 and 230 and the SKILL.md:172 catalog row get the same carve-out in their own words. #721 D4's "framing copy only" sentence applies to every section except `child-links`.
- D8. extract-unit-specs.md:
  - Line 414's comment becomes `# Step 5c`.
  - Step 2.6b line 252 adds `sibling_place` to the allowlist and keeps its opening words "Allowed writer-owned fields remain unflagged" and `` `area_facts[]` `` (`client-voice-spine.test.ts:1063-1065`).
  - Step 5c prose names the mark and adds `SIBLING_PARENT_MISSING` to its exit list.
- D9. `kit/templates.md` grid subheads are reworded to talk about the service and the area, never the site, pages, lists or clicking. No `/services/<x>` example (`build-routes.test.ts:103-108`). The copies in design-create-compositions fixtures and `service-area-grid.md:77` are out of scope (R4).
- D10. Review lane (T9): Facts line 12 also loads `primary_location`, `sibling_place` and `inputs.reviews` from the unit spec. Steps 8, 9 and 12 check claims against writer-brief § 5 and apply its record definition. Step 4's exception list drops "the spec's internal link" (design B J3). Coverage (T10): one line in the PASS/FAIL area, "A section of one or two sentences is real copy; length is never a finding."
- D11. Unit files: no file restates the pre-T2 area rule or holds a link step, link minimum or own-line link placeholder (grep at planning, F3). U2 reruns the grep and edits only a hit.
- D12. The capture case `unique-pages`:
  - Inputs under `website/inputs/unique-pages/`: Larkspur Pest Control, an invented business with one Summit, NJ office.
    - `/` home (3 sections).
    - `/bed-bugs/`: merged `city_service` holding `service/bed-bugs` and `city/summit/bed-bugs`, 18 sections. `inspection-and-treatment` holds three subjects (service record, heat, heat vs chemical) under `word_ceiling: 90`. `what-are-bed-bugs`, `signs-of-bed-bugs` and `how-bed-bugs-get-in` are consensus topics with no record. `guarantee` asks for a treatment guarantee, which no record holds.
    - Two town pages, `/bed-bugs/new-providence-nj/` and `/bed-bugs/chatham-nj/`: `city_service`, `area` set, no office (no landing page, so no OFFICE_UNKNOWN), 8 sections with `local-intro` and `local-area`, one page brief each naming its `area`.
    - A whole `business/` folder replacing the fixture business, with `facts/local.md` holding the New Providence (4) and Chatham (3) entries copied from the local s1 snapshot. Reviews: one for `/bed-bugs/`, and one for New Providence naming the town. Chatham has none.
  - Prep runs without `voc/research.md`, with `no_customer_words_approval`.
  - Added to `CASES`, `SOLO_CASES`, `PREP_HANDOFF_CASES` and `WriterLaneCase`. It runs `runWriterLane`.
  - Offline at planning: map-unit-types, carry (base and temporary implementation), allocate-area-facts (`ALLOCATED chatham-nj 3`, `ALLOCATED new-providence-nj 4`) and carry-page-reviews all exit 0. Under the temporary implementation both town specs got `sibling_place: {parent_route: /bed-bugs/}` and one untagged row `{to_route: /bed-bugs/, anchor_text: Bed Bug Control}`.

## Waves

| Wave | Unit | Owns | Shared test resource | Prerequisites |
|---|---|---|---|---|
| 1 | U1 carry mark | `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` (code and header comment) | none | test commit |
| 1 | U2 write-content text | under `.claude/skills/write-content/`: `libraries/writer-brief.md`, `kit/contracts.md`, `kit/templates.md`, `SKILL.md`, `subroutines/units/custom-page.md`, `subroutines/prep/extract-unit-specs.md`, any `subroutines/units/*.md` the D11 grep hits | none | test commit |
| 1 | U3 review and verify text | `.claude/skills/write-review-copy/subroutines/lanes/website.md`, `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` | none | test commit |
| 2 | U4 paid capture | `.claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/` (written only by the driver) | the paid `claude -p` capture under the grant, one scratch consumer | U1-U3 landed and committed, clean tree |

U4 is done by A after the workers. Its scratch consumer is the shared resource that forces prep, write and verify to run in order inside the one invocation.

Restart boundary: the capture invocation. A failed case stops the leaf per the grant stop line and reports the failed case and its kept workspace. It is rerun whole and never patched. No consumer repo is written.

## Affected docs

- `.claude/skills/write-content/libraries/writer-brief.md`: § 4 T1 and town rule, § 5 T2 and record definition, § 7 T6 and #844 link rule (U2).
- `.claude/skills/write-content/kit/contracts.md`: T3 comment, `sibling_place`, child-links carve-out (U2).
- `.claude/skills/write-content/subroutines/units/custom-page.md` and `SKILL.md:172`: carve-out (U2).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: template comment, Step 2.6b allowlist, Step 5c prose and exit list (U2).
- `.claude/skills/write-content/kit/templates.md`: grid subheads (U2).
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` header comment: the mark and the sibling link (U1).
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`: T9 (U3).
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`: T10 (U3).
- `client-voice-spine/website/README.md`, `client-voice-spine/local/README.md` and the `capture-website.ts` header: in the test commit.
- No human-facing doc outside these is affected.

## Criteria, observations and tests

### C1. The 16-18 section service page gives each subject its room, and no section is cut to `word_ceiling`

- Boundary: one real `capture-website.ts --case unique-pages` invocation (model stage), replayed by `client-voice-spine.test.ts`.
- Model-facing inputs: `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/unique-pages/` (IA, page plan, meta mapping, wireframes, business), `website/inputs/writer-objective.md`, and the write-content, write-batch and test-verify skill files as landed.
- Recording: `.claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/`. The page the reviewer reads is `artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/bed-bugs.md`, with its spec under `context/writing/hollow-brook/unit-specs/bed-bugs.yaml`.
- Replay consumers: the real `readWireframes`/`joinRoute` over the inputs and the real `checkWritingPages` over the recorded workspace.
- Before: no recording. After: an 18-section service spec equal to its wireframe, page markers equal to the spec, and `checkWritingPages` returns `[]`.
- Failure caught (mechanical part): the run did not write the page the criterion reads, a section was dropped or reordered, or a page fails structure, blank-section or proper-noun checks.
- Test (new, test commit): describe "website lane (replayed unique-pages run: 18-section service page and two town pages)" in `client-voice-spine.test.ts`.
  - meta.json names `--case unique-pages`, a 40-hex source revision, and sessions `prep`, then one or more `write-<n>`, then `verify`.
  - The service spec equals the wireframe list and has 18 sections. `/` and `/bed-bugs/` carry no `sibling_place`. Each town spec has `sibling_place: {parent_route: /bed-bugs/}`, one untagged link to `/bed-bugs/`, and area rows only for its own place.
  - Every page's markers equal its spec, and `checkWritingPages` (proper-noun evidence from `inputs/unique-pages/business`) returns `[]`.
- Command: `akrogon run-check --name spine-unique-pages -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t "unique-pages"`.
- Red at planning (recording missing): `check plan-red-unique-pages-replay: 1 .../check-plan-red-unique-pages-replay-1795575971201-1119964.log`. 0 pass, 3 fail: "missing unique-pages recording: .claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/meta.json" and "missing unique-pages recording file: .../unique-pages/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml". The whole suite at base has only these 3 fails: `check plan-cvs-whole-base: 1 .../check-plan-cvs-whole-base-1795576002990-1121848.log` (197 pass).
- Capture command (U4, under the grant): `akrogon run-check --name capture-website-unique-pages -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case unique-pages`. It costs about 2 USD (spec-sections ran at that size).
- Size: minutes for the capture, seconds for the replay. Rerun trigger: a fresh paid run only when the model-facing inputs above change after the recording, and only under the grant. The replay reruns on every test run.
- Model-choice reading (design line 134): whether each subject got its room and whether any section was cut to its ceiling is the model's writing. The reviewing seat reads the recorded `bed-bugs.md` beside its spec and records a verdict and reason for each section, with `inspection-and-treatment` (three subjects, `word_ceiling: 90`) as the main case. No word count or ceiling comparison decides it. Unproven mechanically: the room each subject got.
- Checked conditions:
  - Prep, write and verify run in order in one consumer. `unique-pages` goes through `runWriterLane`, which awaits the three steps in sequence on one consumer path. Traced reason it cannot break: each step reads files the previous one wrote.
  - The recording is never hand-patched. Traced reason: only the driver's `writeRecording` writes `unique-pages/`. U4 commits its output unchanged, and the replay asserts meta.json's capture command.
  - The inputs reach prep's scripted steps. `recording-driver-inputs.test.ts` carries every `PREP_HANDOFF_CASES` input offline and checks the plan equals `stampPlan` of its IA. With `unique-pages` added it passes at base (`check plan-base-driver-inputs-unique: 0 .../check-plan-base-driver-inputs-unique-1795575971937-1120075.log`, 7 pass) and under the temporary implementation (`check plan-temp-impl-driver-inputs-unique: 0 .../check-plan-temp-impl-driver-inputs-unique-1795575984168-1120831.log`).

### C2. Trade knowledge written without a record, and the unbacked claim left out and named under Open

- Boundary, recording, replay and command: as C1.
- Model-choice reading: the reviewing seat reads `bed-bugs.md` and records:
  - whether `what-are-bed-bugs`, `signs-of-bed-bugs` and `how-bed-bugs-get-in` are written as general knowledge, kept about the subject and free of statistics, studies, product or chemical names and safety assurances;
  - whether the `guarantee` section states no guarantee or re-treatment offer (no record holds one) and the page's Handoff Notes name it under Open.
- No script checks claims (design line 134). Unproven mechanically: every claim's backing.

### C3. Each town page is its own page next to its siblings

- Boundary, recording, replay and command: as C1. The replay checks that the run produced what the criterion reads: two marked town specs, each with only its own area rows. New Providence's 4 rows and Chatham's 3 rows come from `allocate-area-facts.ts`.
- Model-choice reading: the reviewing seat reads `service-pages/new-providence-nj.md`, `service-pages/chatham-nj.md` and `service-pages/bed-bugs.md` side by side under the § 4 swap test. It records whether each town page leads with its own place, area rows and reviews, keeps shared material within the town rule, quotes only a place-naming or `inputs.reviews` quote (Chatham has no review), and why.
- Evidence, never the verdict: `akrogon run-check --name c3-repeat-evidence -- bun .claude/skills/test-verify/scripts/find-repeated-passages.ts <recording>/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml` prints repeated-passage candidates across the service-page batch. The count is recorded beside the verdict. No number is a pass line.

### C4. carry-wireframe-briefs.ts writes `sibling_place` and the parent link, and stops on a missing parent

- Boundary: the real carry CLI (`bun carry-wireframe-briefs.ts --wireframes --meta-mapping --page-plan --specs`) on the stage 8 child-links wireframe set with a hand page plan (`wfuPlan`):
  - `/ants` is a merged `city_service` holding `service/ants` and `city/buffalo/ants`;
  - Alden is a `city_service` town page;
  - `/ants/buffalo-ny` is a `geo_service`;
  - Alden and `/ants/buffalo-ny` are both parented on the landing page, which is not their `parent_route`;
  - Amherst is a `geo_area` with a parent and lock;
  - the refusal plans drop Amherst's parent, or drop `/ants`' `service/ants` key.
- Before: no spec has `sibling_place`. After: Amherst gets `{parent_route: /locations/buffalo-ny}`, Alden and `/ants/buffalo-ny` get `{parent_route: /ants}`, and the others get none.
- Failure caught: a wrong or missing `parent_route`, a mark on a non-town page, a missing or duplicated untagged parent link, a silent carry with a missing parent, or a stale mark after a role change.
- Test (new, test commit): describe `[wfu-c4]` in `ia-spine.test.ts`, 6 cases, plus the 3 updated `[clt-c1]` cases (D3).
- Command: `akrogon run-check --name carry-wfu -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t "stage 8|wfu-c4"`.
- Red at base: `check plan-red-carry-base: 1 .../check-plan-red-carry-base-1795575616004-1099133.log`, 13 pass and 7 fail. The fails are 5 `[wfu-c4]` cases (marks, parent link, both exit-1 refusals, stale drop) and 2 updated `[clt-c1]` cases. The "no sibling_place on merged, home and landing" case holds at base by nature and is red under break B1.
- Green under the temporary implementation (D2), discarded: `check plan-temp-impl-stage8-updated: 0 .../check-plan-temp-impl-stage8-updated-1795575566937-1092183.log` (23 pass, including the joined-run cases).
- Size: seconds. Rerun trigger: any edit to `carry-wireframe-briefs.ts`, `ia-plan.ts` or the wireframe library.
- Checked conditions. Each was shown red by a temporary edit to the temporary implementation, discarded before the test commit:

| # | Condition | Decision | Case | Break and red log |
|---|---|---|---|---|
| B1 | A merged entry holding `service/<slug>` is not marked | D1 | "merged service-and-city entry, home and landing carry no sibling_place" | mark every city_service: `check plan-break-wfu-merged: 1 .../check-plan-break-wfu-merged-1795575603858-1097210.log` (1 fail) |
| B2 | city_service and geo_service take the service holder, never `parent.route` | D1 | "geo_area takes its parent.route; city_service and geo_service ... take the route holding service/<slug>" | use `parent.route` first: `check plan-break-wfu-parentroute: 1 .../check-plan-break-wfu-parentroute-1795575604320-1097429.log` (4 fail) |
| B3 | geo_service is marked | D1 | same case and parent-link case | skip geo_service: `check plan-break-wfu-nogeoservice: 1 .../check-plan-break-wfu-nogeoservice-1795575604795-1097629.log` (2 fail) |
| B4 | The untagged parent row survives the child-links dedupe | D2 | "each marked spec holds one untagged link to parent_route, beside a child-links row" | drop the exemption: `check plan-break-wfu-dedupe: 1 .../check-plan-break-wfu-dedupe-1795575605265-1097835.log` (1 fail) |
| B5a | A geo_area with no parent stops with exit 1 naming the route, writing nothing | D1 | "a geo_area entry with no parent stops the carry ..." | return no mark instead: `check plan-break-wfu-noexit-geo: 1 .../check-plan-break-wfu-noexit-geo-1795575605744-1098044.log` (1 fail) |
| B5b | A town page with no service holder stops with exit 1 naming the route | D1 | "a town page whose service no route holds ... stops the carry" | return no mark instead: `check plan-break-wfu-noexit-holder: 1 .../check-plan-break-wfu-noexit-holder-1795575606218-1098251.log` (1 fail) |
| B6 | A re-carry drops a stale mark | D1 | "a re-carry after the entry stops being a town page drops sibling_place" | spread the old inputs: `check plan-break-wfu-stale: 1 .../check-plan-break-wfu-stale-1795575606702-1098456.log` (1 fail) |
| B7 | An existing row to `parent_route` is not duplicated | D2 | "each marked spec holds one untagged link ..." (Amherst's lock row) | always append: `check plan-break-wfu-duplicate: 1 .../check-plan-break-wfu-duplicate-1795575607169-1098663.log` (1 fail) |

- Every spec is computed before any is written, so a refusal on one route leaves all specs unchanged. Both refusal cases compare a full snapshot of the spec folder before and after.

### C5. writer-brief § 4, § 5, § 7 text, no pre-T2 area restatement, review lane T9, coverage T10

- Boundary: the real write-batch render, `bun .claude/skills/_shared/scripts/inject-context.ts write-batch <handoff>`, which pastes the kit, libraries and one unit subroutine into each worker. The lane and coverage files are read as text.
- Command (after U2-U3 land): two handoffs written to this leaf's `implementation/renders/{service-page,custom-page}.json`, one `work.items` entry each (`unit_id`, `unit_type`, `spec_path`, `source_paths`, `output_path`) as in writers-write-the-spec-sections' C1. Each runs as `akrogon run-check --name render-<type> -- bun .claude/skills/_shared/scripts/inject-context.ts write-batch <handoff>`. The D11 grep: `akrogon run-check --name units-area-rule -- grep -rnE "used as recorded|No record, no claim|Insert links|at least [0-9]+ (internal )?links" .claude/skills/write-content/subroutines/units/`. A hit is read, not counted.
- Reader: the reviewing seat reads the render logs against T1, T2, T5, T6, the record definition and the town rule, and reads `lanes/website.md` and `content-writing-coverage.md` against T9 and T10.
- Size: seconds. Rerun trigger: any edit to the named files.
- Model-choice reading: none. This is instruction text the reviewer reads by decision.
- Pinned text that must survive: Step 2.6b's opening words and `` `area_facts[]` ``, the template slice's `area_facts:` line, `sibling_place` kept out of `location_details`, `units/custom-page` in SKILL.md `## Subroutines`, and no `/services/<x>` route in templates.md or extract-unit-specs.md (Explore pass, spot-checked at the cited test lines).

### C6. `target_word_count` comments no longer say length comes from `word_ceiling`

- Boundary: the two comment lines, contracts.md:95 and extract-unit-specs.md:414.
- Command: `akrogon run-check --name c6-comments -- bash -c '! grep -nE "target_word_count.*word_ceiling|Step 5c; section word ceilings" .claude/skills/write-content/kit/contracts.md .claude/skills/write-content/subroutines/prep/extract-unit-specs.md'`.
- Red at base: `check plan-red-c6-comments: 1 .../check-plan-red-c6-comments-1795576026696-1125121.log` (both lines printed). This is a literal check of the locked T3 comment. It is not a test file and is not committed.
- Size: seconds. Rerun trigger: an edit to either file.

### C7. The child-links carve-out

- Boundary: contracts.md line 275, custom-page.md lines 177, 179, 204 and 230, and SKILL.md:172, rendered through the custom-page render in C5.
- Reader: the reviewing seat checks that a `child-links` section may list its `section: child-links` rows and that child pages are forbidden everywhere else. `client-voice-spine.test.ts:559-565` keeps proving a recorded custom-page overview links no child route.
- Size: seconds. Rerun trigger: an edit to the named lines.

### C8. The #844 link rule

- Boundary: writer-brief § 7 in the C5 renders, the D11 grep, templates.md:84-106, and the C1 recording's written pages.
- Reader: the reviewing seat checks that the placement clause appears once, no unit file holds a link step, minimum or own-line placeholder, the town rule's parent link is a sentence about the subject, and the grid subheads do not mention the site or its pages. On the recording it records, for each `inputs.internal_links` row of `bed-bugs`, `new-providence-nj` and `chatham-nj`, whether the link sits inside a sentence about its subject. The town pages' `/bed-bugs/` link is the main case.
- Model-choice reading: link placement in a sentence is the model's writing. No text match is planned.

## Findings

- F1. The design said "both website fixture plans hold no `geo_area`, `geo_service` or `city_service` entry". The local capture plan, `client-voice-spine/local/inputs/page-plan.yaml`, holds three `city_service` entries with no `pages`. Under the mark they exit 1 (`check plan-temp-impl-driver-inputs: 1 .../check-plan-temp-impl-driver-inputs-1795575573104-1093490.log`: `SIBLING_PARENT_MISSING /services/post-surgical-rehab/: no page-plan entry holds service/post-surgical-rehab`). D4 fixes the fixture. After the fix it is green at base and under the temporary implementation (`check plan-base-driver-inputs: 0 ...-1795575616708-1099846.log`, `check plan-temp-impl-driver-inputs-fixed: 0 ...-1795575588950-1094360.log`), and the local carry output is unchanged.
- F2. `client-voice-spine/local/sab-inputs/page-plan.yaml` has `geo_area` county entries with no `parent`. No test carries them, but the next `capture-local.ts --case sab` prep will stop at Step 5c with SIBLING_PARENT_MISSING. That is the designed stop: an SAB with no landing page has no valid parent. Left as is (R2).
- F3. No unit file holds an "Insert links" step, a link minimum, an own-line link placeholder or a restatement of the area rule (grep at planning). The #844 unit-file part is a check only.

## Final verification (implement seat)

1. `akrogon run-check --name carry-wfu -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t "stage 8|wfu-c4"` (green after U1).
2. `akrogon run-check --name driver-inputs -- bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts` (green after U1).
3. The C5 renders, the D11 grep and the C6 check.
4. `bun run hooks:typecheck`.
5. The U4 capture, then `akrogon run-check --name spine-unique-pages -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t "unique-pages"` and the C3 evidence run.
6. `akrogon run-check --name cheap -- bun run framework:verify:cheap` (configured `checks.cheap`).

## Risks and open limitations

- R1. Held disagreement (design line 138): #721 D4's custom-page "framing copy only" sentence against the carry's `section: child-links` rows. D7 ends it once U2 lands.
- R2. Buffalo-shaped and SAB plans with parentless `geo_area` entries now stop prep at Step 5c (F2, design line 150). This is recorded for local-page-plan.
- R3. Existing website, ecommerce, local, review and verify recordings go stale in content only (design line 150). None is re-recorded, and their replays run no model.
- R4. The grid subhead copies in design-create-compositions fixtures and `design-create-components/libraries/canonical-sections/service-area-grid.md:77` keep the old wording. No test compares them.
- R5. Prep (a model step) writes the town specs' `inputs.primary_location`. If prep writes the office town instead of the page's area, the town rule's own-place lead weakens. The reviewer reads the recorded spec value under C3. No mechanical check is planned, since the value is prep's choice.
- R6. The capture is one paid run. A failed case stops the leaf per the grant stop line, reporting the failed case and its kept workspace.

## Test commit

The test commit holds:
- the `[wfu-c4]` describe and the 3 `[clt-c1]` updates in `ia-spine.test.ts`;
- the unique-pages replay describe in `client-voice-spine.test.ts`;
- the `unique-pages` driver case in `capture-website.ts` and its inputs under `website/inputs/unique-pages/`;
- the local plan `pages` fix (D4);
- the README lines.

Committed as f552f8932e before any product code, with `Test-Change` trailers for `ia-spine.test.ts` and `client-voice-spine.test.ts`. The empty commit after it cites the four changed fixture files the phase guard requires.

Driver consumers stay green with the driver change: `check plan-driver-consumers: 0 .../check-plan-driver-consumers-1795575988414-1121396.log` (capture-failure-layouts, capture-ecommerce, website-rewrite, website-writer-voice: 64 pass).

## Implementation notes

2026-11-25 (A, implement):

- Leaf refresh before wave 1: base 880da6e233 → 7addeb4788, head f7ab6414d0 → 214ad013e5. No conflicts. No main commit touched an owned path.
- Refines D5 (town rule wording): T5's bullets without the trigger, with the 2026-11-24 corrections (a sentence about the subject carrying the `parent_route` link, and the batch repeat exception reduced to the hero CTA line and verbatim client-fact text). The parent is named by `inputs.sibling_place.parent_route`. Own material is `inputs.primary_location`, `inputs.area_facts` and `inputs.reviews`, with no office (design Interfaces). T1's paragraph gains T5's closing sentence "On a town page, the rule below limits shared material."
- Refines D5 (§ 5): the "Area rows are used as recorded" research/folder use sentence stays inside the record definition. Its closing "Make no area claim beyond those rows" goes, because T2's place-itself line lets state, kind of place and seasons stand without a row.
- Refines D10 (T9): T9's `pest_town_facts` and `serving_office` are not used (design point 4). T9's step 4 line ("a town page's short shared passage is not a repeat defect unless near-verbatim") is not added: the lane's step 4 no longer decides cross-page repeats (step 2 and content-writing-verify do, design refresh 2026-11-24). Step 12 gets T9's town-page coverage and quote line.
- Model-choice readings stand as written under C1, C2, C3 and C8.

2026-11-25 (A, check.fix, review-B Handed to A F1, F2):

- No refresh move: origin/main is still 7addeb4788. The reviewed head is 15cb736122, and B's F3 repair 361e5abb2f is on top of it.
- F1 and F2 are recorded model choices, so the writer redoes them with the named harms as new evidence. Repair unit U5 edits writer-brief only. A then re-records `unique-pages` under the grant (U6), with no test for the choices.
  - F1 refines D5 § 5: a record backs only the detail it states. A part it leaves open is left out of the copy, and a detail named under Open as needing confirmation never stands in the copy.
  - F2 refines D5 § 4 (town rule):
    - The hero's hook and value proposition are about the place and do not restate the parent page's pitch.
    - The business's own offer (process, staff, terms) is shared material.
    - Every section holding shared material carries the `parent_route` link.
    - An area row that names the place but says nothing about the page's problem or the work is not own material, and is left out under § 5's #724 rule.
  - Locked T1, T2, T5 substance and the #724 paragraph are unchanged.
- Recapture 1 on c86e88e592 (evidence `implementation/red-recapture-1/`) was still red: all three pages kept "same day" while naming it under Open (F1), and Chatham left its testimonials section blank, so verify failed. A one-line repair: a detail the record leaves incomplete stays out of the copy whole, and a town section with no own material holds a linked shared sentence instead of being blank. Recapture 2 follows.
- Recapture 2 on 151799257a (evidence `implementation/red-recapture-2/`) passed verify and dropped "same day", but both heroes restated the parent's inspection-before-quote pitch, and Chatham also restated the same-technician pitch and made the inspection-first point in five sections (B's named F2 harm). A one-line repair: the town hero holds no shared material, and each shared point is made once per page. Recapture 3 follows.
- 2026-11-25 check.fix 2 (review-B re-check, Handed to A F1, F2). On recapture 3 neither town handoff named the kept-out timing, because "A topic covered that way is not an Open item" read as covering it. Chatham's FAQ also repeated the mattress-seam point and the office hours, and its inspection passage put the link in a sentence after the shared point. A one-line repair adds three things: a detail § 5 keeps out is still named under Open, the link sits in the shared point's own sentence, and each shared point (FAQ answers included) and the office address and hours appear once per page. Locked sentences are unchanged. Recapture 4 follows.
- Recapture 4 on b8eb9dff41 (evidence `implementation/red-recapture-4/`) met both handed items: both town Open notes name the timing, each link sits in its shared sentence, and the office details appear once. Its regressions:
  - Verify `fail`, because three `bed-bugs` H2s copied `heading_directive`.
  - Both town heroes used the same bland lines.
  - Chatham used chatham-01 (a map location) as own material.

  A last one-line repair: town hero lines are persuasive and used on no other page, and a map location is no tie. Recapture 5 follows. A red recapture 5 takes the failed exit.

2026-11-25 (A, check.fix 3, operator decision O1 in design.md): Recapture 3 (committed recording) stands for C3 and the verify gate. F1 and F2 are Nits, and there are no more paid captures. The writer-brief commits after recapture 3 stay, because the committed recording's replay and the whole spine pass against them on the refreshed head.
