# Final-shape check and leaf review, chart ecommerce-keywords, slot D

Checked 2026-11-12 at HEAD 970a4c8d42. Paths are under `.claude/` unless they start with another root.

## Part 1. Final shape

- S1 wrong mechanism in a reason. keyword-ownership Q1 says the national prose "was already loaded and did not act", and the keyword-intent brief "Why" repeats it. At HEAD the e-commerce route does not load it: `skills/_shared/scripts/context-build.ts` builds the library list from the selected subroutines' entries and uses `targets.full` only when no subroutine is selected, and `hooks/tests/inject-context.test.ts` "default route prints always + route-mapped libraries, not targets.full" pins that. Change both texts to "sat in a library the e-commerce route does not load". The pick stands.
- S2 conflict between picks. keyword-ownership 1a puts every scope under the rule and keyword-check 1a runs the check on local and national routes, but `skills/arch-create-ia/kit/process-local.md` "SAB-6" still gives Service Area and SERVICE-AREA-COMBO the same formula, and that file is in no leaf's owned surfaces. A local run can be refused for following its own step. Change: add `process-local.md` "SAB-6" to keyword-intent's owned surfaces for that one line, and say in the design that the local change has no recording.
- Other picks and attributions: none.

## Part 2. Leaf keyword-intent

- I1 criterion 2 proves nothing about the description formats. The spine IA fixture has four rows (Home, one PRODUCT, one COLLECTION, Cart) and no CATEGORY or BUYING_GUIDE (`hooks/tests/fixtures/schema-spine/family/ia/ecommerce.md`). "No CATEGORY or BUYING_GUIDE description opens with ..." passes on zero rows. It is also a wording test on model output. Change: delete that clause, and add to criterion 3 the diff-observable form: the CATEGORY and BUYING_GUIDE description formats in `ecommerce-meta-tag-generation.md` no longer build from `Shop [category]` and `Find the best [product type]`. State that this change has no recorded proof, or add both row types to the fixture and own it.
- I2 criterion 2 equality is ambiguous. The same fixture holds two keyword sources that disagree: the tree row has Cart `"cart noindex"`, the table row has `none`, and the current recording emitted `none` (`recordings/producer-ecommerce/output/meta-mapping.md`, Target Keyword rows). Change: name the tree cell as the source, and add the fixture to owned surfaces so Cart carries `-` in both places. The plan must check what the spine replay reads from that file.
- I3 criterion 2 names a test file (`bun test .claude/hooks/tests/schema-spine.test.ts passes`). Change to "the existing spine replay accepts the new recording". Criteria 1 and 2 say "at the leaf head", which no recording can meet once a later commit lands. Change to "at a leaf revision that holds every instruction change of this leaf, revision recorded".
- I4 criterion 3 cannot be met inside the owned surfaces. "The contracts rule is the only statement of keyword ownership in arch-create-ia" fails on `skills/arch-create-ia/libraries/content-hub-guide.md` ("Each page has a distinct primary keyword, reducing cannibalization", "Monitor keyword cannibalization") and `subroutines/mapping/content-hub.md` ("Ensure no keyword cannibalization between pillar and spokes", plus its Validation line). Neither file is owned. Change: drop "the only statement" and keep the listed removals, or own both files and turn those lines into pointers.
- I5 What without a criterion: the new e-commerce checklist line, "Input lists each page's IA primary keyword", and "a keyword change goes back to the IA targeted route". Change: add them to criterion 3 as diff-observable text.
- I6 criterion 1 rests on two things with no proof. First, running `arch-create-ia` headless in a scratch consumer. The readiness limits admit this, and `capture.ts` `PRODUCERS` has only the three planning stages, so no existing runner does it. Second, the catalog fixture, whose path is not an owned surface. Change: name the fixture path in owned surfaces, and add one free proof before the grant: the injector run for the e-commerce route on that handoff in the scratch consumer exits 0 (no model session).
- I7 consumer missed. `hooks/tests/finished-site-review.test.ts` "writer docs state the same outcome and variations" reads `product-page-guide.md`. It matches "first screen" and "sticky" only, so the row removal is safe, but list it.
- Live-run fairness, binding decisions: none.

## Part 3. Leaf keyword-duplicates

- K1 criterion 3, second half, is not observable. "A refusal returns the run to fixing the keyword" is agent behavior, and the design says criterion 3 is proven by the diff. `arch-create-ia/SKILL.md` has no script gate, so the refusal is route text. Change: "each route's text tells the agent to run the check on the written IA and, on a non-zero exit, to fix the keyword and run it again before reporting done". Name the routes as `SKILL.md` names them (`default`, `ecommerce`, `national-brand`, `targeted`), not "local and national".
- K2 wrong claim in the design. "No package script runs write-content or arch-create-ia tests today" misses `hooks/tests/map-unit-types.test.ts`, which `hooks:selftest` runs through its `./.claude/hooks/tests` path (`package.json`). A test placed there needs no new wiring and no extra N4 item. Change the open item to say so.
- K3 missing binding decision. "Decode HTML entities" has no stated set and no decoder exists in the owned surfaces. Change: bind it to the five named entities (`&amp; &lt; &gt; &quot; &#39;`) plus numeric references, with no new dependency.
- K4 dependency. `state.yaml` has `blocked-by: []`. If this leaf merges first, runs are refused for keywords the unchanged ECOM-6 and SAB-6 still prescribe. Change to `blocked-by: [keyword-intent]`.
- K5 inherited parser behavior not stated. When neither "Page Hierarchy" nor "Page Inventory" exists, `parseIaRows` scans the whole document from the first heading (`skills/write-content/scripts/map-unit-types.ts`). The check then reads any table row whose second cell starts with `/`. Change: add to the design that the check accepts this row set, and add one criterion-2 case: an IA with a second table repeating routes passes.
- Criteria 1, 2 and 4, readiness proof: none.

## Main points

Three changes matter most: I1 and I2 (criterion 2 passes today without proving the meta change), S2 with K4 (the check can refuse runs that follow unchanged step text), and I4 (criterion 3 names files the leaf does not own).
