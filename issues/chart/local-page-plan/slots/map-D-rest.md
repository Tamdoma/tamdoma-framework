# Map D rest: local-page-plan (continues map-D.md at F5, 2026-11-19)

All file claims read at HEAD 2026-11-19 under `.claude/skills/` unless a full path is given.

## F5 continued: borrow rule, keyword, who consumes

- Borrow rule (finish of the cut sentence): state the general rule in contracts: a role either owns reads through its page keys, or borrows one named sibling page's read, or is facts-only. Today only `geo_area` borrows, hard-coded at `arch-create-ia/scripts/ia-plan.ts:391-392` (`homeReads` of the office). For the new geo-service role, `entryProblems` derives expected `reads` = reads behind that office's `city/<city>/<service>` page key, and expected `services` = the one service the entry names. `parent` keeps its current meaning (office landing route, contracts Page Plan table).
- Keyword: main keyword + geo area, from the #696 lock (forks/seed-decision-696.md). With F1 `keyword` on the entry and F4 derivation in the check, this family gets its cell checked like city_service, using `area` instead of city.
- Volume: no measuring step. The report body's town-volume pull is operator method, not in the #703 lock, and signposts N2 forbids paid calls in leaves (forks/signposts.md "## Needs", read 2026-11-19). Pages exist because a record asks for them.
- Wireframe borrow: `arch-create-wireframe/scripts/plan-units.ts:50-53` special-cases only `geo_area` borrowing via `parent`. The new role needs its own borrow there (office city-service read, not the landing read its `parent` names), or it silently gets the wrong evidence. This is part of the #703b leaf, not a later fix.
- Writer chart coupling: `carry-wireframe-briefs.ts` will mark `geo_area` and `city_service` entries with `inputs.sibling_place` (INTAKE.md "## Agent findings", 2026-11-19). The geo-service role needs its own case there; INTAKE assigns that case to the leaf that adds the role. Cross-chart edge to writer-follows-spec, recorded not blocking.
- Segment pages: locked exactly (forks/seed-decision-703.md, two named edits). Note for F4: segment `service` entries hold no page keys, so any keyword-cell derivation must exempt `service` entries with no `pages`, or the locked segment fix starts failing the new keyword check.

## F6 #704 How the check learns the multi-office home decision

- O1 Script reads no external fact. Drop the `cityPages.length === 1` condition in `sharingAllowed` (`ia-plan.ts:365-368`); accept `home` + exactly one `city/*` on route `/` with `page_role: gbp_landing_page` (the lock's own words, forks/seed-decision-704.md). The "live URL is `/` or operator records it" test stays model/operator judgment at the IA checkpoint, recorded in Handoff Notes Decisions.
- O2 Script reads `goals/homepage-*.md` prose. No machine shape exists (Buffalo's is prose bullets, consumer .spec read 2026-11-19); parsing prose for a permission is the re-derivation this chart removes (signposts 2a).
- O3 New machine field (GBP profile `website` URL, `admin-add-business-records/scripts/business-facts.ts` GbpOffice has none today, grep 2026-11-19) and the check verifies that office's URL path is `/`. Only option that makes the wrong merge impossible in script. Cost: schema + admin skill + every existing GBP record lacks the field.
- Pick O1 now, O3 only if a second client hits a wrong merge. Reason: the lock already states the acceptance test in check terms; contracts line 86 already states the live-URL rule for the model. Cost of O1: a model can merge home+city on a site where it should not; the checkpoint is the catch. Name that risk in the leaf, do not hide it.
- `sharingAllowed` today sees only page keys, not route or role (`ia-plan.ts:365`); the leaf must pass the entry so the exception applies only on `/`, not on any route holding home+city.

## F7 #707 Path from IA keyword cell to seo-planning and write-content

- O1 `keyword` on the page-plan entry (F1). Seo-planning already takes `page_plan_path` and enumerates its `routes[]` (`test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` Input + P1, read 2026-11-19); P1 sets Target Keyword = entry `keyword` instead of `page_brief.evidence.read.query` (:142). Write-content then needs no change: `inputs.seo.keywords` already comes from the meta-mapping row (`write-content/subroutines/prep/extract-unit-specs.md:217`), and `inputs.seo.h1` from the same row at Step 5c (:221, :780). Fixing the source row fixes the writer.
- O2 Seo-planning parses ia.md rows (`parseIaRows` already captures the keyword column, `map-unit-types.ts:100-125`). Keeps prose parsing in a second phase and contradicts the #694 direction.
- O3 Carry keyword through the wireframe view (`_shared/scripts/read-wireframes.ts`, read 2026-11-19: it prints only the joined wireframe view). The wireframe stage does not own the keyword; borrowed-evidence routes would again inherit a sibling's value.
- Pick O1. Reason: one field, one owner (IA), two consumers already read that file. Cost: #707 leaf consumes F1 output, so it is blocked-by the #694 leaf (real output dependency, signposts 6a).
- The rest of #707 is locked exactly (forks/seed-decision-707.md items 0-6): separator rule, one guide rule, delete subroutine copies, remove the 60-char title failure in `test-verify/scripts/meta-plan-summary.js` and `meta-content-coverage.md`, one keyword-words check in `test-audit-technical-seo/scripts/check-seo-plan.ts` (which already parses `primary_keyword`, :18, read 2026-11-19). No fork there.

## Lock findings (fact, evidence, concrete consequence only)

- LF1 #696 lock + #707 lock item 2 interact: keyword cells include the place ("main keyword + location", seed-696), and the strict title formula is `[IA keyword words] - [City, ST] - [ending]` (seed-707 item 2). Built literally, a city-service title reads "Bed Bug Exterminator Buffalo - Buffalo, NY - ..." with the place twice, which item 2 also forbids ("written once, never twice"). The item 6 script check still passes it. Resolution without reopening either lock: the guide line states place words already inside the keyword satisfy the City, ST slot in expanded form. A must write that sentence into the #707 leaf, or models will produce the doubled place on every local commercial page.
- LF2 #697 lock says "when no single region covers every office, keep both". `market.yaml` allows 1..MAX_REGIONS names, not exactly 2 (`business-facts.ts:158-166`, read 2026-11-19), and `region_limit` can truncate the list (F3). "Both" is written for Buffalo's two candidates. Read it as "keep all candidates" in the leaf, or a 3-region market has no defined outcome.
- No other lock fails as written: #703 segment done-test and #707 dry run are executable offline; #704 acceptance is statable in check terms (F6 O1).

## Q: practitioner questions

- Q1 F2: an operator pin whose term contains "near me" (`keyword-research.ts:722-725` pins): does the pin beat the never-near-me rule for main keyword, or is the pin refused? Decide in the #696 leaf before code.
- Q2 F2/F4: `city_phrase: true` head terms already name the city (contracts Keyword Cells). Under one main keyword, does a city phrase that wins summed volume become the main keyword for all offices, naming one office's city site-wide? Exclude terms naming any office city from main-keyword candidates, or accept?
- Q3 F5: pest-in-town route `/<service>/<town>-ny` vs city-service route `/<service>/<office>-ny` collide when town = office city name. Buffalo has geo areas sharing office names in other markets. Which route wins, and does check-page-plan refuse the duplicate today (ROUTE checks, `ia-plan.ts` routeProblems)?
- Q4 F5: what stops the model inventing service×town pairs not in any record? Contracts Recorded Facts section covers contradiction, not invention. The leaf should require each geo-service row named under Handoff Notes Open with its record source, like geo pages today (`local-pages.md:49`).
- Q5 F1: national/ecommerce plans may omit `page_role` today (contracts Page Plan). Are `type`/`page_type`/`keyword` required in every scope (signposts 5a says one mechanism), including landing-page blueprints with no page plan role?
- Q6 F3: existing consumer `market.yaml` files (plain strings) break on upgrade under O1. Signposts 7a accepts fail-loud naming the rerun; name the exact error and the admin step that repairs the record in the leaf.
- Q7 F7: meta-mapping rows for pages whose plan `keyword` is `-` (noindex) already skip the item 6 check; do utility pages with a real keyword but non-commercial title (seed-707 item 3 loose form) also skip, or does every non-`-` keyword get word-checked against a loose title?

## R: pitfalls over the work's lifetime, and what removes each

- R1 Two sources for one fact during transition: tree columns and new plan fields can disagree after a targeted IA edit. Removed by check-page-plan comparing plan fields to tree row on every run (F1 O1), same pattern as ROLE_TYPE today (`ia-plan.ts:400-402`).
- R2 Adding a page family again in a year requires a new borrow branch. Removed by the contracts rule in F5 (own / borrow-named-page / facts-only per role) so the next family is a role row, not new check logic.
- R3 "Near me" returns through a different door: pins (Q1), record phrases, or a future term source. Removed by filtering at the single main-keyword pick (F2 O1), not at each consumer.
- R4 Region pick silently changes when volumes refresh: a rerun next year can swap the hub region and every `/<service>` keyword. Mitigated, not removed: phrases log names the picked regions and volumes (existing stdout copy step, `arch-research-keywords/subroutines/output/write-phrases.md:15-18`); the leaf adds the pick reason line.
- R5 O1 in F6 lets a future model merge home+city where no live URL justifies it, and the mistake survives to build. Removed only by F6 O3; until then the probe is the IA checkpoint plus a required Handoff Decisions line for any home+city route, stated in contracts.
- R6 Geo-service pages inherit sibling identity through borrowed reads if any consumer still keys on read query (the #707 bug class). Removed by F7 O1 plus F1 fields: borrow carries evidence only (signposts 2a), and plan-units borrow (F5) carries sections, never keyword/type.
- R7 Old fixtures and mid-run projects hold plans/phrases without the new fields. Removed as a class by strict-shape failure naming the script to rerun (signposts 7a); cost is one rerun per in-flight project, accepted there.
- R8 Keyword uniqueness across 50+ new geo-service cells: formula cells are unique by construction (service+area), but segment and hub cells are model-written. Existing `check-keyword-duplicates.ts` gate already covers this (`arch-create-ia/SKILL.md:341-344`, read 2026-11-19); no new check.

## Proof per leaf (cheapest test that catches the failure)

- #694 (F1): script. Hand fixture plan with wrong `type`/`page_type`/`keyword` vs tree row fails check-page-plan; consumers run on a plan whose ia.md tree columns are then scrambled and still classify/stem correctly (proves re-parsing deleted). Model-facing input changes (contracts, site-tree-diagram), so the ia-spine Buffalo IA recording (`.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/`, read 2026-11-19) is re-recorded by one real IA run under the leaf grant, never hand-patched (signposts 4a). Name it in the leaf.
- #697 (F3): script only. Run build-phrases on saved Buffalo volumes with a coverage-carrying fixture market record: Buffalo Niagara no longer refused, `market_regions` = covering pick at null volumes, and a synthetic no-full-cover fixture keeps all. No paid call (N2).
- #696 (F2+F4): script for phrases (regenerate fixture phrases.yaml by running the script on saved answers; assert no main keyword contains "near me" and one term per service across offices). Cell derivation: hand fixture IA/plan pair with a "near me buffalo" cell fails check-page-plan. Real model run: same IA re-record as #694 covers cell writing; do not pay twice if leaves land in order.
- #703a segment (locked): script only, exactly the locked done-test (local INDUSTRY row fails UNMAPPED_IA_PAGE, national passes, SERVICE segment maps to service-page). No model run.
- #703b geo-service (F5): script. Hand fixture: geo-service entry with borrowed office read passes check-page-plan (today exits 1 SERVICES_MISMATCH/READS_MISMATCH, INTAKE #703); entry with a foreign office's read fails. Plan-units probe: borrowed read is the city-service read, not a unit of its own. Model stage (local-pages planning from records) proven inside the same IA re-record as #694 if sequenced after it; otherwise its own single re-record, named in the leaf.
- #704 (F6): script only. Fixture: multi-office plan with home+city/buffalo on `/` passes; home+city on a non-root route and home+two cities still MERGE_REFUSED. No model run.
- #707 (F7): script for the item 6 check on a synthetic meta-mapping (wrong-place title fails, `-` rows skipped, Buffalo 126-row dry run already at 0 false faults per seed-707). P1 is model-facing text; if a seo-planning recording exists in fixtures it is re-recorded by one real run under the leaf grant. Title/H1 quality itself stays model judgment, no script proof attempted.

## Proposed leaves (blocked-by only where output is consumed)

- L1 `page-plan-carries-identity` (#694, F1): plan fields type/page_type/keyword (+ tree_parent if A assigns #711 production here), check vs tree, switch plan-units/page-planner/map-unit-types. Blocked-by: none.
- L2 `region-coverage-pick` (#697, F3): market record coverage, refusal removal, `market_regions` in phrases. Blocked-by: none.
- L3 `one-main-keyword` (#696, F2+F4): main keyword pick in phrases, homepage term split, keyword-cell rule + derivation. Blocked-by: L1 (cell derivation reads entry `keyword`), L2 (hub cell reads `market_regions`).
- L4 `segment-pages-are-service` (#703 segment, locked two edits). Blocked-by: none.
- L5 `service-in-geo-pages` (#703 geo, F5): new role, borrow in check + plan-units, local-pages planning step. Blocked-by: L3 (its keyword cell formula is the #696 geo-service case).
- L6 `multi-office-home` (#704, F6). Blocked-by: none.
- L7 `seo-targets-ia-keyword` (#707, F7 + locked title items). Blocked-by: L1 (P1 reads entry `keyword`).
- L3/L5/L7 file overlap with L1 (ia-plan.ts, contracts) is rebase work, not blocked-by (signposts 6a).
