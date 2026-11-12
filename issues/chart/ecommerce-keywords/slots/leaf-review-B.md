# Final-shape and leaf review B

Evidence below is HEAD `970a4c8d42`, read 2026-11-12. Standing dissents are not reopened.

## Final shape

- F1 `keyword-check.md` Taken Q1 omits indexability, while signposts Needs N4 permits refusal for two **indexable** URLs. The duplicate draft consequently checks every parsed row. Exact change: retain the indexable restriction and define its IA source, or ask N4 explicitly for the broader refusal. `parseIaRows` currently returns only name/route/type and cannot establish indexability. Empty/`-` exclusions do not establish it either.
- F2 `keyword-check.md` Taken Q3 says B holds rejected 3b, whose bundled text defers multilingual work to new intake. My rebuttal D2 explicitly rejected that deferral. Exact change: record B as dissenting for one phrase per route/locale, without attributing the new-intake position. This corrects attribution only, not the selected slash-split mechanism.

## keyword-intent

- F3 Done-criterion 2 prescribes a test filename/command and “passes” rather than the delivered behavior. Its bans on opening with `Shop` or `Find the best` judge exact wording, contrary to Core Principles Function over form and signpost 4a. Exact change: criterion requires recorded meta rows to inherit their IA keyword and preserve each page's assigned reader task. Put capture/replay commands in design/readiness and remove the prefix bans.
- F4 That criterion's existing proof input cannot demonstrate the two changed description formats: `.claude/hooks/tests/fixtures/schema-spine/family/ia/ecommerce.md` contains HOME, PRODUCT, COLLECTION, FUNCTIONAL only, with no CATEGORY or BUYING_GUIDE. `capture.ts`, `producerStage` always seeds that fixture. Exact change: add the fixture to owned surfaces and seed representative category/guide rows for the re-record, or name a separate real meta output covering them. Readiness must record this prerequisite and the chosen input.
- F5 The same fixture has conflicting keyword representations: Cart is `cart noindex` in Site Tree and `none` in Page Inventory. “Every route's Target Keyword equals ... the IA fixture” is ambiguous. Exact change: name one authoritative keyword field and make the proof input consistent, with the no-target convention explicitly defined. The fixture must be owned if changed.
- F6 What requires products from removed categories to remain under the parent/Shop, but `product-catalog.md`, Validation still requires every product assigned to exactly one category/subcategory and calls an uncategorized product orphaned. Exact change: include reconciliation of those assignment/validation rules in What and design so direct Shop children explicitly remain valid. Criterion 1 already covers the intended reachable result.
- F7 Criterion 3 says the shared rule is the “only statement” of ownership, although What requires ECOM-6 and its checklist to restate the same outcome. Exact change: say contracts is the authoritative rule and other steps reference/apply it. Do not require removal of every useful restatement or a wording-based scan.
- F8 The new all-scope contracts rule says the head term belongs to Home or Shop, while only ecommerce routing has a Shop hub. National NAT-B2B-5 explicitly assigns solution queries to solution pages. Exact change: keep the shared rule about unique ownership scope-neutral and put Home-versus-Shop selection in ecommerce guidance. This does not reopen the accepted ecommerce head-term pick.

## keyword-duplicates

- F9 Criteria 1–2 omit the picked NFC, surrounding-quote and empty-cell behavior, and What's “two IA rows” lacks the picked “two URLs” distinction. `parseIaRows` dedupes route+TYPE, so one URL with different TYPE rows survives twice. Exact change: require equality after every selected normalization, ignore empty/`-`, and report conflicts only between distinct routes. Do not add a new duplicate-TYPE refusal.
- F10 The design makes test ownership/merge wiring an open question, but its Owned surfaces omit tests/package scripts. An existing integration already exists: `package.json` `hooks:selftest` discovers `.claude/hooks/tests`, including `map-unit-types.test.ts`, and `framework:verify:core` runs it. Exact change: own an appropriate check test under that discovered directory and use the existing runner. Remove the unsupported need for a new package-script connection. Keep criteria about observable CLI behavior, not named tests.

## Both leaves

- F11 Signpost Taken 6a requires proving the carry path on a built-consumer fixture. Both designs assert `framework:update` plus the next IA run, but neither What/criteria nor readiness contains that proof. Exact change: add a bounded scratch built-consumer update-and-targeted-rerun outcome and the required owned recording surface, recording that existing IA stays unchanged until rerun and the regenerated artifact gains the new behavior. Share one proof resource where possible and keep any additional model invocation within an explicit N1 grant.
- F12 The stated inconclusive-run policy conflicts with signpost Taken 5a: design says a failed session leaves the criterion failed for the operator, while the signpost requires an inconclusive proof to leave the criterion cut and recorded at its run limit. Exact change: state the cut-and-record handoff explicitly, without treating unproven behavior as achieved or continuing past the grant.
