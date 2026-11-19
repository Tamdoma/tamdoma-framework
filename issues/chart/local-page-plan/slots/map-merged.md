# Merged opening map, chart local-page-plan (A, 2026-11-19)

Inputs: slots/map-A.md, map-B.md, map-C.md, map-D.md plus map-D-rest.md (D's first write was cut mid-F5; the rest came from a completion brief). Tags name the slots whose own notes hold the point.

## Root causes

- RC1 Page identity (TYPE, pageType, keyword, tree parent) lives only in `ia.md` tree columns; `page-plan.yaml` has strict keys and none of it; `parseIaRows` is re-run by `plan-units.ts:28`, `map-unit-types.ts`, `ia-plan.ts`, `check-keyword-duplicates.ts`, `page-planner.md:85-86`, and drops the pageType column (A,B,C,D).
- RC2 One value serves two jobs: the per-office `head_term` / `pages[].queries` is the Google read query (evidence) and also the page keyword (target); seo-planning P1 takes the keyword back from the read (`meta-tag-generation.md:142`). #696 and #707 are the same defect (A,B,C,D).
- RC3 `entryProblems` derives `services`/`reads` only from page keys, one hard-coded borrow for `geo_area`; any family without a page key fails (#703), any second key on a route is a merge (#704) (B,D).
- RC4 Script picks need facts no record holds: region coverage, office live landing URL, requested service x town pairs (B,D).

## Lock findings (fact, evidence, consequence)

- LF1 #703 edit 1 as written refuses SECONDARY rows outside /privacy and /terms: `map-unit-types.ts` on the recorded e-commerce IA prints `UNMAPPED_IA_PAGE` for /shipping and /returns (B,C, run 2026-11-19). Removed by blocked-by on the handed-off writer-follows-spec leaf `status-pages-get-a-writer` (#718 edit 1 maps SECONDARY to custom-page) (B). Also `classify` needs `hasEcommerce`, which `checkPagePlan` has no input for (B F2, C Q6).
- LF2 #704 as written leaves Buffalo PARTIAL: 12 service routes hold `service/<s>` + `city/buffalo/<s>` (operator client-spec review 2026-11-18, Buffalo IA Decisions bullet 3), still MERGE_REFUSED (B F3; A verified the Buffalo Decisions text).
- LF3 #707 item 6 keyed on the meta-mapping `primary_keyword` passes the exact failure it targets (column holds the read query, title holds its words). Removed by taking the words from the plan entry `keyword` (B F4, C LF2).
- LF4 #697 recording the region via today's `homepage` rule makes `homepage.term` the region phrase, so city cells read "pest control western new york buffalo" and every `home` / `city/*` read query changes (stale reads). Removed by keeping `homepage.term` the bare main term and the region in its own field (B F5, C LF3, D F2).
- LF5 #697 "keep both" has no consumer shape (one URL, one keyword) and market.yaml allows 1-3 regions (B F6, C Q2, D LF2).
- LF6 #696 cell "main keyword + city" plus #707 item 2 `[keyword] - [City, ST] - [ending]` gives the place twice, which item 2 forbids; item 6 still passes it. Removed by a guide sentence: place words inside the keyword fill the City, ST slot (D LF1).
- LF7 #707 item 4 misses other 60-character sites: `on-page-elements-guide.md:19-24,31`, `meta-content-coverage.md:90,112` (`META_TITLE_OVERCAP`) and their tests (C LF2).
- LF8 #703 lock line refs come from release 33ddfafc; at HEAD `ia-plan.ts:39` imports `parseIaRows` only (A,C). Buildable.

## Forks

K1 Page identity record (#694, #707 path, #711 tree_parent)
- Fields on every entry: `type`, `page_type` (CUSTOM | SECONDARY | template TYPE) (A,C,D) or `template` lower-case (B); `keyword` (`-` noindex) (A,B,C,D); `tree_parent` produced here for place-pages #711 (A,B,C Q1,D). Name after tree columns, not `template_type`, which wireframe code already uses for TYPE (D).
- Writer: a script stamps the fields from the tree, the check recomputes with the same function, the model never copies (A,B); or the model writes them and `check-page-plan` compares to the tree (C,D).
- No Page Summary / Template Registry back in ia.md; registry chrome guidance is design scope (A,B,C,D).
- Consumers switch and delete row parsing in the same diff; `parseIaRows` keeps no importer outside arch-create-ia (B P6, C, D).

K2 Main keyword (#696)
- New `main_keyword` per service, the existing `hubHead` rule (provider terms by summed volume over office codes) minus terms holding "near me"; `head_term`, `pages[].queries`, `group-terms.md` untouched so reads stay valid (A,B,D); or one site-wide `head_term` plus removing "near me" from T1 (C). Reads cascade: changing read queries makes stages 3-8 stale (55 min Chrome reads, paid parsing batch) (A,B P1,D).
- Edge cases: single-office site still needs `main_keyword` (`hubHead` runs only when cityOffices > 1) (A); a pin holding "near me" (B P7, D Q1); a winning term naming one office city (D Q2); fixture "mosquito control" vs operator "mosquito exterminator" needs a pin (B).

K3 Keyword cells (#696, #707)
- `plan-pages.ts` prints each place-family cell (home, landing, `/<service>`, office service, geo, geo service), model copies (A,B,C); the check compares the cell to the formula (A,C,D) or no check, signposts 3a (B). Model keeps non-formula cells (about, contact, segment, hubs) under Keyword Ownership (B,C,D); segment `service` entries with no page keys are exempt from any formula check (D).
- Open: `/` cell on a multi-office site where `/` is no landing (B Q2, C Q3); hub cell when two regions are kept: first in record order (D) or one-line rule (C).

K4 Region (#697)
- Record decides: market.yaml order is the familiarity rank, a region covers every office unless written `{name, offices}`, script ranks coverage, then volume, then record order (B,D, A close); or the model judges coverage and familiarity inside `group-terms` and records it in groups.yaml (C).
- Office-city refusal removed for a covering region (A,B,C,D); `region_limit` applied after the coverage filter (D); result `market_regions` list (C,D) or `homepage.region` (B).
- Volume for un-refused region phrases: no saved answer in the fixture; decide order without required volume or reuse the saved Buffalo answer (B P2); no paid call (N2).
- Buffalo's live market.yaml now lists only "Buffalo Metro Area"; leaves must not hard-code Western New York (A,B,D).

K5 New page families (#703 open part, #704)
- Service-in-geo: model plans them only when a record asks (A,B,D; C adds an opt-in `facts/services.yaml` field); role `geo_service` (A,B,D) or `service_area_combo` (C); TYPE SERVICE-AREA-COMBO (all); `office`, `area`, one service, `parent` = office landing; reads borrowed from that office's `city/<city>/<service>` read; facts-only when that has no read (all). Borrow written as a `borrows: <route>` field the stamp writes (B) or derived by the check (C,D). `plan-units.ts` needs the matching borrow (B,C,D); `verify-section-traceability.ts:166` local-area case (C). Each row named in Handoff Notes with its record (D Q4). Route collision town = office city (D Q3).
- #704: accept `home` + one `city/*` on `/` for any office count, the decision stays the model's from records (A,B,D); or a GBP `landing_url` field from the business-info website (C). Pass the entry so the exception applies only on `/` (D). Plus LF2's service merges (B).

K6 Recordings and proof
- Script outputs (plan.yaml, phrases.yaml, stamped plan) are regenerated by running the scripts (signposts 4a). Model stages whose instructions change: stage 4 IA (contracts Keyword Cells, geo-service planning) and stage 7 seo-planning (#707 P1 and title rule). One re-record leaf after the rule leaves (B L9), or each leaf re-records (C,D).
- Host risk: the permission classifier denied a paid capture launch at charting on writer-follows-spec; a leaf naming a paid capture needs that proof before handoff (A, C).

## Proposed leaves (union)

page-plan identity (#694, + tree_parent), market region (#697), main keyword + cells (#696; blocked by region and identity), segment SERVICE (#703 lock; blocked by status-pages-get-a-writer), geo-service pages (#703 open; blocked by identity, main keyword), multi-office home (#704), seo keyword from plan (#707 items 6-7; blocked by identity), title-tag rule (#707 items 0-5) split out (B), re-record IA and seo-planning (B L9).

## Where slots differ

K1 writer (script stamp: A,B; model + compare: C,D). K2 near-me location (main_keyword: A,B,D; head_term + T1: C). K3 check or not (check: A,C,D; none: B). K4 record vs model (record: A,B,D; model: C). K5 #704 source (structural: A,B,D; GBP field: C). K6 one re-record leaf (B) vs per leaf (C,D).
