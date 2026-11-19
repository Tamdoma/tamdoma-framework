# Opening map, chart local-page-plan, slot B

Read 2026-11-19 at HEAD 1b553644e. Paths under `.claude/skills/` unless they start with `issues/`, `hooks/` or `Buffalo:` (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/`). Fixture = `.claude/hooks/tests/fixtures/ia-spine/`.

## Root causes

- RC1 Page identity lives in prose. TYPE, pageType and keyword exist only as tree columns; four scripts and one model step re-parse them (`write-content/scripts/map-unit-types.ts` `parseIaRows`, `arch-create-wireframe/scripts/plan-units.ts:28`, `arch-create-ia/scripts/ia-plan.ts:518`, `arch-create-ia/scripts/check-keyword-duplicates.ts:45`, `design-create-compositions/subroutines/prep/page-planner.md:85-86`). `parseIaRows` drops the pageType column entirely (`IaRow` has no field for it), so no script can tell custom from template today.
- RC2 The read query doubles as the page keyword. `phrases.yaml` has one value per page (`pages[].queries`, `head_term` per office) used both to search Google and as the cell the IA appends a place to (`arch-create-ia/kit/contracts.md` "Keyword Cells"), and seo-planning takes it back from the read (`test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` P1). #696 and #707 are the same defect seen at two stages.
- RC3 The check derives a page's evidence only from `phrases.yaml` page keys (`ia-plan.ts` `entryProblems`: `services` and `reads` recomputed from `pages`, one hard-coded borrow for `geo_area`). Any page family without a page key cannot pass (#703), and any second page on a route is a "merge" (#704).
- RC4 Region choice is volume-only and gates the homepage term (`arch-research-keywords/scripts/keyword-research.ts` `localPlan` `refusedBy`, `buildPhrases` `homepage`). Volume for region phrases is null in practice (Buffalo: `workspaces/website/deliverables/architecture/keywords/page-terms/page-terms.yaml` `region_terms`, 2026-11-18).

## Findings against locks (fact, evidence, consequence)

- F1 #703 edit 1, built as written, fails the recorded e-commerce fixture. `bun write-content/scripts/map-unit-types.ts <fixture>/ia/ecommerce/run/ia.md ECOMMERCE` prints `UNMAPPED_IA_PAGE Shipping | SECONDARY | /shipping` and `Returns | SECONDARY | /returns` (run 2026-11-19). `classify()` maps no SECONDARY row outside `/privacy`, `/terms`, `/contact`, `/about`. Consequence: `check-page-plan.ts` would exit 1 on every national `/careers` and e-commerce `/shipping` or `/returns` plan. Removed by: the leaf is blocked by the writer-follows-spec #718 leaf (`issues/chart/writer-follows-spec/forks/seed-decision-718.md` edit 1 maps SECONDARY to `custom-page`). No change to the #703 text.
- F2 #703 edit 1 needs `hasEcommerce`, which `checkPagePlan` has no input for. `classify(row, scope, hasEcommerce)` unions the Ecommerce rows on a local site (`map-unit-types.ts` `scopeApplies`); the flag reaches the writer from the handoff (`write-content/SKILL.md:44`). Consequence: a local site with the e-commerce add-on (`arch-create-ia/kit/process-ecommerce-addon.md`) gets PRODUCT rows refused at the IA. See Q1.
- F3 #704 built as written leaves Buffalo PARTIAL. Buffalo's plan has 13 `MERGE_REFUSED` routes: `/` and 12 service routes that hold `service/<s>` plus `city/buffalo/<s>` (Buffalo: `workspaces/website/deliverables/architecture/ia/buffalo-exterminators.md` "### Open" "Known framework gaps", and "### Decisions" third bullet). The lock accepts only `home` plus one `city/*` on `/`. See K6.
- F4 #707 item 6 keyed on the meta-mapping `primary_keyword` column cannot catch a row whose column still holds the read query: the title tag then contains every word of the wrong keyword. Consequence: the named failure (title tag with the wrong place) passes. Removed by K8 O1: the check takes the words from the page plan `keyword` of the route.
- F5 #697 "the chosen region is recorded" plus the current `homepage` rule breaks city cells. Today `homepage.term` becomes the region phrase when a region wins (`keyword-research.ts` `buildPhrases`), and a city landing cell is "homepage term plus the city" (`contracts.md` "Keyword Cells"), giving "pest control western new york buffalo". It also changes the `home` and `city/*` read queries, which makes every recorded read stale. Removed by K4: `homepage.term` stays the bare main term, the region is its own field.
- F6 #697 "keep both regions" has no consumer shape: one URL owns one keyword (`contracts.md` "Keyword Ownership"). See Q3.

## 1. Open forks

K1 (#694) Where type and template live, who writes them.
- O1 the model writes `type` and `template` into `page-plan.yaml` by hand next to the tree, and the check compares. Double entry, 244 values on Buffalo.
- O2 a script copies each tree row's name, TYPE, pageType and keyword into its plan entry as `name`, `type`, `template`, `keyword`; `check-page-plan.ts` recomputes with the same function (the pattern `services` and `reads` already use). Consumers read the plan and stop parsing `ia.md`.
- O3 the plan is authored and the tree is rendered from it.
- Pick O2. Each fact keeps one author (the tree, which the operator approves at the checkpoint), the plan becomes the one machine record, and it matches #711's locked wording for `tree_parent` (`issues/chart/place-pages/forks/seed-decision-711.md` "copied from the tree it already builds"). Cost: the new keys are required, so every committed page plan is regenerated by the script, and `plan-units.ts:28`, `ia-plan.ts` `typeOf`, `map-unit-types.ts` and `page-planner.md:85-86` switch in the same diff. O3 removes more but rewrites how the IA model writes on every route and the targeted route.
- `template` values: `custom`, `secondary`, or the TYPE name. No summary goes back into `ia.md`: it would be a second copy. The old Template Registry text (chrome, content area) belongs to design, not the IA.

K2 (#696) How the one main keyword per service is chosen.
- O1 script in `build-phrases.ts`: the provider-marked term with the highest volume summed over office codes (the existing `hubHead` rule), with the words "near me" removed, written once as `services[].main_keyword` in `phrases.yaml`. Operator override through the existing pins file.
- O2 the model writes a `main` map in `groups.yaml`.
- Pick O1. `group-terms.md` and `groups.yaml` stay byte-identical, so the recorded head terms and read queries do not move. O2 re-records the Buffalo phrases run, and any change in head terms makes the 33 recorded reads and the paid content-parsing batch stale (fixture `README.md` stages 3 and 5). Cost: on the fixture O1 gives "mosquito control" where the operator uses "mosquito exterminator" (fixture `phrases/buffalo/run/phrases.yaml` `service/mosquitoes`; Buffalo `page-terms.yaml` `region_terms`), so that one needs a pin. Bees and mice come out right ("bee removal", "mouse exterminator").
- `head_term` and `pages[].queries` stay as read queries only (RC2).

K3 (#696) Who composes keyword cells.
- O1 `plan-pages.ts` prints the composed cell for every place-family page (hub, landing, city service, geo, geo service) from `main_keyword`, `homepage.term`, `homepage.region`, the office city and the area. The model copies it; the operator may change a cell at the checkpoint; K1's script carries the approved cell into the plan.
- O2 the model composes from contract text, as today.
- O3 O1 plus a script equality check.
- Pick O1. The wrong value was created when the model joined a per-office head term to a place; O1 removes that step. No equality check: signpost 3a, and the approved cell must stay the operator's (`issues/chart/local-page-plan/forks/seed-decision-707.md` "approved at the IA checkpoint"). Cost: `contracts.md` "Keyword Cells" changes, so stage 4 is re-recorded.

K4 (#697) How "covers every office" and "people know" are decided, and where the region comes from.
- O1 record: `facts/market.yaml` `regions` order is the familiarity rank, and a listed region covers every office unless it is written `{name, offices: [..]}`. Script order: full coverage first, then known volume, then record order. A region is never dropped for null volume or for naming an office city.
- O2 the model judges coverage and familiarity in keyword research.
- Pick O1. Volume cannot decide (RC4), no script holds geography, and the operator already ranks by hand: Buffalo's record now lists only "Buffalo Metro Area" (Buffalo: `shared/business/facts/market.yaml`, read 2026-11-19). Cost: `admin-add-business-records/SKILL.md:86` and `parseMarketFacts` gain the optional `offices` form.
- `phrases.yaml`: `homepage.term` is always the bare main term, `homepage.region` holds the choice (F5).

K5 (#703 open part) Service-in-geo pages.
- Who plans: O1 the IA model, from the business goals record, with the script accepting a `geo_service` entry only when its office and area are a planned geo page, its one service is offered by that office, its route is `/<service>/<area-slug>` and its parent is the office landing. O2 keyword research plans them from a new machine record and measures each town. Pick O1: no new record, no paid pull (signpost N2), and geo pages already carry no volume. Cost: the set is the model's recorded choice under Decisions, not a checked list. The operator's "keep the higher of two place forms" (INTAKE #703 "Operator's method") is off route here.
- Role and TYPE: O1 new role `geo_service`, TYPE `SERVICE-AREA-COMBO` (already in `_shared/libraries/wireframe/wireframe.ts` `BASE_STEMS.local` and `map-unit-types.ts` `TYPE_RULES`). O2 reuse `city_service` with `area` set, as Buffalo did locally. Pick O1: one meaning per role, same shape as `geo_area` with SERVICE-AREA. Cost: writer-follows-spec's `sibling_place` case list gains the role (INTAKE "Agent findings", third bullet).
- Keyword: main keyword plus the area, composed by K3.
- Borrow: the lender is the route holding `city/<office city>/<service>`. K1's script writes `borrows: <route>` on `geo_area` and `geo_service` entries; `entryProblems` expects the lender's reads; `plan-units.ts` `evidenceOf` and `resolveStem` read `borrows` and drop the `geo_area` use of `parent.route`. A lender with no read leaves the page facts-only.

K6 (#704) How the check learns the decision, and the service routes (F3).
- O1 the plan states it: when `/` holds `home` and exactly one `city/<c>`, the check accepts that, and accepts `service/<s>` with `city/<c>/<s>` on one route for that same `<c>`. The reason is the model's Decisions line naming the record.
- O2 a new machine field for the office's live landing URL. `GbpOffice` has none (`admin-add-business-records/scripts/business-facts.ts:8-16`).
- Pick O1. `local-pages.md` "Office Landing Pages" already tells the model to keep the live URL; the check was only too narrow. Cost: a model can put an office on `/` without a record and the script will not object. A route holding a city service key takes the city keyword rule.

K7 (#707) Path of the keyword.
- O1 plan `keyword` (K1) is the only source: P1 reads it from the route entry it already iterates, `check-seo-plan.ts` takes the words from it (F4), `carry-wireframe-briefs.ts` writes it to `inputs.seo`, and `write-content/subroutines/prep/extract-unit-specs.md:207-217` stops copying the primary keyword from the meta-mapping.
- O2 the model copies the tree cell into the meta-mapping and everything reads that column.
- Pick O1. Cost: seo-planning is re-recorded for all three cases (P1 text changes).

## 2. Practitioner questions

- Q1 Where does `check-page-plan.ts` get `hasEcommerce` for F2: `facts/market.yaml` `ecommerce_model` on a local site, or a new flag?
- Q2 What is `/`'s cell on a multi-office site where `/` is no office landing: main term plus region? The #696 lock is silent.
- Q3 With two kept regions (F6), which one does a hub cell hold?
- Q4 Does a `regions`-only change in the script-built `plan.yaml` count as a model-facing input change? `group-terms.md` step 1 reads offerings and candidates only, but `hooks/tests/ia-spine.test.ts:561` calls any plan difference a stale recording.
- Q5 #707 "one site-wide short call to action": where is it recorded so 126 rows agree?
- Q6 Do design and build already have a template for SERVICE-AREA-COMBO, or does K5 add one template type to both?
- Q7 Does a pin on `main_keyword` reuse `overrides.yaml` `pins` (service, office, term) or need a per-service form?
- Q8 Do `audit/accept` and `audit/refuse` (stage 4) need a re-record when `page-plan.yaml` gains keys?

## 3. Pitfalls and what removes each

- P1 Changing any read query makes stages 3 to 8 stale (55 minutes of Chrome reads, a paid parsing batch). Removed by K2 O1 and K4: no leaf touches `head_term`, `pages[].queries`, `homepage.term` or `group-terms.md`. Done-criterion: `pages` in the rebuilt Buffalo `phrases.yaml` equals the recorded one.
- P2 Un-refusing "Buffalo Niagara" adds the volume keyword "pest control buffalo niagara" and the fixture has no answer (`requiredVolume` throws `ANSWER_MISSING`). Removed by: region phrases leave the required volume tasks when order is decided without them, or the saved Buffalo answer `page-terms/answers/search-volume-129fb5bfdf2d62cf.json` is copied in (signpost N6 allows saved volumes). No paid call either way.
- P3 Several leaves each re-recording stage 4 collide at rebase, and recordings do not merge. Removed by L9: leaves prove on hand sets built in the test, one leaf re-records once.
- P4 New plan keys with strict shape break every old plan. Wanted: `PAGE_PLAN_INVALID` naming the script to rerun, no optional keys (signpost 7a).
- P5 `tree_parent` (#711, place-pages) and K1 write to the same entries. Removed by one stamping function; the second leaf to land adds its key to it.
- P6 A consumer keeps parsing the tree after K1. Done-criterion: `parseIaRows` has no importer outside `arch-create-ia/scripts/`.
- P7 `near me` survives through a pin or a title suggestion. Removed by K2's function applying to the final `main_keyword`, pinned or not.
- P8 A `geo_service` page copies its lender's identity. Removed by `borrows` carrying evidence only; office and area sit on the entry itself (signpost 2a; place-pages #710 `officeOf` reads `entry.office` first).

## 4. Proof per leaf

No locked done-test needs a real model run: #703, #704 and #707 item 6 are script tests. Real runs are needed only where model-facing text changes (stage 4 IA, stage 7 seo-planning), once, in L9.

| Leaf | Stage | Cheapest test |
|---|---|---|
| L1 | script | Stamp the three recorded IA cases: every entry has `name`, `type`, `template`, `keyword`; edit one tree cell and the check names the route. P6 grep. |
| L2 | script | Buffalo fixture: region "Western New York", `homepage.term` "pest control", `pages` unchanged. Hand sets: office-city region kept, partial coverage ranked last, all-null volume still picks. |
| L3 | script | Rebuilt Buffalo `phrases.yaml`: one `main_keyword` per service, none with "near me". `plan-pages.ts` prints "mouse exterminator buffalo" for `city/buffalo/mice`. |
| L4 | script | The lock's done test, plus the recorded e-commerce and national cases still exit 0. |
| L5 | script | Hand set shaped like Buffalo: a `geo_service` entry with the lender's read passes; wrong area, wrong service or own `pages` key fails; `route-facts.yaml` shows `borrowed_from` the lender. |
| L6 | script | Hand set with three offices: `/` with `home` and `city/a` passes, with two city keys fails, `service/x` with `city/a/x` passes, with `city/b/x` fails. |
| L7 | script | Copy of the recorded Buffalo meta-mapping with one title tag naming another town: `check-seo-plan.ts` faults that route only. The lock's dry run: 0 faults on 126 rows. |
| L8 | text and script | `meta-plan-summary.js` passes a 70-character title tag and still fails a long description. One rule text, grep for `|` in title examples. |
| L9 | model | `capture-ia.ts` and `capture-seo-planning.ts`, one run per case, under the leaf grant. |

## 5. Proposed leaves

- L1 `plan-page-identity` (#694): K1. Blocked by: none.
- L2 `market-region-choice` (#697): K4. Blocked by: none.
- L3 `main-keyword-cells` (#696): K2, K3. Blocked by: L2 (hub cells read `homepage.region`).
- L4 `scope-type-refusal` (#703 lock): the two locked edits. Blocked by: writer-follows-spec #718 leaf (F1).
- L5 `geo-service-pages` (#703 open): K5. Blocked by: L1 (`borrows` is written by its script), L3 (`main_keyword`).
- L6 `office-on-root` (#704): K6. Blocked by: none.
- L7 `seo-keyword-from-plan` (#707 items 6, 7): K7. Blocked by: L1 (plan `keyword`).
- L8 `title-tag-rule` (#707 items 0 to 5): text and the 60-character removal. Blocked by: none.
- L9 `ia-seo-rerecord`: re-record stages 4 and 7. Blocked by: L1, L3, L5, L6, L7, L8.
- Cross-chart: place-pages #711 and #710 leaves read L1 and L5 fields (`tree_parent` shares L1's function; `office` on `geo_service`). writer-follows-spec's `sibling_place` leaf adds the `geo_service` case.

## Inputs

Read: this chart's CHART.md, INTAKE.md, all forks; place-pages and writer-follows-spec Destination and seed forks 709, 710, 711, 719, 718, 722; `ia-plan.ts`, `map-unit-types.ts`, `plan-units.ts`, `check-page-plan.ts`, `plan-pages.ts` whole; named sections of `keyword-research.ts`, `contracts.md`, `local-pages.md`, `group-terms.md`, `meta-tag-generation.md` P1, `check-seo-plan.ts` head, fixture README stages 1 to 3 and `stages.json`; Buffalo IA Handoff Notes, page plan, `market.yaml`, two goals files, `page-terms.yaml` head.
Skipped: `on-page-elements-guide.md`, the national and e-commerce meta subroutines, `meta-plan-summary.js`, `carry-wireframe-briefs.ts` body, `ia-spine.test.ts` beyond a grep, `business-facts.ts` beyond the types. L8's line references are from the lock, unchecked. Q6 and Q8 are unverified. No question was sent to the Buffalo agent.
