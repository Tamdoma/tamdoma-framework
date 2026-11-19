# Opening map, chart local-page-plan, slot A (written blind, 2026-11-19)

Sources read at framework HEAD 1b553644e: `arch-create-ia/scripts/ia-plan.ts` (ROLE_TYPES, PLAN_ENTRY_SHAPE, pageProblems `sharingAllowed`, entryProblems), `arch-create-ia/kit/contracts.md` (Template Type Registry, Keyword Cells, Page Plan), `write-content/scripts/map-unit-types.ts` (`parseIaRows`, `classify`, TYPE_RULES), `arch-research-keywords/scripts/keyword-research.ts` (`localPlan` regions, `localHeadTerm`, `buildPhrases` incl. `hubHead`), `group-terms.md` T1, `test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` P1, `_shared/libraries/wireframe/wireframe.ts` (`BASE_STEMS`, `resolveStem`), `arch-create-wireframe/scripts/plan-units.ts`, `.claude/hooks/tests/fixtures/ia-spine/README.md` and `stages.json`, Buffalo consumer `facts/market.yaml`, `facts/gbp-profiles.yaml`, `goals/homepage-buffalo-landing.md`; place-pages `forks/seed-decision-711.md`.

## Shared root cause

The tree row in `ia.md` is the only place a page's identity lives (TYPE, pageType, keyword, tree parent). `page-plan.yaml` is the machine contract but holds none of it. Every consumer re-derives identity on its own: `plan-units.ts` and `map-unit-types.ts` re-parse rows, seo-planning P1 takes the read query as the keyword, place-pages #711 needs `tree_parent`. Second root cause: one value, the per-office `head_term`, serves two jobs (the Google read query, which is evidence, and the page keyword, which is a target). #696, #707 and the "near me" keywords all come from that double use.

## Material forks

M1 Page identity on the plan (#694, #707, cross-chart #711). Which fields, and who writes them?
- 1a (pick) Each page-plan entry gains `type`, `page_type` (CUSTOM | SECONDARY | the template TYPE), `keyword`, and `tree_parent` (#711's lock names this field and check). The fields are copied from the tree. Consumers (`plan-units.ts`, `map-unit-types.ts`, `page-planner.md`, seo-planning P1, carry-wireframe-briefs) read the plan and delete their own row parsing in the same diff (signposts 2a). Cost: the IA output contract changes, so stage 4 recordings need new fields.
- 1b The model writes them and `check-page-plan` compares to the tree. Cost: a model copies 4 fields x 150 rows; any slip fails the check late; output contract change forces a paid IA re-record of 3 cases.
- 1c A script fills them into page-plan.yaml from the tree (one parse at the IA boundary). Cost: one new script step in the IA SKILL; the model never copies identity, so copy errors cannot exist; recordings replay by running the script on recorded `ia.md`.
- A's lean: 1c (removes the copy-error class; replay stays script-only). Open: whether the IA model must run it or check-page-plan's caller does.

M2 Page keyword vs read query (#696, #707). Where does the page keyword come from?
- 2a (pick) Reads keep the per-office `head_term` (evidence, unchanged, so stage 3 Chrome reads are not re-recorded). `phrases.yaml` gains one `main_term` per service across offices, built by the existing `hubHead` rule (summed volume over office codes) with any term holding the words "near me" removed (source: the #696 decision words). One shared function composes each page keyword: home = homepage term; office landing = homepage term + city; geo = homepage term + area; `/<service>` = main term + region; office service = main term + city; geo service = main term + area. That function is the one rule definition for the IA cell and its check.
- 2b Change `localHeadTerm` itself to drop near me and unify across offices. Cost: changes every read query, stale reads plan, Chrome re-record (55 min, CAPTCHA risk, operator's Chrome).
- Pitfall: `hubHead` only runs when `cityOffices.length > 1`; a single-office site still needs `main_term`.

M3 Region (#697). How are "covers every office" and "people know" decided?
- 3a Model choice recorded in the keyword plan with reason (coverage is geography the model knows; familiarity is a judgment per standing-design model-choice line). Cost: new model step in keyword research, stage 2 re-record.
- 3b (pick) Every `facts/market.yaml` region is a region the business serves; coverage is a record fact added per region (`covers: [office]`) by admin-add-business-records with a source; the script picks covering regions, then volume, then record order (records list the familiar name first). Cost: market.yaml shape change (records skill + check), existing projects fail loud until records are updated (signposts 7a).
- Both drop the office-city refusal for a covering region. Buffalo's live market.yaml now lists only "Buffalo Metro Area" ("never Western New York", client hero sheet), which contradicts the #697 report's own example; the leaf must not hard-code WNY.
- Region phrases for regions that were refused have no saved volume; the stage 2 Buffalo replay plan changes ("Buffalo Niagara" no longer refused) and needs one new search-volume task. N2 says no paid DataForSEO. A fork: re-record with one paid task, or a synthetic case.

M4 Service-in-geo pages (#703 open part). Who plans them, with what role, TYPE, keyword and borrowed read?
- 4a (pick) The IA plans them only when a business record asks (`goals/client-requested-pages.md`), TYPE `SERVICE-AREA-COMBO` (already in `map-unit-types.ts` TYPE_RULES and `wireframe.ts` BASE_STEMS.local), new page_role `geo_service` with `office`, `area`, `services: [service]`, reads borrowed from the office's `city/<city>/<service>` read (as `geo_area` borrows the home read), keyword = main term + area. check-page-plan computes the borrow like `homeReads`. No volume measurement (N2).
- 4b Keyword research writes `geo/<office>/<area>/<service>` page keys and measures them. Cost: paid volume tasks, phrases contract change.
- Question: tree parent of `/bed-bugs/amherst-ny` is `/bed-bugs` (contracts URL rule) while `parent` (lock link) is the office landing.

M5 #704: `sharingAllowed` accepts `home` + exactly one `city/*` on `/` for any office count. The "when" (live URL `/` or operator record) is the IA model's planning choice from records, already governed by contracts.md "Kept URLs" and Decisions; no new gate (signposts 3a). No fork beyond proof.

M6 #707: locked. Its keyword prerequisite is M1/M2 (`primary_keyword` = plan `keyword`). Open: none beyond proof; P1 reads the plan entry's `keyword` instead of `page_brief.evidence.read.query`.

## Practitioner questions

- Q1 Does any consumer besides seo-planning use `phrases.yaml` `pages[].queries` as a keyword (write-content, wireframes)? If so it moves to `keyword` too.
- Q2 Does a stage 6/7 replay assert equality with stage 4 recorded page-plan.yaml, so adding fields forces downstream re-records?
- Q3 `ROLE_TYPES.city_service` allows SERVICE; does any recording plan a city service on a SERVICE row? Narrowing roles could break replays.

## Pitfalls

- P1 Re-record cascade: a leaf that changes a model stage's instructions or output contract needs a fresh paid capture; the host's permission classifier denied a paid capture launch at charting (writer-follows-spec). Removed by putting identity and keyword rules in scripts (M1 1c, M2 2a) so model-facing text changes only where a decision requires it.
- P2 Two keyword rules drift (contracts.md prose vs script). Removed by one composing function that plan-pages prints and the check uses; contracts.md states the rule and points at it.
- P3 #703 lock line numbers (`ia-plan.ts:399-402`, "classify already imported at ia-plan.ts:39") come from release 33ddfafc; at HEAD line 39 imports `parseIaRows` only. Buildable; the leaf imports `classify`.
- P4 #694 "Template Registry" chrome guidance: the lock asks only for type in one place; layout guidance stays with design-create-compositions (Off route).
- P5 Mid-run projects (Buffalo) lack the new plan fields: consumers fail loud naming the IA script to rerun (signposts 7a).

## Proof per leaf

- page-plan identity: script replay on recorded `ia/buffalo|national|ecommerce/run/ia.md` (fields equal tree rows), plus one deliberate break (a row whose plan type differs). No model run under 1c.
- keyword composition: hand phrases fixtures (two offices, near-me top term, single office) through `buildPhrases` and the composer; stage 2 Buffalo replay must still pass or be re-recorded.
- region: hand market fixtures (covering region with office-city name; no covering region gives both; all-null volume still picks).
- segment SERVICE (#703 lock done test): local INDUSTRY row fails with UNMAPPED_IA_PAGE, national passes, local SERVICE maps to service-page. Script only.
- geo service: hand plan with `/bed-bugs/amherst-ny` passes check-page-plan with the borrowed read; a wrong read fails.
- #704: hand three-office plan with home + city/buffalo on `/` passes; home + two cities fails.
- #707: check-seo-plan keyword-words check on stage 7 recordings with plan keyword; seo-planning instruction change needs a stage 7 re-record (paid).

## Proposed leaves (one epic, one issue per report)

- page-plan-identity (#694): plan fields + consumers read them. Also delivers `tree_parent` for place-pages #711 (its child-links leaf blocked-by this one).
- one-main-keyword (#696): `main_term`, composer, IA keyword cells.
- covering-region (#697): region pick; feeds composer's region (blocked-by one-main-keyword only if the composer lives there).
- segment-pages-are-services (#703 lock).
- service-in-geo-pages (#703 open): blocked-by one-main-keyword (keyword) and page-plan-identity (type field).
- multi-office-home-landing (#704).
- seo-keyword-from-plan (#707): blocked-by page-plan-identity (`keyword`).
