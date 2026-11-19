# Leaf review, chart local-page-plan, slot B

Checked 2026-11-19 at framework 1b553644e. Paths under `.claude/` unless stated. Fixture = `hooks/tests/fixtures/ia-spine/`. Seven defects. market-region-pick, one-main-keyword and multi-office-home have none.

## page-plan-carries-identity

- R1 design.md "Leaf architecture" and brief criterion 1 regenerate only `ia/<case>/run/page-plan.yaml`. The later stages replay on other plan copies.
  - Evidence: fixture `README.md` "Stage 5" (`evidence/<case>/scope.yaml`, "the page plan cut by `scripts/cut-scope.ts`"), "Stage 6" (Buffalo uses `wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml`, hand-set locks) and "Stage 7" ("The page plan the wireframes were built from": the same scope files). `hooks/tests/ia-spine.test.ts:3864, 4521, 5041` pass them to `plan-units.ts`.
  - Consequence: `plan-units.ts` now reads `type` and `keyword` from the plan and fails loud on a plan without them (page-identity point 5). Stage 6 and stage 9 replays go red on five files the leaf does not own. Criterion 3 cannot pass on the recorded cases.
  - Fix: own the three `scope.yaml` files (re-cut by `cut-scope.ts`) and the two Buffalo input scopes (re-cut, then the same hand edits), and say so in the README.

- R2 brief criterion 3 ("No module outside `arch-create-ia` imports the tree-row parser") fails on the test suite, and the flat-form readers are not in the consumer list.
  - Evidence: `hooks/tests/url-rule.test.ts:15` imports `parseIaRows` and `mapRows` from `write-content/scripts/map-unit-types`. `map-unit-types.ts:99-105` accepts the flat `## Page Inventory` form by design. `hooks/tests/map-unit-types.test.ts`, `keyword-duplicates.test.ts` and `keyword-intent.test.ts` hold flat-form IAs. `workflow/scripts/run-batch-lane-trace.ts:239` writes a flat IA for a write-content lane with no page plan.
  - Consequence: the implementer meets four test files and one trace script that feed `map-unit-types.ts` or the parser an IA with no plan. The design names none. What `run-batch-lane-trace.ts` does with that IA is unverified.
  - Fix: scope the criterion to skill modules, and list these files as owned surfaces to move to the tree form plus a stamped plan.

## segment-pages-are-services

- R3 brief criterion 2 has no source value. "The same `has_ecommerce` handoff value the writer uses" is produced nowhere.
  - Evidence: a grep of the whole framework repo for `has_ecommerce`, `has-ecommerce` and `hasEcommerce` finds it as a declared input in `skills/write-content/SKILL.md` and `skills/arch-create-wireframe/SKILL.md`, and in no blueprint, no `workflow/` file except `workflow/scripts/record-composition-spine.ts`, and no `arch-create-ia` file. design.md leaves "where the IA phase's handoff carries that value (blueprint variable)" open.
  - Consequence: no blueprint variable exists to pass. The implementer must invent a producer, which is a binding decision the leaf does not hold. If they default it to false, a local site with the e-commerce add-on gets its PRODUCT rows refused at the IA.
  - Fix: decide the producer in the design (one record key or one blueprint variable, set for both the IA and the writer).

- R4 brief "What" and criterion 1 say the check refuses a tree row by its TYPE through `classify()`. page-plan-carries-identity changes `classify` to take a plan entry and removes the row parser from `map-unit-types.ts` (its design.md "Owned surfaces").
  - Consequence: the two leaves hand off together and rewrite the same call in two ways. The one that lands second fails typecheck at rebase and has to redo the check on the entry's stamped `type`. This is not a blocked-by. Fix: state in both designs that the check classifies the plan entry when identity has landed, else the row.

## geo-service-pages

- R5 brief criterion 5 has no observable. "`verify-section-traceability.ts` handles a geo_service page the way it handles a geo_area page."
  - Evidence: `skills/arch-create-wireframe/scripts/verify-section-traceability.ts` has no `geo_area` case. Its only place rule is lines 166-167: a stem holding a `city_service` page needs `local-area`. Under the correction, a geo_service page lands in the office city-service stem, which already holds a `city_service` page, so the rule already fires.
  - Consequence: no case can turn red, so the criterion proves nothing, and design.md's open question ("which function holds the local-area case") has no answer.
  - Fix: drop the criterion, or name the one result wanted (for example: the stem list of a stem holding a geo_service page has `local-area`).

- R6 design.md "Interfaces": the stamp computes a geo_service `borrows` from `phrases.yaml` `offices[].read_place`. The stamp in page-plan-carries-identity takes the tree and the plan only.
  - Consequence: this leaf changes the stamp's inputs and the IA SKILL step that the identity leaf owns, and brief criterion 3 cannot run on the recorded plans without a phrases path. Fix: add the stamp's phrases input and the SKILL line to this leaf's owned surfaces.

## seo-targets-ia-keyword

- R7 design.md "Re-record order" skips the plan copies stage 6 and stage 7 run on, so the Buffalo re-records would run on the old plan.
  - Evidence: same README lines as R1. Buffalo stage 6 and 7 take `wireframes/buffalo/inputs/scope.yaml`, not `ia/buffalo/run/page-plan.yaml`. README "Stage 5" also says to rebuild `digests.yaml`, `reads.yaml` and `counts.yaml` when the scope changes, and to update the `thin_min_usable_page1` source. Tests at `ia-spine.test.ts:4521` and `5041-5056` depend on the cockroach routes in those inputs.
  - Consequence: step 3 re-records wireframes for the old routes and keywords, step 4 records title tags against old `keyword` values, and the suite stays green. Criterion 4's "no near me" then holds for stage 4 only. This is a wrong value later stages use silently.
  - Fix: after step 1, re-cut `evidence/buffalo/scope.yaml`, rebuild the two Buffalo input scopes with their hand edits, and rebuild the $0 stage 5 files. Then compare `parse-list.yaml`. State that these inputs are rebuilt by hand, since criterion 5 says nothing is hand-patched.
  - Also: if the fresh IA drops or renames the cockroach routes, the hand edits and the tests at those lines need new routes. The readiness bounds cover captures only, which is enough, since these steps are $0.
