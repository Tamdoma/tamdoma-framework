# Slot B review

- Phase: `check.review`
- Base: `23039a69584787a52d925862e2ceed65d43e845b`
- Reviewed head: `b59ef1e707180617e20685e2a3675d76d2e5f65c`
- Verdict: `fix`

## Findings

**F1 (Fix). The shared plan lists the Services child before its parent.** The committed shared IA puts `/services/` before `/services/sports-injury/` and `/locations/summit/` (`website/inputs/ia/ia.md:16–21` under the client-voice spine). Its stamped plan puts Services after those routes (`website/inputs/page-plan.yaml:8–28`). The actual source is the shared fixture that `seedConsumer` copies and five website prep cases pass to Step 4 through `prepHandoff`. The IA contract requires plan entries in tree order (`arch-create-ia/kit/contracts.md:275`), and the production instructions tell the producer to write them that way (`arch-create-ia/subroutines/output/site-tree-diagram.md:23`). The mapper preserves plan order in its output (`map-unit-types.ts:76`), so those captures hand prep an ordered inventory the producer would never emit for this tree. That breaks design decision 1a's producer-consistent input set. The criterion test still passes because it compares identities and re-stamps a plan whose existing order the stamper preserves. Move the shared Services entry before its child, then rerun the planned proof.

Trace: `check review-b-route-order: 0 implementation/check-review-b-route-order-1795174747703-117248.log`. It reads both committed trees with `parseIaRows` and invokes the real Step 4 CLI on both plans. The shared IA starts Home, Services, Sports Injury, Summit. The shared plan and mapper output start Home, Sports Injury, Summit, Services. The rewrite tree, plan and mapper agree.

## Verification

- The planned `bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts` ran red with the test and exports on base inputs (`check c1-red-base: 1 implementation/check-c1-red-base-1795174228284-3842031.log`, all six cases `PAGE_PLAN_UNSTAMPED)) and green on the final product content (`check crit-1-5: 0 implementation/check-crit-1-5-1795174363750-4151402.log`, 6 pass). I read back the plan's break logs for the own-service reference, selected rewrite routes, extraction manifest, re-stamp, happy child flag, happy spec bytes and required H1. The two commits after the product commit add trailers and share its tree. The planned command and runner configuration still select all cases.
- The planned neighbor suite ran all seven files (`check neighbors: 0 implementation/check-neighbors-1795174378544-4151984.log`, 304 pass). The configured check logs also show `hooks:typecheck` completing successfully.
- **Known red accepted.** I compared the original and retry head logs (`implementation/check-cheap-1795174419026-4174488.log` and `implementation/check-cheap-1795174440583-4190399.log`) with the linked base log (`implementation/check-cheap-1795174475354-16769.log`). Each run completed its 21 commands and exited 1 through the runner. The only error was the nameless `test:satellite-fixture-network` failure: renderer 1.18.1 lists Bun 1.4.4 and the host ran 1.4.5. The diff touches neither the renderer nor its runtime list. The base receipt links to the retry receipt and the verified head tree matches the reviewed head. The baseline failure is already tracked in [#768](https://github.com/Tamdoma/tamdoma-framework/issues/768).
- The website fixture README describes the new inputs and its replay references resolve. The prep docs describe the Step 4 and Step 5c commands actually exercised. No `AREA.md` changed. The proof is offline. The kept runs match their timing records, with zero paid or live operations.

## Test-Change trailers

`src/test-files.ts` matches every changed path through the `tests` segment, including fixture docs and scripts. Reviewed all 26 trailers across 25 paths. The two driver entries are justified separately by the design's source-list export and rewrite-root wiring. The changed fixture entries are supported by the brief's required IA, stamp, meta-mapping and wireframe changes and the real failure in [#761](https://github.com/Tamdoma/tamdoma-framework/issues/761). The shared plan citation establishes the need to stamp it, with the tree-order defect covered by F1. The map-unit test change is necessary because the original fixture reader expected flat rows, and it retains the existing assertions. The new test and all added fixture files directly support the brief, including each service reference in criterion 5. The README citation matches the fixture files on disk. The trailers that call the plan's D-numbers design numbers also name the applicable brief outcome.

```text
cbca4842f %(subject)
Test-Change: .claude/hooks/tests/recording-driver-inputs.test.ts adds the website capture-input case for brief criteria 1-5; no existing expectation changed

264d8d2b1 %(subject)
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts exports PREP_HANDOFF_CASES and REWRITE_ROUTES and types prepHandoff by that list, per design D1, so the criterion test reads the driver's own case list; no behavior changed

f382e2903 %(subject)
Test-Change: .claude/hooks/tests/map-unit-types.test.ts the editorial Page Names case reads the committed client-voice-spine ia.md tree directly, because brief What replaces its flat Page Inventory with a Page Hierarchy tree; expectations unchanged
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts prepHandoff roots page_plan_path and wireframes_path at iaRoot per brief What and design D9

34405716b %(subject)
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/README.md names the tree IA, stamped page plans, H1 meta-mapping and rewrite wireframes the inputs now hold, per brief What and design D11
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/ia/ia.md flat Page Inventory replaced by a Page Hierarchy tree, per brief What; arch-create-ia/kit/contracts.md refuses the flat form (IA_TREE_INVALID)
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/page-plan.yaml stamped by stampPlan from the tree, offices[] on /locations/summit/, per brief What and #761 PAGE_PLAN_UNSTAMPED
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/ia/ia.md flat Page Inventory replaced by a Page Hierarchy tree, per brief What
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/meta-mapping.md moved to the Quick Reference layout with an H1 column, per brief What; carry-wireframe-briefs.ts halts H1_MISSING on the old layout

b59ef1e70 %(subject)
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/page-plan.yaml added: rewrite page plan stamped by stampPlan from the rewrite IA tree, per brief What and design D6
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/_section-source-map/home.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/_section-source-map/location.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/_section-source-map/secondary-contact.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/_section-source-map/service.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/overrides.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/briefs/home.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/briefs/location.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/briefs/secondary-contact.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/briefs/service.yaml added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/briefs/service/services/pelvic-floor.yaml added: one page brief per rewrite service route citing its own service record, per brief What and criterion 5
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/briefs/service/services/post-surgical-rehab.yaml added: one page brief per rewrite service route citing its own service record, per brief What and criterion 5
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/briefs/service/services/sports-injury.yaml added: one page brief per rewrite service route citing its own service record, per brief What and criterion 5
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/home.md added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/location.md added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/secondary-contact.md added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/wireframes/service.md added: rewrite wireframes set for the six rewrite routes, per brief What and design D2/D8

```

## 2026-11-20 check.repair

F1 is repaired on `f729db0d8a0a2957fbcc625d5b2a9556435d4073`. Commit `6120386aa` adds an assertion to the existing prep test. It compares the real mapper's ordered routes with the IA parser's ordered rows for each fixture plan. Commit `f729db0d8` moves the shared Services entry before Sports Injury and Summit. The plan already holds the correct values, so this change moves the stamped entry as a block.

- Before the fixture fix, the planned `bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts` failed on the shared route order. `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1795174861715-403350.log`.
- The same command on the repaired head passed all five criteria and the route-order assertion, with 6 tests passing. `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1795174896037-413280.log`.
- The seven planned neighboring test files passed all 304 tests. `check repair-b-neighbors: 0 implementation/check-repair-b-neighbors-1795174911897-413295.log`.
- The configured `cheap` check failed on the repaired head (`verify cheap: 1 implementation/check-cheap-1795174918246-415869.log`), on the same command retried through `run-check` (`check cheap: 1 implementation/check-cheap-1795174948991-433182.log`), and on base `23039a695` (`verify cheap: 1 implementation/check-cheap-1795174974152-447149.log`). I read all three logs. Each runner completed 21 commands and returned exit 1 for the same nameless `test:satellite-fixture-network` failure, `RENDERER_RUNTIME_UNTESTED` on Bun 1.4.5. The renderer runtime file lists 1.4.4, and the leaf changes no file in that path. The base receipt links to the completed head receipt. `akrogon verify --known-red` passed on the repaired head, and I agree with its judgment. No paid or live proof ran.

Last operation: Found existing report https://github.com/Tamdoma/tamdoma-framework/issues/768 for the baseline failure.
Next: none (existing report found).

## 2026-11-20 merge attempt

- Attempt `85cd21ff-66fa-4c79-baf3-33f95785b2c9`. Rebase target `23039a69584787a52d925862e2ceed65d43e845b`, tested head `f729db0d8a0a2957fbcc625d5b2a9556435d4073`. HEAD matched the applied top and the worktree was clean.
- The land run `2f3ae7de-e7a3-4f06-bf9b-dd1d519c77a3` ran the configured command `bun run framework:verify`, exit 1 (`verify verify: 1 implementation/check-verify-1795175032437-461060.log`). `akrogon verify --attempt 85cd21ff-66fa-4c79-baf3-33f95785b2c9` retried the same command on the same head, exit 1 (`verify verify: 1 implementation/check-verify-1795175110618-527343.log`, run `e3b15367-b3d4-4b57-b826-0ad4d746eb5e`).
- Both logs show one failure in `bun run test:satellite-fixture-network`: `RENDERER_RUNTIME_UNTESTED: renderer 1.18.1 has no expectations on Bun 1.4.5 (tested: 1.4.4)`. The other 20 cheap tasks completed, and the runner exited normally with code 1. `framework:verify:core` did not run because `framework:verify:cheap` failed. The capture-input diff leaves the satellite fixture network, renderer and runtime list untouched. The runtime issue is already tracked in [#768](https://github.com/Tamdoma/tamdoma-framework/issues/768).
- `akrogon verify --attempt 85cd21ff-66fa-4c79-baf3-33f95785b2c9 --known-red` exited 1. Base merge receipt `c1275897-1b2f-47d6-8a21-6260cff7877c` was green for the same command. Its log (`about-reason-own-words/implementation/check-verify-1795167723297-2482570.log` under that leaf) shows Bun 1.4.4. The cached green receipt prevented a new base merge run and supplied no matching red. The previous leaf-scope known-red result used `cheap` and does not cover this merge command.
- The same tested head already passed the five done-criteria and the planned neighbor suite (6 and 304 tests, respectively, in the repair evidence above). The merge command is still red. Route to `check.fix` with `bun run test:satellite-fixture-network` as the narrow reproducer.
