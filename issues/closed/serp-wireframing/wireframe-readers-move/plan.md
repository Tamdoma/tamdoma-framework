---
slug: wireframe-readers-move
phase: plan.synthesis
slot: A
base: e93f59dded1a2524ff48eeaf6857165e8da64ad7
worktree: /home/ivan/.akrogon/worktrees/framework/wireframe-readers-move
---

# Plan: wireframe-readers-move

Move every consumer of the wireframe set onto the shared reader (`.claude/skills/_shared/libraries/wireframe/wireframe.ts`). Write-content prep stops parsing `## Sections` in model prose. A script carries the briefs, section lists, H1 and lock links into the unit specs. The page planner, the composition checker and dev-build-astro move to the section ids the reader and the compositions name.

## Decisions

- **D1 Carry step is a script.** New `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` runs in prep after the specs exist (after Step 5, before Step 6). This follows `allocate-area-facts.ts` (Step 5b), the existing precedent for a script that writes into specs. Step 2.6 prose and `parse_sections_list()` are removed. The script imports `readWireframes`, `joinRoute` and `sectionBriefs` from the shared reader, and `parseMetaMapping` and `normalizeRouteKey` from `_shared/libraries/meta-slice/meta-mapping.js`.
- **D2 CLI.** `bun carry-wireframe-briefs.ts --wireframes <W> --meta-mapping <meta-mapping.md> --page-plan <page-plan.yaml> --specs <dir> [unit_id ...]`.
  - It reads every `<dir>/*.yaml` spec except `_`-prefixed files and `internal-links.yaml`. With unit ids it reads only `<unit_id>.yaml`, which serves Rewrite Mode.
  - It computes every spec first and writes only when all succeed.
  - It exits 1 on `ROUTE_STEM_MISSING`/`ROUTE_STEM_AMBIGUOUS` (WireframeError), a missing or blank H1 row (`H1_MISSING <route>`) or an unknown lock key (`LOCK_UNKNOWN <route> <key>`). Each refusal names the route and writes no spec.
- **D3 Spec fields written per spec (the design's open nesting question).**
  - `inputs.sections`: `joinRoute(W, route).sections`, a string list for every unit type, including `core-homepage` and `custom-page`.
  - Top-level `sections.<section_id>.brief` = `sectionBriefs(view)[section_id]` (`heading_directive?`, `resolution_brief`, `required_topics`, `word_ceiling`). The top-level `sections:` map is the one Step 2.6c already emits as a sibling of `inputs:`. Existing 2.6c framing keys (`headline`, `subhead`, `cta`, ...) under the same id are kept, and only `brief` is replaced.
  - `inputs.page_brief` = `{stem, blocks: stem_brief.blocks, prohibited_topics: page_brief?.prohibited_topics ?? [], prohibited_sections: (page_brief ?? stem_brief).prohibited_sections}`.
  - `inputs.seo.h1` = the meta-mapping H1 row. `inputs.target_word_count` = `null`.
  - Stale values from an earlier run are overwritten.
- **D4 Lock links.**
  - The page plan's `parent: {route, lock}` names one of the parent `gbp_landing_page` locks.
  - The script finds that key in `joinRoute(W, parent.route).locks`.
  - It writes `internal_links` entry `{to_route: parent.route, href: parent.route + (fragment ?? ''), anchor_text}`. A kept lock gives `href: /parent#section_id`. A dropped lock gives `href: /parent` with no fragment.
  - The entry replaces any existing entry for `parent.route`, keeping its `anchor_text`. With no earlier entry, the anchor text is the lock key.
  - `to_route` stays route-only because `batch-lane.ts:705-710` reconcile reads it for `RETAINED_LINKS_TO_RETIRED`.
  - `href` is a new optional key in write-content `kit/contracts.md`. The writer links to `href` when present.
- **D5 Homepage and custom pages.**
  - `core-homepage.md` drops its fixed outline and the "`inputs.sections` is null" lines (98, 110) and follows `inputs.sections` like every unit.
  - `custom-page.md` and `kit/contracts.md:235` change the same way. This is the one file outside the design's owned list, and the change follows from D3.
  - `kit/contracts.md` "Common fields" `sections: [string] | null` becomes `sections: [string]`.
  - Hero H1 canonical source (`kit/contracts.md:272`) becomes `inputs.seo.h1` for every unit type.
- **D6 check-writing-pages.** `readSpec` drops the null path, so `inputs.sections` must be a string list for every unit type. `structureIssues` drops its `sections === null` branches.
- **D7 Website review lane.** `write-review-copy/subroutines/lanes/website.md` reads `sections.<id>.brief.required_topics`, `inputs.page_brief.prohibited_topics` and `prohibited_sections` from the spec at `spec_path`, and uses them for SKILL.md question 4 ("did the writer miss what the brief asked for"). This is reviewer judgment only, and no script matches topic text (L1).
- **D8 Page planner.**
  - `page-planner.md` takes `wireframes_path` (W).
  - It resolves each custom unit route and each template member route with `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes W --route <route>`, and sets `wireframe_path = W/wireframes/<stem>.md` from the printed `stem`.
  - Template members that resolve to different stems split into one template unit per stem (`templates/<stem>.json`). A template whose members share one stem keeps its type naming.
  - Landing units stay `wireframe_path: null`. `record-composition-spine.ts` passes `wireframes_path` to the planner handoff.
- **D9 Lock fragments in check-candidate-bindings.js.**
  - A new flag `--compositions <dir>` reads `custom/*.json` and `templates/*.json` under the compositions output root.
  - Each composition's route (`page`, or each template member route) gains the consumer ids (`consumerId(section, normalizeContentAuthority(section))`) of its active sections as fragment anchors. The composition under check always adds its own.
  - A sliced section (`consumer: <id>--<slug>`), a multi-source section or a `consumer` override renders a different id, so `#section_id` stays `unresolved-ref`.
  - `finalize/composition-validator.md` (345, 371) passes `--compositions <output_path>`.
- **D10 Section id collision.**
  - New finding rule `id-collision`: a page's consumer id equals an id in the page's bound markup that is not a `data-section` root.
  - The bound markup is the `--mockup` file for single pages, or the mounted component inner ids for template members (the existing `--component-library` path).
  - Writer heading slugs are not DOM ids in dev and are excluded.
  - Output format: `<page> <consumerId> id-collision <id> design-create-compositions`, exit 1.
- **D11 Dev root id (the design's open question "which dev-build-astro file puts the root id").**
  - New kit pattern `.claude/skills/dev-build-astro/kit/pattern-section-container.astro`: root `<section data-section="<root-name>" id={sectionId} ...><slot /></section>`.
  - `subroutines/phases/component-build.md` Step 4 gains a rule that a section container root renders `id={sectionId}` from the pattern, replacing any literal mockup root id. The props block at 86-91 already declares `sectionId`.
  - `subroutines/phases/page-assembly.md` passes `sectionId=<consumer id>` to each section container, including the atom-mode wrapper at 357.
  - `scripts/verify-mockup-fidelity.js` treats a component root `id={sectionId}` as matching the mockup root id. A literal different id still fails.
  - EmDash (`kit/emdash/adapters.ts`) is out of scope (L3).
- **D12 Criterion 5 search.** Code files (`*.ts *.js *.mjs *.cjs` outside tests, fixtures and skill `test/` dirs) containing `## Sections` are exactly `wireframe.ts`, `validate-section-contract.ts` and `run-batch-lane-trace.ts`. The last writes the IA heading "## Sections (top-level routes)" and reads no wireframe. No skill or workflow prose holds `parse_sections_list` or the `wireframes_path + "/*.md"` glob.
- **D13 IA spine stage 8.** `fixtures/ia-spine/stages.json` gains `{n: 8, name: "write-content prep", mode: "real"}`. Stage 8 runs the D2 script real on the stage 6 replayed wireframes, the stage 7 meta-mapping and the case page plan for buffalo, national and ecommerce. Buffalo's plan copy links two children of `/locations/buffalo-ny` to its kept lock (`Wasp removal service` → `services-grid`) and its dropped lock (`Termite control service`).
- **D14 Re-record fixture inputs.** `composition-spine/live` and `client-voice-spine/website/inputs` get producer-layout wireframe sets, a page plan and an H1 meta-mapping, all hand-built:
  - `wireframes/wireframes/<stem>.md` stem lists
  - `wireframes/briefs/<stem>.yaml`
  - `wireframes/briefs/<stem>/<route-key>.yaml` where a page needs one
  - `wireframes/_section-source-map/<stem>.yaml`
  - `page-plan.yaml`
  - `meta-mapping.md` with an H1 column

  The new layout must pass `readWireframes` and the section-contract hook. The old flat `wireframes/*.md` files are removed. Stem names follow the units each fixture writes, and every spec route resolves to exactly one stem.
- **D15 Docs.** `test-audit-deliverable/libraries/rules/architecture.md` 61-96 moves from "Section Order (fixed)", "Section Contracts" and Required/Optional to the live contract: a `## Sections` stem list plus briefs, checked by the hook and the traceability gate. The `.claude/workflow/skill-dependencies.yaml` `wireframes_path` note names the briefs, the shared reader and the carry script. `contracts:verify` stays green.

## Open for the plan: answers

- Q1 Nesting of the section map: D3. Section briefs go under top-level `sections.<section_id>.brief`, the existing 2.6c map. Page-level fields go under `inputs.page_brief`. `inputs.sections` stays a string list.
- Q2 Which dev-build-astro file puts the root `id`: D11. `kit/pattern-section-container.astro` renders it, `component-build.md` Step 4 requires it, and `page-assembly.md` passes `sectionId`.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `learnings/LESSONS.md` lines 17, 178, 182, 187, 222
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (readers, `joinRoute`, `sectionBriefs`, error codes), `.claude/skills/_shared/scripts/read-wireframes.ts`
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (`parseMetaMapping`, `normalizeRouteKey`)
- `.claude/skills/arch-create-ia/kit/contracts.md:268-282` (page plan `parent: {route, lock?}`)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Steps 2.5, 2.6, 2.6b, 2.6c, 3, 5b, 6 and Rewrite Mode. `write-content/scripts/allocate-area-facts.ts` is the precedent.
- `.claude/skills/write-content/kit/contracts.md` (common fields, 235, 272), `subroutines/units/core-homepage.md`, `subroutines/units/custom-page.md`
- `.claude/skills/_shared/scripts/batch-lane.ts:705-710` (`to_route` reader)
- `.claude/skills/test-verify/scripts/check-writing-pages.ts:262-333`
- `.claude/skills/write-review-copy/SKILL.md:123`, `subroutines/lanes/website.md`
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md:220-275`, `scripts/check-candidate-bindings.js:260-300, 340-560`, `subroutines/finalize/composition-validator.md:340-380`
- `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js:97-150` (`consumerId`), `subroutines/phases/component-build.md:84-130`, `subroutines/phases/page-assembly.md:212-360`, `scripts/verify-mockup-fidelity.js`
- Tests: `.claude/hooks/tests/ia-spine.test.ts` (stages 6, 7, 8), `wireframe-readers-move.test.ts`, `check-writing-pages.test.ts`, `family-membership-spine.test.ts`, `client-voice-spine.test.ts` (website lane 450-1340, (e) at 2040)
- Recorders: `.claude/workflow/scripts/record-composition-spine.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/{capture-website,capture-review,capture-verify}.ts`

## Interfaces

- `carry-wireframe-briefs.ts` CLI: D2. Spec fields: D3 and D4. Spec shape as the stage 8 test reads it: `.claude/hooks/tests/harness/carried-spec.ts`.
- Unit spec additions: `inputs.seo.h1: string`, `inputs.page_brief`, `sections.<id>.brief`, `internal_links[].href?: string`. Removed: `inputs.sections: null`.
- Prep input: `page_plan_path` (the IA page plan) joins `wireframes_path` and the meta-mapping path in the write-content prep handoff.
- `check-candidate-bindings.js`: new `--compositions <dir>` flag and new `id-collision` rule (D9, D10).
- `kit/pattern-section-container.astro` props: `sectionId: string`, `className?: string`, slot.
- Page-planner handoff: `wireframes_path` input (D8).

## Waves

Three waves. Wave 1 holds three disjoint units, so this is not serial-solo.

### Wave 1

- **U1 write-content carry** (criteria 1, 2, 7)
  - Owns:
    - `write-content/scripts/carry-wireframe-briefs.ts` (new)
    - `write-content/subroutines/prep/extract-unit-specs.md` (Steps 2.5, 2.6, 2.6c, 3, 6, Rewrite Mode; keep the `### Step 2.6b` and `### Step 2.6c` headings that `client-voice-spine.test.ts:990` slices)
    - `write-content/SKILL.md` (prep input `page_plan_path`)
    - `write-content/kit/contracts.md`
    - `write-content/subroutines/units/core-homepage.md`
    - `write-content/subroutines/units/custom-page.md`
    - `test-verify/scripts/check-writing-pages.ts`
    - `write-review-copy/subroutines/lanes/website.md`
    - `.claude/hooks/tests/fixtures/ia-spine/stages.json`
  - Shared test resources: ia-spine fixtures, read-only. Prerequisites: none.
- **U2 compositions** (criterion 3, planner half of 5a)
  - Owns:
    - `design-create-compositions/scripts/check-candidate-bindings.js`
    - `design-create-compositions/subroutines/prep/page-planner.md`
    - `design-create-compositions/subroutines/finalize/composition-validator.md`
  - Shared test resources: none (tmp dirs). Prerequisites: none.
- **U3 dev root id and docs** (criteria 4, 5 docs)
  - Owns:
    - `dev-build-astro/kit/pattern-section-container.astro` (new)
    - `dev-build-astro/subroutines/phases/component-build.md`
    - `dev-build-astro/subroutines/phases/page-assembly.md`
    - `dev-build-astro/scripts/verify-mockup-fidelity.js`
    - `test-audit-deliverable/libraries/rules/architecture.md`
    - `.claude/workflow/skill-dependencies.yaml`
  - Shared test resources: repo `node_modules` astro, read-only. Prerequisites: none.

### Wave 2

- **U4 composition-spine re-record** (criterion 5a)
  - Owns:
    - `.claude/hooks/tests/fixtures/composition-spine/live/{wireframes/, meta-mapping.md, page-plan.yaml}`
    - `.claude/hooks/tests/fixtures/composition-spine/recordings/{write-content,page-planner,design-compose-batch}/`, `recordings.json`
    - `.claude/workflow/scripts/record-composition-spine.ts` (prep `page_plan_path`, planner `wireframes_path`)
  - Shared test resource: the paid grant.
  - Prerequisites: U1, U2.

### Wave 3

- **U5 client-voice website cascade** (criterion 6)
  - Owns:
    - `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/{wireframes/, meta-mapping.md, page-plan.yaml}`
    - `website/{happy,refine,repair}/`, `review/website/`, `verify/website/` recordings
    - `scripts/capture-website.ts` (prep `page_plan_path`)
  - Shared test resource: the paid grant, which is why it runs after U4.
  - Prerequisites: U1.

## Docs

- `write-content/kit/contracts.md`: sections list for all units, `href`, H1 source, page_brief and brief fields (U1).
- `write-content/subroutines/prep/extract-unit-specs.md`: the carry step replaces Step 2.6 parsing (U1).
- `write-review-copy/subroutines/lanes/website.md`: the brief fields used for question 4 (U1).
- `design-create-compositions/subroutines/prep/page-planner.md` and `finalize/composition-validator.md`: wireframe resolution and `--compositions` (U2).
- `dev-build-astro/subroutines/phases/component-build.md` and `page-assembly.md`: the root id rule (U3).
- `test-audit-deliverable/libraries/rules/architecture.md`: the live wireframe contract (U3).
- `.claude/workflow/skill-dependencies.yaml`: the `wireframes_path` consumer note (U3).
- No human doc under `docs/` names the wireframe consumers. That was checked against `docs/reference-index.md`, and no human doc is affected.

## Verification

The criterion tests are committed before any product code in `798662ce51`. All commands run from the worktree root. Kept output goes through `akrogon run-check --name <label> -- <cmd>`. Red logs are under `implementation/` in this leaf folder.

### Criterion 1: prep writes briefs, ceilings, string sections, null target, H1 and lock links

- **Boundary:** `carry-wireframe-briefs.ts` run as a process on producer-layout fixtures (stage 6 replay output of Buffalo, national and ecommerce), the stage 7 meta-mapping and the page plan.
- **Before:** no script exists. Prep prose parses `## Sections` with a non-recursive glob (`wireframes_path + "/*.md"`) that misses `W/wireframes/<stem>.md`.
- **After:** every plan route's spec holds D3 and D4 values equal to `joinRoute`/`sectionBriefs` and the H1 row.
- **Catches:** briefs or ceilings missing from specs, null or wrong section lists, invented word targets, an H1 not taken from meta-mapping, lock links missing a fragment or giving a dropped lock a fragment.
- **Test:** `ia-spine.test.ts` `[wcp-c1] <case>` (3 cases) through `harness/carried-spec.ts`.
- **Command:** `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'stage 8'`
- **Size:** seconds.
- **Rerun on** an edit to the script, the shared reader, meta-mapping.js, stage 6 or 7 recordings, or the case page plans.
- **Red** (`check-c1-c2-c7-stage8-red-1794938227012-2736126.log`):
  ```
  error: Module not found ".../.claude/skills/write-content/scripts/carry-wireframe-briefs.ts"
  (fail) stage 8: write-content prep > [wcp-c1] buffalo prep carries each page's wireframe briefs, ...
  (fail) ... [wcp-c1] national ...   (fail) ... [wcp-c1] ecommerce ...
  ```

Checked conditions for D2-D4. Each case was shown red by a temporary edit of a scratch prototype of the script, discarded before the test commit; the prototype passed every case unedited.

| Condition | Decision | Case | Violation shown red | Log |
|---|---|---|---|---|
| Stale values from an earlier run are replaced | D3 | `[wcp-c1]` home spec seeded with `h1: stale h1`, `sections: null`, `target_word_count: 900`, stale brief | keep existing `inputs.seo.h1` | `check-cond-stale-h1-red-1794938135566-2693419.log`: `(fail) [wcp-c1] buffalo`, `(fail) [wcp-c1] national` |
| 2.6c framing keys stay beside `brief` | D3 | `[wcp-c1]` home `headline: kept framing` | write `{brief}` only | `check-cond-drop-framing-red-1794938136617-2694802.log`: buffalo, national fail |
| A dropped lock links the parent with no fragment | D4 | `[wcp-c1] buffalo` dropped child `href: /locations/buffalo-ny` | fragment `#<key>` for dropped | `check-cond-dropped-fragment-red-1794938137639-2695873.log`: buffalo fails |
| One link per parent route | D4 | `[wcp-c1]` child seeded with a plain parent link | append without replacing | `check-cond-duplicate-link-red-1794938138694-2696400.log`: buffalo fails |
| A refusal writes no spec | D2 | `[wcp-c2]` snapshots before and after each refusal | write each spec as computed | `check-cond-partial-write-red-1794938139655-2697048.log`: `[wcp-c2]` fails |
| Rewrite re-specs only named units | D2 | `[wcp-c2]` one unit id changes one file | ignore unit ids | `check-cond-ignore-units-red-1794938140975-2697685.log`: `[wcp-c2]` fails |
| A missing H1 row is refused naming the route | D2 | `[wcp-c2]` meta-mapping copy without the kept child's row | skip the spec | `check-cond-h1-not-refused-red-1794938142120-2698665.log` |
| An unknown lock key is refused | D2, D4 | `[wcp-c2]` plan with `lock: No such lock` | skip the spec | `check-cond-lock-not-refused-red-1794938143164-2699261.log` |
| A route with no stem is refused | D2 | `[wcp-c2]` spec `/no-such-page` | skip stemless routes | `check-cond-stem-missing-skipped-red-1794938144250-2699938.log` |

### Criterion 2: homepage from the `home` stem, no `sections: null` path

- **Boundary:** the stage 8 script on Buffalo and national `/` (ecommerce's plan has no `/` route), plus `checkWritingPages` on the lbw fixture.
- **Before:** core-homepage specs get `sections: null`, and check-writing-pages accepts null for core-homepage and custom-page.
- **After:** the `/` spec lists the `home` stem sections, and null throws `MISSING_INPUT` for every unit type.
- **Catches:** a homepage written from a fixed outline, and a checker that skips section coverage.
- **Tests:**
  - `[wcp-c1]` home block (`joinRoute(W,'/').stem === 'home'`, sections equal)
  - `check-writing-pages.test.ts` `inputs.sections: null on a <service-page|custom-page|core-homepage> unit throws MISSING_INPUT`. This replaces the old custom-page passes-null case, with a `Test-Change` trailer.
- **Commands:** `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'stage 8'`, `bun test ./.claude/hooks/tests/check-writing-pages.test.ts`
- **Size:** seconds.
- **Rerun on** an edit to check-writing-pages.ts, the carry script or the home stem fixtures.
- **Red** (`check-c2-null-sections-red-1794937999718-2596496.log`):
  ```
  (pass) ... inputs.sections: null on a service-page unit throws MISSING_INPUT
  (fail) ... inputs.sections: null on a custom-page unit throws MISSING_INPUT
  (fail) ... inputs.sections: null on a core-homepage unit throws MISSING_INPUT
  ```
- **Condition (D6):** the null path is gone for every type. The cases above are the violation itself, red today.

### Criterion 3: check-candidate-bindings lock fragments and id collisions

- **Boundary:** `check-candidate-bindings.js` CLI on tmp writer pages and compositions (`/parent/` hosts `services-grid`, and `/parent/child/` links `/parent/#services-grid`).
- **Before:** fragments resolve only against writer heading slugs and mockup or library ids, there is no `--compositions` flag, and there is no collision rule.
- **After:**
  - A single-source host resolves.
  - A sliced, multi-source or renamed host fails `unresolved-ref`.
  - An inner mockup id equal to a section id fails `id-collision`, and the `data-section` root id does not.
- **Catches:** lock links the dev build cannot target, and duplicate DOM ids.
- **Test:** `wireframe-readers-move.test.ts` `[c3-accept]`, `[c3-refuse-sliced|multi|renamed]`, `[c3-collision]`.
- **Command:** `bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 3'`
- **Size:** seconds.
- **Rerun on** an edit to check-candidate-bindings.js, `lib/candidate-binding.js` or content-authority.js.
- **Red** (`check-c3-c4-c5-red-1794938308155-2774959.log`): all five fail. Today `--compositions` halts `INVALID_INPUT unknown flag`. Without the flag, `[c3-accept]` fails on `parent/child hero unresolved-ref link=/parent/#services-grid` and `[c3-collision]` on `Expected: 1 Received: 0`, both for the missing behavior.
- **Condition (D9):** anchors are rendered consumer ids, not writer section ids. The cases are `[c3-refuse-*]`. A temporary edit added each section's `content_source` ids as anchors, and the log `check-c3-refusal-condition-red-1794937990194-2582775.log` shows `(pass) [c3-accept]`, `(fail) [c3-refuse-sliced]`, `(fail) [c3-refuse-multi]`, `(fail) [c3-refuse-renamed]`.
- **Condition (D10):** a template member collision. Traced reason: D10 reads one per-route bound-id list, which the existing mockup and component-library producers fill (`check-candidate-bindings.js:340-360, 488-556`). `[c3-collision]` runs that one check. A violation confined to the template producer is not covered (L4).

### Criterion 4: dev build renders single-source section roots with `id = sectionId`

- **Boundary:** a real `astro build` (repo `node_modules/astro`) of a tmp project. Its page renders `kit/pattern-section-container.astro` once per single-source consumer id of `fixtures/composition-spine/finalize-inputs/custom/home.json` (hero, services, cta). The second boundary is `verify-mockup-fidelity.js` on a tmp project.
- **Before:** no pattern renders a root id, and fidelity fails `id mismatch` for `id={sectionId}`.
- **After:** each built `<section>` carries `id="<consumer id>"` and `data-section`. Fidelity accepts `id={sectionId}` and still fails a literal different id.
- **Catches:** lock fragments with no target in built HTML, and a fidelity gate that blocks the root id rule.
- **Tests:** `[c4-build]`, `[c4-fidelity]`.
- **Command:** `bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 4'`
- **Size:** seconds (one Astro build, about 0.4 s).
- **Rerun on** an edit to the kit pattern, verify-mockup-fidelity.js, `comp-section-scan.js` or the astro version.
- **Red** (`check-c3-c4-c5-red-1794938308155-2774959.log`): `[c4-build]` gives `ENOENT ... kit/pattern-section-container.astro`. `[c4-fidelity]` gives `id mismatch for "hero": mockup id="hero" vs component id=""`.
- **Condition:** the root id equals the sectionId. A temporary pattern rendering `id={`section-${sectionId}`}` gives `Expected to contain: "id=\"hero\"" Received: "<section data-section=\"container\" id=\"section-hero\">"` (`check-cond-c4-root-id-red-1794938243210-2743296.log`). A correct scratch pattern passed. Both were discarded.
- **Condition:** a literal mismatch still fails. A temporary edit skipping the id comparison gives `[c4-fidelity] Expected: 1 Received: 0` (`check-cond-c4-fidelity-mismatch-red-1794938303260-2773849.log`).
- **Model-choice reading:** component-build is model-written. Whether a live model run copies the root rule is not tested. No dev recording is re-recorded in this leaf (L2).

### Criterion 5: `## Sections` parsed only in the shared reader and the hook

- **Boundary:** `git grep` over the worktree.
- **Before:** `extract-unit-specs.md:225-227` globs and calls `parse_sections_list()`.
- **After:** the code hits are the three files in D12, and the prose has no hits.
- **Catches:** a second wireframe parser drifting from the reader.
- **Test:** `[c5-search]`.
- **Command:** `bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 5'`
- **Size:** seconds.
- **Rerun on** any edit touching wireframe reading.
- **Red:**
  ```
  + ".claude/skills/write-content/subroutines/prep/extract-unit-specs.md:225:for wireframe_file in glob(wireframes_path + "/*.md"):
  + .claude/skills/write-content/subroutines/prep/extract-unit-specs.md:227:    sections = wireframe_file.parse_sections_list()
  ```

### Criterion 5a: composition-spine re-recorded and replaying

- **Model stages:** write-content prep (which now runs the carry script), write-batch, page-planner and design-compose-batch, on `claude-sonnet-5-5` per the recorder.
- **Model-facing inputs:** the `composition-spine/live` pack with the D14 wireframes, page plan and meta-mapping, plus the prep, planner and composer skill files.
- **Recording:** `fixtures/composition-spine/recordings/{write-content,page-planner,design-compose-batch}`.
- **Replay consumers:** `family-membership-spine.test.ts` and `receiving-contract-draft.test.ts`.
- **Record check (function only):** `family-membership-spine.test.ts` "wireframe briefs: recorded prep specs carry the live briefs and H1, and planner wireframe paths name each route stem". Every recorded spec matches `harness/carried-spec.ts` against `live/wireframes`, and every non-null planner `wireframe_path` ends `/wireframes/<stem>.md` for its routes.
- **Commands:**
  - record: `akrogon run-check --name rec-composition-spine -- bun .claude/workflow/scripts/record-composition-spine.ts`
  - replay: `bun test --isolate ./.claude/hooks/tests/family-membership-spine.test.ts` and `bun test ./.claude/hooks/tests/receiving-contract-draft.test.ts`
- **Size:** about an hour for the record. Replay takes seconds.
- **Rerun trigger:** an edit to the live inputs, extract-unit-specs.md, the carry script, the unit subroutines, page-planner.md, design-compose-batch, or the model pin.
- **Red** (`check-c5a-composition-record-red-1794938225499-2735593.log`): `ENOENT: no such file or directory, scandir '.../composition-spine/live/wireframes/wireframes'`. The live pack is in the old flat layout.
- **Restart boundary:** the recorder writes one stage directory per skill. A failed stage reruns the whole case, which counts one more case.

### Criterion 6: client-voice-spine website case re-recorded

- **Model stages:**
  - `capture-website.ts --case happy`: write-content prep and write-batch.
  - `capture-review.ts --case record --lanes website`: write-review-copy.
  - `capture-verify.ts --case record`: test-verify.
  - `capture-website.ts --case refine` and `--case repair`.

  The (e) freshness test at `client-voice-spine.test.ts:2040` forces this order.
- **Model-facing inputs:** `website/inputs` with the D14 wireframes, page plan and H1 meta-mapping, plus the edited write-content and write-review-copy files.
- **Recordings:** `website/{happy,refine,repair}`, `review/website`, `verify/website`.
- **Replay consumers:** `client-voice-spine.test.ts`, `website-writer-voice.test.ts` and `website-rewrite.test.ts`.
- **Record check (function only):** `client-voice-spine.test.ts` "website wireframe briefs > website/happy prep specs carry the input briefs, section lists and meta-mapping H1".
- **Model-choice reading:** whether the writer covered each `required_topics` entry and whether the reviewer judged coverage is model choice. No case holds expected text. The reviewing seat reads:
  - `website/happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/*.md` against `.../context/writing/hollow-brook/unit-specs/*.yaml`
  - the `review/website` edit log

  What stays unproven is coverage quality on other businesses.
- **Commands:** each recorder through `akrogon run-check --name rec-cv-<case> -- <recorder>`. Replay: `bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/website-writer-voice.test.ts ./.claude/hooks/tests/website-rewrite.test.ts`.
- **Size:** minutes per case and about 30-60 minutes for the cascade. The last happy record cost $2.04.
- **Rerun trigger:** an edit to website inputs, write-content prep or units, the carry script, write-review-copy website lane, or the model pins.
- **Red** (`check-c6-website-record-red-1794938226192-2735775.log`): `ENOENT ... client-voice-spine/website/inputs/wireframes/wireframes`.
- **Restart boundaries:** happy, then review, then verify, then refine, then repair. A failure reruns from the failed case onward, plus any case whose input changed.

### Criterion 7: IA spine write-content prep stage on Buffalo and both synthetic fixtures

- **Tests:** `[wcp-c1]` x3, `[wcp-c2]`, `[wcp-c7]` (stage table row).
- **Command:** `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'stage 8'`
- **Size:** seconds.
- **Red:** `(fail) stage 8: write-content prep > [wcp-c7] stages.json lists write-content prep as stage 8`, plus the criterion 1 lines.

### Whole-leaf check

- `bun run hooks:typecheck` and the `checks.cheap` command `bun run framework:verify:cheap` (`contracts:verify` covers skill-dependencies).

## Grant and count lines

- **Grant:** readiness.yaml `grants[0]`, "recorded capture case". The bound is at most 12 cases (6 approved in N11 `yes 27`, doubled by `limits-x2.md`), with at most 40 skill invocations per case, on the named fixtures only. No earlier artifact of this leaf holds a count line, so prior use is 0.
- **Planned use:** 6 cases.
  - 1: composition spine
  - 5: happy, review/website, verify/website, refine, repair

  That leaves 6 for reruns.
- Implement writes one count line per launch in `implementation/report.md` before each launch, in the form `grants[0] recorded capture case, bound 12, used <n> before this launch, unit case`. It completes the line after the launch.
- Planning made no paid launch.

## Limitations

- **L1:** the local (`capture-local.ts`), ecommerce and website `rewrite` client-voice recordings keep their old wireframe inputs. Their replays still run, but they do not exercise the carry step.
- **L2:** no dev-build-astro recording is re-recorded. A model following the root id rule in a live build is claimed by serp-wireframe-e2e.
- **L3:** the EmDash path (`kit/emdash/adapters.ts:232`, `pattern-emdash-sections.astro`) drops section ids and stays out of scope.
- **L4:** no fixture has template members that split across stems (D8) or a template member id collision (D10). Downstream correctness is claimed by serp-wireframe-e2e.
- **L5:** the composition build subroutines (`build/page-composition.md`, `build/template-composition.md`) still read the stem list at `wireframe_path` in model hands. D8 makes that path come from the shared reader, and they are not counted as parsers for criterion 5.

## Notes for review

- The brief and the design do not conflict.
- `custom-page.md` is edited outside the design's owned list because D3 removes `sections: null` for every unit (D5).

## Implementation notes (2026-11-17, implement)

- **Refresh:** the leaf was rebased from base e93f59dded (head 798662ce51) onto origin/main 93c15086d7 (head d73929a835). The new main commits touch no leaf path.
- **Input wiring (refines D2, D8):** handoff inputs resolve by key from `.claude/workflow/skill-dependencies.yaml` producer patterns (`page_plan_path`, `wireframes_path` already exist there).
  - write-content gains `page_plan_path` as a required input in `SKILL.md` and `prep/extract-unit-specs.md` frontmatter (U1).
  - design-create-compositions gains `wireframes_path` in `SKILL.md` and the page-planner inputs (U2).
  - No blueprint edit is needed.
- **Generated file (refines the U3 ownership and D15):** `.claude/workflow/skill-dependencies.yaml` is regenerated from SKILL.md inputs by `generate-skill-deps.ts`, so U1 and U2 both change it. A owns it after the wave 1 picks: regenerate it, edit the `wireframes_path` note and keep `contracts:verify` green. U3 no longer owns it.
- **Model-choice reading:**
  - Criterion 6 is read this way: writer coverage of `required_topics` and the reviewer's coverage judgment are model choices. They have no test, and the record checks are function only (plan criterion 6).
  - Criterion 4 is read the same way for the live component-build model copying the root rule. The kit pattern build is the mechanical proof.
