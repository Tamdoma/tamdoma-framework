# Plan: page-briefs-name-their-area

Slot A, plan.synthesis, 2026-11-19. Base `6e5e75854` (page-sources-follow-the-office landed, so `PageBrief.office` and the page-computed section source exist). Source: Tamdoma/tamdoma-framework#709. No credential, grant or paid call: the design names no variable, `akrogon status` prints no `Missing:` line, `readiness.yaml` holds no grant, and every step runs local scripts.

## Read first

- `docs/reference-index.md` (IA spine line), `.claude/hooks/tests/fixtures/ia-spine/README.md` §Stage 6 (recording layout, re-record trigger, restart boundary per case).
- `.claude/skills/arch-create-wireframe/kit/contracts.md` §Route Facts (73), §Local Area (198), §Geo Pages (202), §Briefs (206).
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts:50` (`PageView`), `:135-170` (`officeRef`, `pageSection`), `:172-192` (stem brief, which gets no area topic), `:194-284` (per-page loop and the `PageBrief` literal at `:268`).
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts:116-161` (`resolve`, `checkSections`, which also resolve every `required_topics` source), `:181-182` (the `AREA_SECTION_MISSING` rule).
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:77-86` (`PageBrief`), `:113-124` (`RouteFactsPage`), `:175-193` (`PAGE_BRIEF` strict shape), `:365-368` (`sectionBriefs`, which keeps `required_topics` with their sources).
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts:62-85` (the carry copies `sectionBriefs(view)[id]` whole into `sections.<id>.brief`).
- `.claude/skills/arch-create-wireframe/test/section-traceability/` and `scripts/verify-section-traceability-fixtures.ts` (the gate's own fixture suite, `bun run test:section-traceability`).
- `.claude/hooks/tests/ia-spine.test.ts` stage 6 helpers (`handSet`, `writeSidecars`, `replayFrom`) and the new `twoAreaSet`, `wireTwoAreaSet`, `areaTopicsOf`, `[wf-a1]`, `[wf-a2]`, `[wcp-a1]`.
- Prior leaf plan `issues/closed/page-sources-follow-the-office/page-sources-follow-the-office/plan.md` U5 (the regeneration procedure this plan reuses).
- `learnings/LESSONS.md`: 2026-11-12 "changing a function's output can break a sibling test that no configured check runs" (applies: the widened rule breaks `test:section-traceability`, which `checks.cheap` does not run); 2026-09-26 "a docs-affected gate keyed to one sentence misses a second stale claim" (applies: four subroutine lines restate the old rule); 2026-11-13 "re-measure every field whose computation changed" (applies to D7: regenerate by running the scripts, never patching); 2026-10-24 `Test-Change:` single-line trailers.

## Decisions

- **D1 `PageBrief` gains `page_role?: string`, `services?: string[]` and `area?: string`.** They go after `office` in the type and in `PAGE_BRIEF` (`page_role: optional(text)`, `services: optional(list(text))`, `area: optional(text)`). Assembly writes `page_role: page.page_role` and `services: page.services` on every page brief, and `...(page.area === undefined ? {} : { area: page.area })`, all after `office`. The type, the shape and the write land together, because the strict reader refuses unknown keys. The fields stay optional so briefs written before this leaf still read.
- **D2 The area topic.** In the per-page loop, after `required_sections` is built from the kept sidecar sections and the operator-added sections, the entry whose `section_id` is `local-area` gets one topic appended at the end of its `required_topics`: `{topic: "Local facts about <area>, this page's own area", source: <that entry's own source>}`. This happens only when `page.area` is set. The source is the entry's computed source: for a sidecar `client_fact` section it is the `officeRef` result (`locations/<page office>/geo-areas.md`), and for an operator-added section it is its operator ref. One mapping step covers both section kinds. The stem brief gets no area topic. `'local-area'` becomes a `LOCAL_AREA` constant in the script.
- **D3 Gate rule widening.** `verify-section-traceability.ts:181` becomes `stemPages.some((page) => page.page_role === 'city_service' || page.area !== undefined)`. The detail becomes `a stem holding a city_service page or a page with an area needs local-area`. The code, subject (`<stem>`) and field (`sections`) stay. No new gate.
- **D4 Open question (do topics sharing a `source.ref` form one writer subject?).** No live writer rule says so. `write-content/libraries/writer-brief.md` §4 holds only "Do what the unit spec says this page is for". `units/custom-page.md:163` and `units/core-homepage.md:124` cover each `required_topics` entry. The map-rebuttal-D claim cites a Buffalo local writer brief, not the live library. The topic text already names the area and "this page's own area", so it stands as its own subject even if a writer grouped topics by ref. The text stays as the design locks it.
- **D5 Gate fixture update.** The widened rule fails four of the six gate fixtures, whose `location` stem holds the Amherst geo page (`area: Amherst`) without `local-area`. Planning run: `check plan-temp-sectrace: 1 …/implementation/check-plan-temp-sectrace-1795063183920-3546683.log`, `2/6 fixtures match`. The fix goes in each of `fixture-pass`, `fixture-unbacked-section`, `fixture-unmapped-card-topic` and `fixture-unmapped-card-topic-waived`, in five files under `wireframes/`:
  - `wireframes/location.md`: insert `local-area` after `services-grid` and renumber.
  - `_section-source-map/location.yaml`: add the `local-area` sidecar section, copied from that fixture's `service-location.yaml` (`client_fact`, `locations/buffalo-ny/geo-areas.md`, `topics: []`).
  - `wireframes/briefs/location.yaml`: add the same stem `SectionEntry`.
  - `wireframes/briefs/location/locations/buffalo-ny.yaml` and `…/buffalo-ny/amherst.yaml`: add the page `SectionEntry`. Amherst's entry holds the D2 area topic as assembly writes it.

  `expected.json` does not change. `fixture-area-section-missing` and `fixture-source-map-missing` keep their verdicts unchanged (same planning run). Fixtures not changed this way would fail the gate's own suite, which no configured check runs (lesson 2026-11-12).
- **D6 Docs say the widened rule wherever the old one is stated.** See the Docs checklist. Lines that only name the old page set would make the pool-stems model omit `local-area` on an area stem, and the gate would then halt.
- **D7 Recorded output regeneration.** Buffalo `run/`, Buffalo `first/`, national `run/` and e-commerce `run/` regenerate by running `plan-units.ts` and `assemble-wireframes.ts` over each recording's own inputs and model outputs (U4). Planning dry run with the temporary implementation:
  - Only `wireframes/briefs/**` page briefs moved: 82 Buffalo files, 2 national and 1 e-commerce. National and e-commerce move because every page brief now carries `page_role` and `services`.
  - `route-facts.yaml`, `units/`, cards and sidecars came out byte-identical.
  - With them, `[wf-c8]` and every replay passed (`check plan-temp-iaspine-3: 0 …-1795063287029-3580033.log`, 151 pass).

  Nothing under `run/` or `first/` is edited by hand, and model outputs are never rewritten.
- **D8 Stage 6 becomes formally stale and is not re-recorded here.** `kit/contracts.md` §Local Area and §Briefs and the pool-stems prose are model-facing inputs (README trigger). The re-record belongs to claims-need-a-record, which this leaf blocks (design, forks/recordings-and-split.md 1). The recorded Buffalo `location` sidecar already holds `local-area` (`run/` and `first/` `_section-source-map/location.yaml:73`), so the replays need no new model output.
- **D9 Hand set.** `twoAreaSet()` is the Buffalo hand set for `ants` and `wasps`, plus the scope's `/locations/buffalo-ny/cheektowaga`. The `location` stem then holds the landing and two geo pages of different areas (Amherst, Cheektowaga). The two service hubs give the `service` stem members whose `services` differ, so copying a stem member's value fails.
- **D10 Test helper `writeSidecars` (committed with the tests).** It adds `local-area` on a stem holding a `city_service` page or a page with an area. This stands in for what the widened rule asks of pool-stems. Without it, every hand-set test running the gate would halt on the `location` stem (planning run `check plan-temp-iaspine-2: 1 …-1795063224312-3553808.log`). On base it changes no existing result: the full suite on the test-only head ran 151 pass and only the 3 new cases failed (`check plan-base-suite: 1 …-1795063487784-3670587.log`).

### Brief and design notes for review

- Design "each equal to its route-facts field and absent when route facts have none": route facts always hold `page_role` and `services` (`RouteFactsPage`, both required). D1 therefore always writes them, and `services` may be `[]`, which equals the route facts. Only `area` can be absent.
- The design's owned surfaces leave out the four gate fixtures (D5) and the four subroutine lines (D6). Both follow mechanically from widening the rule's page set: the first keeps the gate's own suite green, and the second keeps the model told the rule the gate enforces.
- Open limitation: no live unit writer is proven to read the area topic. `units/location-page.md` writes fixed sections and does not read `sections.<id>.brief`. The writer-side town rule is the writer-follows-spec #722 leaf's work (design exclusion). This leaf proves the topic reaches the unit spec (criterion 3) and nothing past it.

## Interfaces

- `PageBrief.page_role?: string`, `PageBrief.services?: string[]` and `PageBrief.area?: string`, equal to the route-facts fields (D1).
- The area topic `{topic: "Local facts about <area>, this page's own area", source: <local-area section source>}`, last in the page brief's `local-area` `required_topics`, only on a page whose route facts hold `area` (D2).
- The gate detail `AREA_SECTION_MISSING: <stem> sections: a stem holding a city_service page or a page with an area needs local-area` (D3).

## Units and waves

Implement config is `subagents`. There are two waves. No unit uses a live fixture, account or site.

### Wave 1

- **U1 brief fields and area topic.**
  - Owns `.claude/skills/_shared/libraries/wireframe/wireframe.ts` and `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` (D1, D2).
  - Prerequisites: none.
- **U2 gate rule and gate fixtures.**
  - Owns `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` (D3) and the 20 files in D5 under `.claude/skills/arch-create-wireframe/test/section-traceability/{fixture-pass,fixture-unbacked-section,fixture-unmapped-card-topic,fixture-unmapped-card-topic-waived}/wireframes/`.
  - Prerequisites: none.
  - Its commit carries one `Test-Change:` trailer per fixture directory with its file count, citing D5.
- **U3 docs.**
  - Owns `.claude/skills/arch-create-wireframe/kit/contracts.md`, `kit/process-wireframing.md`, `subroutines/finalize/pool-stems.md`, `subroutines/finalize/section-traceability.md` and `subroutines/definition/section-skeleton.md` (D6).
  - Prerequisites: none.

### Wave 2

- **U4 regenerate recordings.**
  - Owns `.claude/hooks/tests/fixtures/ia-spine/wireframes/{buffalo,national,ecommerce}/run/deliverables/architecture/wireframes/<case>/wireframes/` and `wireframes/buffalo/first/deliverables/architecture/wireframes/buffalo/wireframes/`.
  - Prerequisites: U1.
  - The procedure runs once per target, from the worktree root, in a fresh `mktemp -d` directory `T`:
    1. Copy the business folder to `T/business`. Buffalo uses `fixtures/ia-spine/buffalo/business` with `wireframes/buffalo/inputs/gbp-profiles.yaml` copied over `facts/gbp-profiles.yaml`. National and e-commerce use `fixtures/ia-spine/<case>/business`.
    2. Copy the target's `deliverables/` to `T/deliverables`.
    3. Run `bun .claude/skills/arch-create-wireframe/scripts/plan-units.ts --plan <scope> --competition fixtures/ia-spine/reads/<case>/run --business T/business --deliverables T/deliverables --project <case> --specs T/specs`. The scope is `wireframes/buffalo/inputs/scope.yaml` for Buffalo `run/`, `inputs/scope-first.yaml` for Buffalo `first/`, and `fixtures/ia-spine/evidence/<case>/scope.yaml` for the others.
    4. Run `bun .claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts --evidence T/deliverables/architecture/evidence/<case> --wireframes T/deliverables/architecture/wireframes/<case> --business T/business`.
    5. Replace the target's `wireframes/` directory with T's.
  - Each target runs under `akrogon run-check --name regen-<case>-<round> -- sh -c '<steps>'`, with the steps inline.
  - `git --no-pager diff --name-only` must then show only `…/wireframes/<case>/wireframes/briefs/**` page brief paths. A moved `route-facts.yaml`, unit, card or sidecar means a wrong input and stops the unit. The report lists the diff.
  - The commit carries one `Test-Change:` trailer per changed directory with its file count, citing brief criterion 4 and the regen logs.

### Docs

- `kit/contracts.md`:
  - §Local Area: every stem holding a `city_service` page or a page whose route facts hold `area` holds `local-area`. On such a page, assembly appends the D2 topic to that page brief's `local-area` section with the section's own source.
  - §Briefs: the page brief YAML gains `page_role: <page_role>`, `services: [<service>, ...]` and `area: <area>  # pages whose route facts hold one`, each copied from route facts.
- `kit/process-wireframing.md:59`: the checklist line names a `city_service` page or a page with an area.
- `subroutines/finalize/pool-stems.md:62`: the same page set.
- `subroutines/finalize/section-traceability.md:52`: the `AREA_SECTION_MISSING` row names the same page set.
- `subroutines/definition/section-skeleton.md:24`: the same page set.
- No other agent or human doc is affected:
  - `libraries/section-patterns.md:36` already lists "Location pages" for `local-area`.
  - The write-content docs are excluded: Step 5b goes to area-facts-follow-the-place, and the writer rule goes to #722.

## Criteria, proofs and conditions

Every proof runs from the worktree root through `akrogon run-check`. Each size is for a single run. Every criterion is mechanical with one right answer (the route-facts field and the design's literal topic text). No criterion is a model choice.

### C1: services, page_role, own area and one area topic

- **Boundary:** the `assemble-wireframes.ts` CLI and its page brief files on the D9 hand set, plus the gate CLI.
- **Before:** briefs hold no `services`, `page_role` or `area`, and `local-area` holds no area topic.
- **After:**
  - Every page brief's `services` and `page_role` equal its route facts.
  - Amherst and Cheektowaga each hold their own `area` and exactly one area topic, `{section_id: local-area, topic: "Local facts about <area>, this page's own area", source: <local-area source>}`.
  - The landing (same stem) holds neither, the stem brief holds no area topic, the two geo topics differ, and the gate passes.
- **Failure it catches:** #709 (every geo brief identical to its parent's).
- **Test:** `[wf-a1]`.
- **Command:** `akrogon run-check --name c1-wf-a1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wf-a1'`.
- **Size:** seconds.
- **Rerun trigger:** `wireframe.ts`, `assemble-wireframes.ts`, `verify-section-traceability.ts`, `plan-units.ts`, or the stage 6 helpers.
- **Red on base:** `check plan-red-base-new: 1 …/implementation/check-plan-red-base-new-1795063459557-3665343.log`, output `error: / services Expected: [] Received: undefined`.
- **Temporary implementation green:** `check plan-temp-new: 0 …-1795063397399-3636665.log`, 3 pass.

Conditions checked. Each red ran on the temporary implementation with one violating edit, through `-t 'wf-a1|wf-a2'`:

- **C1a. The topic names this page's area, not a stem member's (D2).** The brief is built per `page` inside the member loop.
  - Red with V1 (area of the stem's first member with an area): `check plan-red-v1-stem-first-area: 1 …-1795063425583-3644745.log`, `error: /locations/buffalo-ny/cheektowaga`, `-1 +1`.
- **C1b. The topic's source is the section's computed source, not `facts/local.md` (D2).**
  - Red with V2: `check plan-red-v2-local-md-source: 1 …-1795063426152-3645088.log`, `error: /locations/buffalo-ny/amherst` in `[wf-a1]`, and gate `SOURCE_UNRESOLVED … client_fact facts/local.md names no business record` in `[wf-a2]`.
- **C1c. Exactly one area topic.**
  - Red with V3 (topic appended twice): `check plan-red-v3-duplicate-topic: 1 …-1795063426704-3645360.log`, `-0 +8`.
- **C1d. No topic on a page without `area`.**
  - Red with V4 (no area guard, office name in its place): `check plan-red-v4-no-area-guard: 1 …-1795063427420-3645599.log`, `error: /locations/buffalo-ny`.
- **C1e. The stem brief holds no area topic.**
  - Red with V5 (stem brief takes the first member's topic): `check plan-red-v5-stem-brief-topic: 1 …-1795063428149-3645935.log`, `-1 +10`.
- **C1f. `services` come from the page, not a stem member (D1).**
  - Red with V6 (`members[0].services`): `check plan-red-v6-stem-member-services: 1 …-1795063428881-3646283.log`, `error: /wasps services`.
- **C1g. `page_role` comes from the page (D1).**
  - Red with V7 (`members[0].page_role`): `check plan-red-v7-stem-member-role: 1 …-1795063429603-3646654.log`, `Expected: "geo_area" Received: "gbp_landing_page"`.
- **C1h. The brief carries `area` (D1).**
  - Red with V9 (`area` omitted, topic kept): `check plan-red-v9-brief-no-area: 1 …-1795063431067-3647384.log`, `Expected: "Amherst" Received: undefined`.
- **C1i. A rerun cannot add a second topic.** Traced reason it cannot break: assembly builds every brief from sidecars and route facts. It reads an existing brief only to compare for `CHANGED` (`assemble-wireframes.ts:278-281`). `[wf-c4a]` also covers an unchanged rerun naming no page.

### C2: deliberate break and no `facts/local.md`

- **Boundary:** the gate CLI `--json` result, and the assembly CLI on a hand set whose business folder lacks `facts/local.md`.
- **After:**
  - With `facts/local.md` removed before `plan-units.ts`, assembly exits 0, Amherst holds one area topic, and the gate passes.
  - With `local-area` dropped from the `location` sidecar (a stem with no `city_service` page), assembly writes no area topic, and the gate exits 1 with codes exactly `[AREA_SECTION_MISSING]` and a detail starting `AREA_SECTION_MISSING: location sections:`.
- **Test:** `[wf-a2]`.
- **Command:** `akrogon run-check --name c2-wf-a2 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wf-a2'`.
- **Size:** seconds.
- **Rerun trigger:** the same as C1.
- **Red on base:** `check plan-red-base-new: 1` (same log), `Expected length: 1 Received length: 0`. On base it stops at the area topic check, so the gate break is shown on its own below.

Conditions checked:

- **C2a. The widened rule fires on an area stem (D3).**
  - Red with V8 (rule kept city_service-only): `check plan-red-v8-gate-city-only: 1 …-1795063430353-3647002.log`, gate `{"verdict":"PASS"…}`, `Expected: 1 Received: 0`.
- **C2b. A missing `facts/local.md` never halts.** Shown by V2's red above: any topic source naming `facts/local.md` fails this case.
- **C2c. The rule keeps `city_service` stems.** Traced reason it cannot break: D3 adds a disjunct to the existing predicate. `fixture-area-section-missing` (city_service stem without `local-area`) stays `FAIL AREA_SECTION_MISSING` in `test:section-traceability`.

### C3: stage 8 carry

- **Boundary:** the `carry-wireframe-briefs.ts` CLI and the unit specs it writes, over the Buffalo replay.
- **After:** each of the 16 geo pages' carried spec `sections.local-area.brief.required_topics` holds exactly one area topic, equal to `{topic: "Local facts about <area>, this page's own area", source: <its page brief's local-area source>}`. The landing spec holds none.
- **Test:** `[wcp-a1]`.
- **Command:** `akrogon run-check --name c3-wcp-a1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wcp-a1'`.
- **Size:** seconds.
- **Rerun trigger:** C1's paths, `carry-wireframe-briefs.ts`, or the Buffalo recordings.
- **Red on base:** `check plan-red-base-new: 1` (same log), `error: /locations/buffalo-ny/alden`, `-9 +1`.
- **After U1 and before U4:** red at the replay's recorded-brief comparison. **After U4:** green (planning dry run, `check plan-temp-new: 0`).

Conditions checked:

- **C3a. The carry keeps the topic and its source.** Traced reason it cannot break: the carry copies `sectionBriefs(view)[id]` whole (`carry-wireframe-briefs.ts:62`, `:80`), and `sectionBriefs` drops only the section `source`, never `required_topics`. Both are unchanged by this leaf, and `[wcp-c1]` `expectCarriedSpec` asserts the copy for every route.

### C4: recorded replays and suite

- **Boundary:** the ia-spine suite.
  - `replayFrom` reruns `plan-units.ts`, pool and assembly on each recording's inputs and model outputs, and compares `route-facts.yaml`, `units/` and `wireframes/` by value with `run/`.
  - Consumers: `[wf-c1]`, `[wf-c3-recorded]`, `[wf-c5a]`, `[wf-c5b]`, `[wf-c6a]`, `[wf-c8]`, `[psb-c3]`, `[seo-c1]`, `[seo-c2]`, `[wcp-c1]`, `[wcp-c2]`, `[wcp-a1]`.
  - `[wf-c4a-recorded]` reassembles over `first/`. `[e2e-c2]` and `[e2e-c3]` seed from `first/` and `run/`.
- **Before (temporary implementation, committed recordings):** 32 fail (`check plan-temp-iaspine-2: 1 …-1795063224312-3553808.log`). The fails are the replays above on stale briefs, plus the hand tests on `AREA_SECTION_MISSING` before D10.
- **After U1–U4:** all pass. The planning dry run gave 151 pass and 0 fail (`check plan-temp-iaspine-3: 0`).
- **Failure it catches:** a stale or hand-edited recording.
- **Command:** `akrogon run-check --name c4-ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`.
- **Size:** minutes.
- **Rerun trigger:** any U1–U4 path, a recording input under `fixtures/ia-spine/{buffalo,national,ecommerce,evidence,ia,reads,wireframes}`, or a rebase onto a leaf editing `assemble-wireframes.ts` (child-links-from-the-tree, area-facts-follow-the-place).
- **Model-facing inputs:** contracts §Local Area and §Briefs and the D6 subroutine lines.
  - Recording: the stage 6 sessions under `wireframes/<case>/session/`, formally stale per D8.
  - Real consumers that replay it: the tests above.
  - Unproven here: whether the pool-stems model adds `local-area` to an area stem it builds. The recorded Buffalo `location` sidecar already holds it, and the re-record is claims-need-a-record's.
- **"Regenerated, never hand-edited" evidence:** the U4 `regen-*` logs, the diff limited to page briefs, and the replay's by-value equality, which reruns the same scripts.

### Sibling checks (not criteria, run at implement end)

- `akrogon run-check --name sib-section-traceability -- bun run test:section-traceability`. Planning: red on the temporary implementation before D5 (`2/6`). D5 makes it 6/6.
- `akrogon run-check --name sib-wireframe-reader -- bun test ./.claude/skills/_shared/libraries/wireframe/wireframe.test.ts`. Planning on the temporary implementation: `check plan-temp-reader: 0 …-1795063333420-3619695.log`, 6 pass.
- `bun run hooks:typecheck` and the configured `checks.cheap`.

Restart boundaries: one regeneration target, and the suite.

## Out of scope

- `office` and source computation (page-sources-follow-the-office, landed).
- Step 5b and the allocator (area-facts-follow-the-place).
- The writer-side town rule and `inputs.sibling_place` (#722).
- Role-targeted operator topics and per-page section order (CHART.md Off route).

## Planning record

- Tests written: `[wf-a1]`, `[wf-a2]` and `[wcp-a1]`.
  - Helpers: `twoAreaSet`, `wireTwoAreaSet`, `areaTopicsOf`, `areaTopic`, and the optional `WfPageBrief` `page_role`, `services` and `area` test fields.
  - Changed helper: `writeSidecars` (D10).
  - No existing expectation changed.
- `bun run hooks:typecheck`: `check plan-typecheck: 0 …-1795063503520-3684816.log`.
- The worktree had no `node_modules`. The first suite run died on `Cannot find package 'js-yaml'` (`check plan-temp-iaspine: 1`), so the configured `setup` (`bun install --frozen-lockfile --backend=copyfile`) was run before the rest.
- The temporary implementation, the violation edits and the dry-run regeneration were discarded before the test commit (`git checkout -- .claude/skills .claude/hooks/tests/fixtures`). The scratch helper scripts live outside the repo.
- The branch holds the test commit only: `3367b876c test(wireframe): page briefs name their area, services and page role`.
