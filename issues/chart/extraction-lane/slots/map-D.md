# Map D: extraction-lane

Slot D, 2026-11-20. Framework main at ba779b2228. Consumer evidence: Buffalo Exterminators working tree (read only). Korvat: seed text only (N8 pending).

Evidence tiers used below:
- **BTT** (better-than-training): I read the code on main or ran it today.
- **PRAC** (practitioner): Buffalo run evidence or its applied diff.
- **MK** (model-knowledge): reasoning with no file behind it. Marked where used.

Paths are relative to `.claude/` unless they start with `issues/`. "Main" means framework main.

## System view

| File | Producer | Checker | Who the checker blames today |
|---|---|---|---|
| `kit/contracts.md` in worker context | `dev-build-astro/SKILL.md` frontmatter `kit:` via `context-build.ts` | none | nobody. Workers are told to follow a file they never receive |
| page data files | dev-extract-batch workers | `check-extracted-entries.js` (finalize `coverage.md`), then `verify-composition-coverage.js` at page-assembly finalize | always `dev-extract-batch` (`const PRODUCER`, line 83) |
| bindings (`shown`, refs) | design-create-compositions | Gate 12 `check-candidate-bindings.js` at composition time, then both data checkers | at extraction time: `dev-extract-batch` |
| component Props | dev-build-astro component-build (runs parallel with extraction) | `component-loader` inside both checkers | at extraction time: `dev-extract-batch` |
| extraction manifest | `prep/compute-content-batch-assignments.md` Step 4.5 | `batch-lane.ts`, `advance-phase.ts` `checkManifestRule`, finalize `manifest_path` | n/a |
| assembly manifest | `prep/compute-batch-assignments.md` Step 4.5 | same | n/a. Same path as the extraction manifest |
| page imports | dev-assemble-batch workers | check 16 `checkCompositionParity`, overflow check | page assembly, also for a layout shape the checker cannot read |

Three system defects sit behind the five seeds:

- **S1. One rule, several implementations.** "Required means shown" is stated in four prose files and implemented in three code sites. Each fix so far patched one copy.
- **S2. One producer label for three producers.** A composition or component defect found at extraction finalize is sent to the extraction worker, who cannot fix it. The repair loop cannot close.
- **S3. Two lanes, one file name.** Both manifests are written by prose to `<output_path>/manifest.yaml`. The second write hides the first.

## F1. #746 kit.contracts (brief item 1)

**State.** Still missing on main. `skills/dev-build-astro/SKILL.md` `kit:` holds only `quickref: kit/quickref.md`. Buffalo added `contracts: kit/contracts.md`.

**Mechanism.** `skills/_shared/scripts/context-build.ts` loads the parent frontmatter for batch children (`emitDir`, `emitFm`) and renders `if (emitFm.kit?.contracts) section('Contracts', ...)`. The section is unconditional per skill. One frontmatter line delivers contracts to all 13 direct routes and both batch children. Only dev-extract-batch and dev-assemble-batch have `batch.parent: dev-build-astro`.

**Need.** `phases/content-extraction.md` Step 3c and `phases/page-assembly.md` (two places) cite `kit/contracts.md`. Both worker types need it.

**Budget (BTT, measured on main today with synthetic handoffs).** `kit/contracts.md` is 19,354 bytes. Budget is 10 pages x 27,871 = about 278.7 KB.

| Render | Today | With contracts |
|---|---|---|
| default route (largest) | 209.2 KB | 228.5 KB |
| page-assembly-prep | 178.3 KB | 197.7 KB |
| dev-assemble-batch repair `site_annotations` (largest batch base) | 140.3 KB | 159.7 KB |
| dev-assemble-batch create | 132.2 KB | 151.6 KB |
| dev-extract-batch create | 74.9 KB | 94.3 KB |

All fit. PRAC: Buffalo extract batches went 82 KB to 101.5 KB and `batch-lane.ts fit` passed 17 batches.

**Pins.** No test or hash pins the rendered Contracts section for dev-build-astro. `hooks/tests/context-paging-walk.test.ts` checks that a declared kit file exists, that no line exceeds 27,871 chars and that every route and batch render fits 10 pages. Those are the guards and they already exist. Recorded transcripts (internal-gate-function and context-delivery) embed the old context without `## Contracts`. Nothing compares them, but the delivered prompt of both internal-gate-function stages changes (see F6).

**Options.**
- **O1 (pick).** Add the one frontmatter line. Cost: 19.4 KB on every dev-build-astro render. It matches seven other parents that already declare `kit.contracts`, and `skills/dev-extract-batch/SKILL.md` already promises "quickref, contracts, libraries".
- O2 rejected. Map contracts as a route-scoped library on the two worker subroutines. Saves bytes on 11 routes, but invents a second delivery path for a kit file.
- O3 rejected. Remove the references from the two subroutines. The contract content is needed.

**Pitfalls.**
- R1. The default route has about 50 KB headroom after the change, minus the real handoff. Growth of `contracts.md` or of any library eats it silently until a render fails. Removed by: the existing paging-walk test fails first. No new check needed.
- R2. `SKILL.md` is 460 lines. Open leaf `forms-declared-by-script` also adds rows. If a line-count scanner limit of 500 exists, the two leaves share that budget. Removed by: the leaf checks the scanner at plan time. File overlap only, no blocked-by.
- R3. After this change workers read section G "Required Section Fields" of `kit/contracts.md`. That text must state the F2.1 rule or workers get the strict rule from the kit and the relaxed rule from the checker.

## F2. #749 items 1 to 8 (brief item 2)

None of the eight is on main. Buffalo applied all eight.

BTT proof of "fails on old code": I ran both checkers on Buffalo's five new fixtures. The expected-pass run of `ref-prose-member`, `media-candidates`, `image-variant` and `dots-quote-split-steps` exits 1 on main and 0 on Buffalo.

### F2.1 Items 1 and 7: list-or-prose (one rule, not two)

**State.** Buffalo implemented the rule twice with different predicates.
- Item 1: a post-filter in `skills/dev-build-astro/scripts/check-extracted-entries.js` `main()`. It drops a `blank-shown` finding when a non-heading unit of the source is covered and every H1/H2 text of the source is in the entry's own top-level string props.
- Item 7: `bodyCovered` in `skills/dev-build-astro/scripts/lib/composition/section-contract.js` `shownFieldErrors`. It passes when another prop bound to an overlapping source is non-blank and is not a heading text.

**Verified mistake in Buffalo's item 7 (BTT, ran `requiredSectionFieldErrors` from both repos today).** Section: shape `feature-blocks`, `heading`, `intro`, `items` all bound to one source, `shown: [heading, items]`.

| Case | Right answer | Main | Buffalo |
|---|---|---|---|
| prose member rendered as intro | pass | fails `items` | pass |
| heading-only | fail | fails `items` | fails `items` |
| blank heading + prose | fail `heading` | fails `heading`, `items` | **passes** |
| blank heading + list | fail `heading` | fails `heading` | **passes** |
| intro repeats heading | fail | fails `items` | fails `items` |
| all blank | fail | fails both | fails both |

Buffalo's coverage-gate copy exempts a blank shown heading whenever body from the same source exists. The seed says a blank heading must fail. Buffalo's entry-checker copy does fail it (fixture `ref-prose-member`, run `page-blank-heading.json`). The two copies disagree on the same data. Under 2a this is a dated correction.

**Sites of the rule on main.**
- Prose: `skills/design-create-compositions/kit/contracts.md` "Required means shown"; `skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3c (worker HALTs `SECTION_FIELD_EMPTY` on a blank shown prop); `skills/_shared/schemas/section-shape-contract.md`; `skills/dev-build-astro/kit/contracts.md` section G.
- Code: `shownFieldErrors` (callers: `extract-template-family.ts` twice, `verify-composition-coverage.js` twice via `validateRequiredSectionFields`, `verify-composition-rules-fixtures.js`); `checkBinding` blank-shown block in `skills/design-create-compositions/scripts/lib/candidate-binding.js`; the entry checker.

Buffalo did not edit `content-extraction.md` Step 3c. The extraction worker still reads the strict rule and would HALT on data the relaxed checker accepts.

**Options.**
- **O1 (pick).** One predicate in `skills/_shared/libraries/binding-resolution/index.js`, which both checkers already import. Rule: a shown non-heading prop bound by ref may stay blank only when another prop of the same section carries non-heading text of that source. A shown heading prop is never exempt. All three code sites call it. The prose sites state the same sentence, including Step 3c and kit section G. Cost: one function, three call sites, four prose edits, the table above as fixtures for both checkers.
- O2 rejected. Port Buffalo's two copies. Carries the hole above and keeps S1.
- O3 rejected. Drop the shown check from the coverage gate because the entry checker already approved the data. Removes the duplicate, but `extract-template-family.ts` uses the same function as its only halt, and the coverage gate is the only check after page assembly edits data.

**4a fit.** Fits. It fixes the false check. It adds no acceptance path. It narrows one.

**Proof.** The six-row table, run through both `check-extracted-entries.js` (fixture dir) and `requiredSectionFieldErrors` (`hooks/tests/heading-only-extraction.test.ts`). Each row has one right answer. `heading-only-instructions.test.ts` pins `@heading` examples in the compositions contracts file and must stay green.

**Pitfalls.**
- R4. The exemption turns into "any text anywhere passes". Removed by: the predicate requires non-heading text from the same source, and the "intro repeats heading" row stays failing.
- R5. A later edit patches one site again. Removed by: one exported function, no local copies. A test that greps for a second implementation is not needed. The shared fixture table catches drift.
- R6. PRAC: 90 `SECTION_FIELD_EMPTY` findings on Buffalo came from the coverage gate re-judging approved data with a second implementation. After O1 the two gates cannot disagree on this rule.

### F2.2 Item 2: media by value shape

Not on main. Buffalo adds `MEDIA_VALUE` (root-relative path with a media extension) and returns role `asset` from `leafRoleOf`. 4a fit: fixes a false `unresolved-ref`. BTT: fixture `media-candidates` run `page.json` fails on main with `unresolved-ref image.candidates[0].url=/media/heater-640w.webp` and passes on Buffalo. `page-missing.json` (file absent) fails on both. That pair is the proof: an existing file passes, a missing file fails.

R7. A root-relative internal link that ends in a media extension is classed as an asset and skips the link check. Removed by: the asset check requires the file to exist under `--asset-root`, so a wrong classification still fails loud.

### F2.3 Item 3: component loader

Not on main. BTT, ran `loadComponentProps` from both repos today:

| Props declaration | Main | Buffalo |
|---|---|---|
| `interface Props {...}` | read | read |
| `type Props = {...}` | `{}` | read |
| `type Props = A & {...}` | `{}` | `{}` |
| `interface Props extends Base {...}` | own members only | own members only |
| `import type { Props }` | `{}` | `{}` |

Buffalo also returns `shape: null` for an unresolved named type instead of guessing `object`.

4a fit: fits. It fixes the reader.

- R8. `{}` is a silent pass. `checkBinding` guards membership with `if (knownProps.length > 0)`. A component whose Props cannot be read is never checked, and no finding says so. Six Buffalo components use `A & B` (seed). Removed by: the loader returns a distinct "unreadable" result for intersection and imported Props, and the checker emits the existing `props-unavailable` for it. That is a new finding on an existing kind. It is allowed under 4a because nothing else catches a binding to a prop the component lacks.
- R9. `interface Props extends Base` reads own members only. A binding to an inherited prop gets a false `props-misfit`. Removed by: the same "unreadable" result when a heritage clause is present.
- Q1. Should the leaf carry R8 and R9 as done-criteria, or should component-build forbid those Props forms? Pick: done-criteria in the loader leaf. A prose ban moves the defect to a place no script checks.

### F2.4 Item 4: variant lookup

Not on main. Both checkers use `components[section.component]`. Buffalo uses `sectionComponent(section.component, section, components)` from `composition-page-map-resolver.js`, which follows `variant: "image"` to `imageVariant`. BTT: fixture `image-variant` fails on main with false `props-misfit cta` and `props-misfit image`, passes on Buffalo. `page-no-image.json` still fails `blank-shown image`. 4a fit: fits. It reuses the function page assembly already uses, so checker and renderer resolve the same component.

### F2.5 Item 5: path-like values

Not on main. Buffalo adds `/^(\/|\.\.?\/|#)/` to `looksLikeRef` in `candidate-binding.js` and the same test in `checkLeafTargets`. 4a fit: fits.

R10. Buffalo's diff of `candidate-binding.js` mixes three seeds: this item, #748 (`isForm` sweep) and #742 (phone list). Porting the file whole lands composition-contracts work in this chart. Removed by: port the `looksLikeRef` hunk only.

### F2.6 Item 6: steps

Not on main. Buffalo adds `ordered-step` to `JOINABLE`, joins only inside one array item (`arrayItemOf`) and orders matched units by claiming value index.

BTT, run today on Buffalo's checker with the `dots-quote-split-steps` fixture:
- correct title/body steps: pass.
- steps array reversed: fails with two `broken-relation`.
- bodies swapped across two steps: fails with one `broken-relation`.

4a fit: fits. Proof: those three runs plus the existing `hooks/tests/joint-step-order.test.ts`, which is identical on both repos and must stay green. The reversed and swapped runs are not in Buffalo's fixture. Add them.

### F2.7 Item 8: check 16 wrapper and variant

Not on main. `skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` `checkCompositionParity` uses `Object.entries(components).find(...)`, which takes the first map entry for an import's file. Buffalo adds wrapper-as-used (`components['comp-' + section.wrapper]`) and `hits.filter` so any map entry for the file counts as used. Buffalo's seed says "no new fixture yet".

4a fit: fits. Proof home: `skills/dev-build-astro/test/composition-page-map.test.ts`. The existing case "extra section component imported in a page is a named finding" must stay failing.

R11. "Any map entry for the file counts as used" can hide a real extra import when two component ids share one file and only one is in the composition. That is correct for the import (one file, one import). The render-count branch still counts renders. Keep the render-count assertion in the fixture.

**Item 8 versus #758.** Two outcomes. Item 8 changes which imports count as used. #758 changes which file the imports and render order are read from. Neither consumes the other's output. They overlap only as text in one function. No blocked-by edge. See F5.

## F3. #750 items 1 to 4 (brief item 3)

### F3.1 Item 1: producer per finding

**State.** Main stamps `producer: PRODUCER` (`'dev-extract-batch'`) on every finding at three places in `check-extracted-entries.js`. Buffalo maps `binding-missing`, `binding-invalid`, `n1-unresolved` to design-create-compositions, `props-misfit` and `props-unavailable` to dev-build-astro, the rest to dev-extract-batch, and a `props-misfit` on a shown prop absent from Props to design-create-compositions.

`skills/_shared/scripts/gate-repairs.ts` `REPAIR_OWNERS` on main has `missing_fields`, `component`, `design`. Buffalo adds `composition: { skill: 'design-create-compositions', route: 'apply-change' }`. BTT: that route exists in `skills/design-create-compositions/SKILL.md` `routes:`.

**Pick.** Keep the lead agent's pick. The label is the false statement. Fixing it is the 4a fix for S2.

**Pitfalls and questions.**
- R12. `props-misfit` has two possible producers and Buffalo decides by one heuristic. A shown prop absent from Props is blamed on the composition. `phases/component-build.md` Step 2 derives Props from the component library, not from bindings, so that direction is defensible. But the same finding under F3.4's Buffalo text is blamed on the component. Removed by: one statement of the rule in the checker, and the fixture `producer-routing` asserting one case per kind with one right producer.
- Q2. Who emits repair kind `composition`? `ROUTE_KINDS` in `gate-repairs.ts` lists no gate route with that kind, and `test-verify/subroutines/verify/content-extraction-coverage.md` does not run `check-extracted-entries.js` (BTT, grep today). The only consumers of `REPAIR_OWNERS` are two lookups in `context-build.ts` that refuse a direct handoff whose `inputs.repair.kind` has no registered owner. `workflow/orchestrator/halt.md` does not mention `inputs.repair` (BTT, grep today). So the row is used only if the HALT redispatch builds a repair handoff. Medium confidence. The leaf must show one dispatch that needs the row, or drop the row.
- R13. Open repair-loop-closure leaves treat `gate-repairs.ts` as read-only context. A new row is file overlap, not consumed output. No blocked-by.

### F3.2 Item 2: finalize HALT route

**State.** Buffalo's `coverage.md` sentence introduces `HALT: PRODUCER_DEFECT`. BTT: that code exists nowhere under `.claude` on main.

**What already catches it.** `workflow/orchestrator/halt.md` "Producer-Defect HALT" applies "to every HALT and every failed in-phase step" and re-dispatches the producer with the finding. `skills/_shared/common-boilerplate.md` HALT Protocol already says to "HALT naming the producer when the repair would void an accepted, closed phase", with a two-round bound and `HALT: INCOMPLETE` on exhaustion. Once F3.1 makes the finding line name the true producer, the existing protocol routes it.

**Pick.** Drop the new code. In `coverage.md`, say what main's file omits: on findings whose producer is not this skill, stop under the existing HALT protocol and copy the finding lines. Rejected: registering `HALT: PRODUCER_DEFECT` (a new stop for a failure the generic protocol covers, against 3a and 4a). Cost: two sentences.

- R14. `hooks/tests/repair-rule-text.test.ts` pins `halt.md` structure. The pick does not edit `halt.md`, so nothing breaks.
- R15. `coverage.md` says "For each `pages[]` entry in the manifest" while manifests carry `units[]`. Small producer-prose defect in the same file. Fix it in the F3.3 leaf only if A wants it in scope. I flag it and do not widen.

### F3.3 Item 3: exact checker command

**State.** Confirmed. Main's `finalize/coverage.md` names the script and gives no command line. The script needs eight required flags. Buffalo adds the full command.

**Pick.** Keep. This is the producer fix for a worker that guessed flags. Every flag value must come from a declared input of the subroutine. `coverage.md` inputs today are `manifest_path`, `output_path`, `offer_slug`, `team_data_path`, `log_path`. The command also needs the writer dir, writer manifest, composition path, component map and IA path. The leaf must declare each missing one as an input or name the handoff field it comes from.

- R16. Prose command drifts from the script's flags. Removed by: one test that parses the command line out of `coverage.md` and runs the script's own argument parser on it, in the style of the existing text-pin tests. This is a function check on text that runs literally as written.
- R17. `test/offer-scoping/run-fixtures.ts` pins literals in `coverage.md`. The edit must keep them.

### F3.4 Item 4: Gate 12 rerun in fidelity-gate.md

**State.** Not on main. Buffalo adds one line telling the fidelity-gate worker to rerun Gate 12 and pointing at another skill's file for the command.

**Why it does not do what the seed wants (BTT).**
- `workspaces/website/blueprints/local-business-website.md`: `development-component-build` runs `parallel-with: development-data-extraction`. The rerun cannot stop extraction from starting.
- The next phase, `development-data-extraction-finalize`, already runs `check-extracted-entries.js` with `--component-root` and catches the same Props-versus-binding defects. `development-foundation-component-verify` follows.
- Gate 12 positionals need `content_path`, `component_map`, `asset_root`, `ia_path`. `fidelity-gate.md` declares `mockup_path`, `chosen_variant_path`, `component_library_path`, `composition_maps_path`, `site_media_map_path`. The worker would guess paths, which is the item 3 defect again.
- It is a model-facing edit to a recorded gate file (F6).

**Pick.** Drop item 4. Signposts 3a: a pick that adds a check is kept only when nothing else catches the failure. Finalize catches it one phase later, and F3.1 routes it to the right producer. Cost of dropping: the defect is found after extraction workers ran, not before. Since the phases are parallel, the rerun would not have saved that cost either.

Rejected: keep with an exact command and declared inputs. It costs four new inputs, a cross-skill command and a paid re-record, for no earlier catch.

- Q3. If A keeps item 4, the leaf must declare the four inputs and state the command inline, and F6's re-record gains the fidelity gate text as a changed input.

## F4. #753 extraction manifest path (brief item 4)

**State on main.** Both prep subroutines write `manifest.yaml` to `output_path` (`compute-content-batch-assignments.md` Step 4.5, `compute-batch-assignments.md` Step 4.5). Neither declares the path in outputs frontmatter. `workflow/guides/skill-partitioning-migration.md` states "Always `[output_path]/manifest.yaml`". Both lanes use page slugs as `unit_id`. The offer branch already writes the extraction manifest to the `.spec` context dir, and the main checklist line already says "beside the assignments file under `.spec`, not at `output_path`".

Buffalo edited three lines of `compute-content-batch-assignments.md` and the fallback in `content-extraction-coverage.md`. It did not edit `compute-batch-assignments.md`.

**Readers.**
- Extraction: `finalize/completion-check.md` and `finalize/coverage.md` (handoff `manifest_path`); `test-verify/.../content-extraction-coverage.md` (fallback `<output_path>/manifest.yaml`); `workflow/orchestrator/parallel.md` ("`batch-lane.ts rewrite` on the extraction manifest", no path); `workflow/scripts/run-extract-worker-reads-proof.ts` (hardcoded `<site>/manifest.yaml`).
- Assembly: `finalize/page-assembly-finalize.md`; `verify/render-coverage.md` (same fallback string); `batch-lane.ts` `repair` (`manifestAbs = outdirAbs + '/manifest.yaml'`, the only code that computes the path); `run-formspark-build-wiring-proof.ts`.
- Both: `advance-phase.ts` `checkManifestRule` requires `--manifest` to equal the admitted `inputs.manifest_path`.
- Render-verify does not route data findings to dev-extract-batch (`ROUTE_KINDS['development-render-verify']` is `failing_checks`, `rendered_review`).

Two fallbacks derive one string for two different manifests. After page assembly, the data-coverage fallback reads the assembly manifest.

**Verified risk in Buffalo's fix (BTT).** `batch-lane.ts` computes the worker output directory from the manifest's location: `resolveOutdir(manifest, dirname(mAbs))`, and `resolveOutputDir` in `unit-outcomes.ts` returns the manifest's own dir when `output_dir` is empty. A manifest under `.spec/.../context/development/<project>/` with no top-level `output_dir` gives workers `inputs.output_path` inside `.spec`. Buffalo's moved manifest has 131 units and no `output_dir`. It was moved after the batches ran and was never passed through `batch-lane.ts create` at the new path. The offer branch on main has the same shape: its `output_dir` is a per-batch key in the assignments file, which `batch-lane.ts` does not read.

Second effect: `unit-outcomes.json` lives beside the manifest. Buffalo's store is still under `website/` and there is none beside the moved manifest. The extraction request's records are orphaned.

**Options.**
- **O1 (pick, lead agent's pick with one correction).** Extraction manifest at `.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml`, and the manifest carries top-level `output_dir: /<output_path>`. `resolveOutputDir` treats a leading `/` as repo-absolute. Precedent for a top-level `output_dir`: `skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md`. `hooks/pretool/validate-spec-path.ts` already allows this manifest path. Each lane gets its own outcomes store, so no cross-lane status bleed is possible. Cost: three prose lines, the `output_dir` line, both fallbacks, `parallel.md` naming the path, the guide's "Always" rule, one proof script path, and `test/offer-scoping/run-fixtures.ts` (it asserts the manifest exists at the project root for unbound runs).
- O2 rejected. Move the assembly manifest. Breaks the `batch-lane.ts repair` join, two proof scripts and the render-coverage fallback. More consumers.
- O3 rejected. A second file name in `output_path`. Output dir stays right, but both manifests then share one outcomes store. `unitStatus` in `unit-outcomes.ts` returns `complete` when any request in the store has a complete and current record for that `unit_id`. With both manifests live, a finished extraction unit `home` would mark assembly unit `home` complete in `advance-phase.ts` and `batch-lane.ts sync`. Read from code, not executed. It would need a fix to `unitStatus` in shared code used by every lane.

**Who owns the path.** No blueprint, resolver or frontmatter binds `manifest_path` for dev-build-astro. `schemas/skill.schema.yaml` has `manifest_path_pattern` and no code reads it. Today the path is orchestrator-drafted from prose in two prep files, one guide and two fallbacks.
- Pick for this chart: prose states the path once per lane in the prep subroutine, the fallbacks are removed in favor of a required `manifest_path` input, and a `batch-lane.ts create` fixture proves the rendered batch handoff's `inputs.output_path` is the project dir.
- Q4. Can `content-extraction-coverage.md` and `render-coverage.md` require `manifest_path` from the handoff? If the test-verify gate handoff cannot carry it, the fallback stays and must name the lane's own path. Under 6a a missing path should fail loud, not fall back.
- Q5. Should a script own the path later (prep calls one helper, or `manifest_path_pattern` becomes real)? Not this chart. It is a new mechanism for one path. Flag only.

**Recording question.** `compute-batch-assignments.md` is embedded in the pre-page recording transcript. #753 as picked does not edit it. Signposts N1's correction names "#753 compute-batch-assignments.md" as a changed input. That holds only if the leaf edits that file, for example to state the assembly path explicitly. It does not need to.

**Pitfalls.**
- R18. Offer branch: same missing `output_dir`. Carry it as a done-criterion of this leaf (2a: a shape the proof did not cover). One fixture for unbound, one for offer-bound.
- R19. A consumer mid-run when the framework updates has an extraction manifest at the old path. Under 6a no migration and no old-path fallback. The finalize step fails loud on a missing `manifest_path` file. That is the intended behavior. The finding line should name the new path.
- R20. The guide's "Always `[output_path]/manifest.yaml`" contradicts the fix. Removed by: editing that one sentence in the same leaf.

## F5. #758 pageImports one level (brief item 5)

**State.** `composition-page-map-resolver.js` `pageImports(pageFileAbs)` regex-reads `.astro` imports from the page file only.

**Shared users (BTT).**
- `composition-checks.js` `checkCompositionParity` (check 16): missing import, render count and order from `extractRenderOrder(pageContent)`, extra import.
- The overflow-strategy check in the same file: reads `componentContent` from the matched import, else the page body.

A fix that follows the layout only for imports then fails "Render count mismatch", because render order is still read from the page body. Imports and render order must come from the same file.

**Shapes.**
- Local-business (PRAC, Buffalo): 18 assembly units, each family is one route file that imports its sections. Check 16 passes there with item 8.
- Ecommerce (seed text, no clone): per-member page files that import one shared layout (`ProductPage.astro`, `CategoryLayout.astro`, `CollectionLayout.astro`). 1686 false lines (150x10 + 26x6 + 6x5).
- The sanctioned shape in `phases/page-assembly.md` is one rest route file per family. Korvat's shape is the workaround for #649: `batch-lane.ts` `validatePartition` refuses units sharing a `path`, and one unit per family exceeds the page budget. #649 is charted in state-field-bugs as `family-route-unit`, parked on a late paid re-record need.

**Options.**
- **O1 (pick).** Fix the false check in the resolver. One function returns the file that holds the section imports: the page, or the single imported `.astro` file that is not a component-map entry and itself imports map components. Both check 16 branches and the overflow check read imports and render order from that file. One hop only. Cost: one resolver function, two call sites, synthetic fixtures for both shapes.
- O2 rejected. Wait for #649 to make the per-member shape unnecessary. It is parked with no date, and 1686 false lines hide real findings today.
- O3 rejected. Declare the per-member shape a violation. `validatePartition` forces it, so the producer has no legal alternative on a large family.

**4a fit.** Fits. It fixes the false check and adds none.

**Proof.** `skills/dev-build-astro/test/composition-page-map.test.ts` with synthetic projects: (a) family route importing sections, (b) per-member page importing a layout that imports sections, (c) layout missing one section fails, (d) layout with an extra section import fails, (e) page importing two non-map `.astro` files is a named finding. No Korvat file is needed for the fixture. N8 stays evidence-only.

**Pitfalls.**
- R21. Unbounded following. A site layout (`BaseLayout.astro`) imports header and footer components that are in the map. Following it would add extra-import findings on every page. Removed by: one hop, and only when the page itself imports no map section component.
- R22. The regex reads default imports only. A layout imported through a barrel or an alias stays `import-source-unresolvable`. Existing behavior, existing named finding. No change.
- R23. Open leaf `lighthouse-family-sample` (merge phase) adds an export to the same resolver file. File overlap only.
- Q6. When #649 lands and families become one unit, is the layout shape still legal? Pick: yes, the check stays shape-neutral. A checker should not encode a batching workaround.

## F6. Recording family internal-gate-function (brief item 6)

**What it captures (BTT).** `hooks/tests/fixtures/internal-gate-function/recordings/{fidelity,pre-page}/`. Each stage is one paid `claude -p` session (claude-sonnet-5-5, effort high) run by `workflow/scripts/run-internal-gate-function-proof.ts --record` on an inline-generated project. Captured 2026-10-29.
- Delivered prompt: the full dev-build-astro context for phase `development-component-build` (fidelity) and `development-page-assembly-prep` (pre-page), including kit sections and route subroutines.
- Gate text: `phases/fidelity-gate.md` and `phases/pre-page-gate.md`, each with a recorded sha256.
- Observed command result: the replay runs the live `verify-mockup-fidelity.js` (expects exit 0 and `[FINDING]`) and the live `verify-composition-coverage.js` (expects exit 0 and `missing required`).

**What the test does on main.** After closed leaf `gate-drift-recorded-pin`, `hooks/tests/internal-gate-function.test.ts` has no live hash compare. Editing a gate file breaks no test. Staleness shows only when someone plans a re-record. 21 pass today.

**Which edits in this chart change its inputs.**

| Edit | Input changed | Stage |
|---|---|---|
| F1 `kit.contracts` | delivered prompt (+19.4 KB section) | both |
| F2.1 `shownFieldErrors` | observed command result code path (pre-page replay runs the live verifier) | pre-page, deterministic, no model |
| F3.4 `fidelity-gate.md` | gate text | fidelity, only if item 4 is kept |
| F4 `compute-batch-assignments.md` | delivered prompt | pre-page, only if the leaf edits that file |
| assembly-finalize: `status-page-schema-graph`, `forms-declared-by-script`, `form-component-wiring` | delivered prompt | per N1 correction |

With my picks, F1 is the only edit from this chart that changes a model-facing input. F2.1 changes the replay path, and the leaf must show the pre-page replay still exits 0 with `missing required`.

**Grant bound.** One recorder invocation is two sessions. It deletes and rewrites both recording dirs, builds from `git archive HEAD` and refuses a dirty worktree. It sets no budget cap and a 30-minute session timeout. Suggested bound, matching the closed `apply-change-rerecord` wording: at most 2 invocations of `run-internal-gate-function-proof.ts --record` (4 `claude -p` sessions, counting every session whatever its outcome), model pin unchanged, clean worktree at a named commit, no capture outside that script, no consumer repo or outside service call.

**Pitfalls.**
- R24. A failed second stage after the recorder already deleted both dirs leaves the tree without recordings. Removed by: the leaf runs in its own worktree and commits only when both stages pass.
- R25. The re-record lands before a blocker merges and is stale on arrival. Removed by: blocked-by on every leaf in the table that is kept.
- Q7. Is a prompt change that only adds a kit section worth a paid re-record? Under 5a, yes: a leaf changes a model-facing input. The cost is one invocation shared with three assembly-finalize leaves, so the marginal cost for this chart is zero.

## F7. Split (brief item 7)

**Ownership check (BTT, `akrogon status` and `issues/open/` today).** No open leaf owns `check-extracted-entries.js`, `section-contract.js`, `component-loader`, the compositions `kit/contracts.md`, `candidate-binding.js`, `check-candidate-bindings.js`, `coverage.md`, `fidelity-gate.md`, `compute-content-batch-assignments.md`, `content-extraction-coverage.md` or the recordings. `issues/chart/composition-contracts/` does not exist yet. It will hold #742 and #748, whose hunks sit in the same two composition scripts (R10).

**Leaves.**

| Leaf | Outcome | Seeds | Blocked by (consumed output) |
|---|---|---|---|
| L1 kit-contracts | workers receive `kit/contracts.md` | #746 | none |
| L2 shown-rule-one-definition | one blank-shown predicate, heading never exempt, all prose sites aligned | #749 items 1, 7 | none |
| L3 entry-checker-truth | media, loader, variant, path-like, steps stop producing false findings | #749 items 2 to 6 | none |
| L4 finding-producer | each finding names its true producer, `coverage.md` carries the exact command and the stop rule | #750 items 1, 2, 3 | none |
| L5 extraction-manifest-path | extraction manifest has its own path and a correct output dir, fallbacks gone | #753 | none |
| L6 check16-used-imports | wrapper and variant imports count as used | #749 item 8 | none |
| L7 check16-layout-follow | imports and render order read from the file that holds them | #758 | none |
| L8 internal-gate-function-rerecord | both stages re-recorded once | N1 | L1, plus `status-page-schema-graph`, `forms-declared-by-script`, `form-component-wiring`. Paid grant |

Notes on the edges:
- L2 and L3 both edit `check-extracted-entries.js`. Different outcomes, each with its own fixtures. File overlap only.
- L3 and L4 both touch producer labels in fixture expectations. L4's fixture `producer-routing` asserts labels. L3's fixtures should assert finding kinds without the producer suffix where they can, so neither leaf consumes the other.
- L1 and L2: L2 edits `kit/contracts.md` section G text, L1 delivers the file. Neither needs the other to be checkable.
- L6 and L7: same function, no consumed output.
- L8 is not blocked by L2. The replay change is deterministic and L2 proves it itself.
- #750 item 4 gets no leaf (F3.4). If A keeps it, it joins L4 and becomes an L8 blocker.
- Seed completion: #749 closes when L2, L3 and L6 close. #750 closes with L4 and a recorded decision on item 4.

Option rejected: one leaf per seed (5b). #749 alone has three independently checkable outcomes across four files and two skills.

## F8. Proof (brief item 8)

No paid or live run is needed for L1 to L7.

| Leaf | Proof home | Distinguishing cases |
|---|---|---|
| L1 | `hooks/tests/context-paging-walk.test.ts` (existing guards), one render assertion that `## Contracts` appears for dev-extract-batch and dev-assemble-batch | section present, all renders fit 10 pages |
| L2 | `test/check-extracted-entries/ref-prose-member`, `hooks/tests/heading-only-extraction.test.ts` | the six rows in F2.1, through both checkers |
| L3 | fixtures `media-candidates`, `image-variant`, `dots-quote-split-steps` plus reversed and swapped steps, a loader unit test with the five Props forms, `joint-step-order.test.ts` | file exists versus missing, correct versus reversed, readable versus unreadable Props |
| L4 | fixture `producer-routing`, command-line parse test on `coverage.md` | one finding per kind with one right producer |
| L5 | `batch-lane.ts create` fixture (unbound and offer-bound), `test/offer-scoping/run-fixtures.ts` updated | rendered `inputs.output_path` is the project dir, extraction and assembly manifests both exist after assembly prep |
| L6, L7 | `skills/dev-build-astro/test/composition-page-map.test.ts` | F5 cases (a) to (e), existing extra-import case still fails |
| L8 | recorder run under grant, then `internal-gate-function.test.ts` | both stages pass, replay results match |

All leaves end with `bun run hooks:verify`. `test:check-extracted-entries` is in `framework:verify:rest-b` in `package.json`.

Text pins that hard-fail on careless edits: `compute-content-batch-assignments.md` and `coverage.md` offer literals (`test/offer-scoping/run-fixtures.ts`), `halt.md` structure (`repair-rule-text.test.ts`), compositions contracts `@heading` examples (`heading-only-instructions.test.ts`), `compute-batch-assignments.md` literals (`page-assembly-fidelity-carrier.test.ts`).

Caveat on my own runs: in the fixture comparison, the expected-fail runs were launched with a wrong `--component-root` by my script, so their extra `props-unavailable` lines are an artifact. The expected-pass runs and the reversed and swapped step runs used the right root.

## Questions the brief's list misses

- Q1. Unreadable Props forms (`A & B`, imported, `extends`) pass silently today. Carry as done-criteria in L3 (F2.3).
- Q2. Is `REPAIR_OWNERS.composition` consumed by any dispatch? Show one or drop the row (F3.1).
- Q4. Can the two verify fallbacks become a required `manifest_path` input (F4)?
- Q8. `content-extraction.md` Step 3c tells the extraction worker to HALT on any blank shown prop. Is that worker-side HALT still wanted once the shared predicate exists, or should the worker only write data and leave the judgment to the checker? Pick: keep the HALT, restate it with the L2 rule. The worker is the producer and should not write data it knows will fail.
- Q9. The coverage gate at page-assembly finalize re-checks extraction data that the extraction finalize checker already approved. After L2 they share the predicate. Should the chart record that any future data rule must go into the shared library first? Pick: yes, as one sentence in L2's done-criteria, not a new check.
- Q10. Buffalo's local framework files now differ from what main will ship for items 7 and #753 (the hole and the missing `output_dir`). N10 already covers the operator rerun of `framework:update --overwrite`. The chart should note that Buffalo's extraction manifest location on disk will then be the offer-style path with no `output_dir`, and the next batch run there fails until the manifest is regenerated. Operator note only, no leaf (6a).

## Summary of picks

1. **#746:** add the one frontmatter line. Fits the budget with about 50 KB to spare on the largest route. It is the only edit in this chart that forces the paid re-record.
2. **#749 items 1 and 7:** do not port Buffalo's two copies. Buffalo's coverage-gate copy passes a blank shown heading (verified). Land one shared predicate, heading never exempt, and align the worker prose.
3. **#749 items 2 to 6 and 8:** port per mechanism. All fit 4a. Add reversed-step, swapped-step and unreadable-Props cases.
4. **#750:** keep items 1 and 3. Item 2 needs no new HALT code because the existing producer-defect protocol routes it once labels are right. Drop item 4: phases run in parallel, finalize already catches it, and its command needs four undeclared inputs.
5. **#753:** keep the `.spec` path but the manifest must carry top-level `output_dir`, or `batch-lane.ts` sends worker output into `.spec` (verified from code). The offer branch on main has the same gap.
6. **#758:** fix in the resolver so imports and render order come from the same file, one hop, shared with the overflow check. Independent of item 8.
7. **Split:** eight leaves, seven deterministic with no blocked-by edges, one paid re-record blocked by L1 and three assembly-finalize leaves, bound at 2 recorder invocations (4 sessions).
