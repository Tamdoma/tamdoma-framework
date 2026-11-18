# Page selection: blind notes, slot C

Cluster phrases by measured SERP overlap; services inherit their phrase cluster; volume demotes only with overlap; taxonomy never merges. P22 warns: "mouse exterminator" vs "rodent control" in Buffalo share 0 of top 3 and 1 of 8, so the operator's example pair stays two pages.

## Q1. Which services get their own page

**Pick.** Default: every service in the records gets a page. Work on phrases, not services: candidate phrases per office area from service names, old-site pages, variants. One city-phrase SERP per phrase ("<phrase> <office city> <ST>") from the office coordinates. A script counts shared results per pair. Phrases sharing at least 3 of the top results form one cluster, one page, target keyword = the cluster's highest-volume phrase. A service loses its page only if its phrases cluster into another service's page, or its bare phrase has no reported volume in the office area and it clusters into a related page (2a shape). No volume alone never demotes (P17: null = not reported; city phrases read 10-30/null for real services). Volume is read on the bare phrase per office area. Operator exceptions override both ways. The 3 threshold is a named default under S5: scripts count, model decides, operator sees the cluster table at page-plan review. Cost: ~$0.002 per SERP task plus $0.09 volume per office area, and more pages to write than a taxonomy cleanup (Buffalo keeps rodent, mice, rat pages).

**Rejected.** Taxonomy merging: contradicted by P22. Hard volume floor: town-level Ads buckets make any floor meaningless. Model grouping phrases by eye: unverifiable, replaces the measurement. Overlap on bare phrases with a localized search: P18-P20 prove localized organic stays non-local, so it measures national intent, not this market.

**Evidence.** `operator` 2026-11-15: Carries quotes, including search from the client's actual location. `better-than-training` 2026-11-15: P17 (bare bed bug 390, rodent control 260 in Buffalo area; city phrases 10-30/null), P22 (mouse/mice 2 of top3, 5/8; mouse/rodent 0 and 1/8; rat/rodent 0/8). `practitioner`: Hardwick, Ahrefs, "How To Do Keyword Clustering the Easy Way", 2023-10-31, ahrefs.com/blog/keyword-clustering — same ranked pages means same intent, one page. `practitioner`: Liam Vi, "SERP Overlap Keyword Clustering", 2026-09-16, liamvi.com/blog/serp-overlap-keyword-clustering — across 666 pairs most share zero URLs; four of six guides use 3 shared results as the merge point; the number is convention, not law, hence a default not a gate.

**Pitfalls.** Directories (Yelp, MapQuest in P22) inflate overlap between unrelated services: the script counts after the model marks directory domains, exclusions recorded in its output (same page-type classification as serp-wireframing result filtering). Breadcrumb identity can split one page (P22 limits): identity is domain plus path from resolved URLs, breadcrumb fallback only (Q3). Pairs at 2 shared flip day to day: reported as borderline in the table, settled by operator exception, never silently.

**Unasked.** Who generates and caps the candidate variant list? Each variant is a paid task and can manufacture a cluster. Does a merged-away service keep a `serp` entry on its host page for S2 scrape purposes?

## Q2. Geo and location-service pages

**Pick.** Same test, per office. A geo page needs all three: records say the town is actually served (fixture: `locations/<slug>/geo-areas.md`), the service passed Q1 in this office area, and "<head phrase> <town>" returns a materially different local set from "<head phrase> <office city>" (under the same 3-shared default). Same pages answering both towns means one page, town named as served area. A SERVICE-LOCATION page (PLB-5 keyword "[service] [city]") additionally needs town-specific pages ranking, not the same root service pages winning every town phrasing; if root pages win everywhere, combos are not built. This replaces PLB-3's "Ask" with measurement. Cost: one task per tested (service, town) pair, so test only record-listed towns and Q1 survivors.

**Rejected.** Combos for every served town: Google's doorway abuse policy names pages "targeted at specific regions or cities that funnel users to one page". Town volume screening: town Ads volume is near-always null (P17 pattern). Population or distance bands: neither predicts a distinct SERP.

**Evidence.** `better-than-training`: Google spam policies, Doorway abuse, read 2026-11-15, developers.google.com/search/docs/essentials/spam-policies#doorways. `practitioner`: Nielsen, Sterling Sky, "How do you pick locations that need Service Area Pages?", 2024-06-24, sterlingsky.ca/pick-locations-for-service-area-pages — real demand, can deliver, never unserved areas. `practitioner`: Nielsen, 2023-01-20, sterlingsky.ca/service-area-pages-duplicate-content — similar town pages rank because they target different geographic searches; distinctness of search is the deciding fact. `better-than-training`: P22 (city phrase makes organic local), P18 (Canadian results for Niagara Falls NY under bare localization).

**Pitfalls.** Town-name collisions (Niagara Falls NY vs ON): state in the phrase plus office coordinates, P22 form. Merged towns still need both names in served-area copy: the merge decision records both in the IA log. Aspirational served-area lists: a client fact under S1; IA decides page versus mention, never trims the list by SERP.

**Unasked.** When two offices' served towns overlap, which office owns the geo page? Does an SAB base town get SERVICE-LOCATION pages by default while a PLB office city does not?

## Q3. Calls, step, output, check

**Pick.** Both call sets run in the main session during `info-gathering` (business-facts taken pattern: `doctor` first, project `.env`), saved once, IA consumes files.

1. Volume: one new command for `keywords_data/google_ads/search_volume/live`, built as `integrations/dataforseo/commands/business-info.ts` (`ALLOWED_FIELDS` + `runPaidBatch`, registered in `index.ts`, `config.yaml`, README). One task per office area, all bare phrases, `location_code` from the free `locations` command. $0.09 per area (P17).
2. SERPs: existing `serp` command unchanged. Tasks: city-phrase keyword, `location_coordinate` at the office (from the saved `business-info` answer), depth 10, `resolve_goto_urls: true`, already in `ALLOWED_FIELDS` in `commands/serp.ts`. Fingerprint reuse (README, Paid commands) makes reruns $0.

Counting: one new script under `arch-create-ia/scripts/` patterned on `check-keyword-duplicates.ts` (pure exported function, exit 0/1/2). It reads saved SERP and volume answers, counts shared domain-plus-path per pair after recorded exclusions, prints the cluster table (head phrase, volume, members, shared counts, borderline pairs). IA uses it at `kit/process-local.md` PLB-2 and PLB-3, assigns head phrases at PLB-5, records the table in the execution log Decisions (`arch-create-ia/SKILL.md`, Final Step). The head phrase becomes tree keyword and page-plan `serp.query`, so existing gates verify it: keyword duplicate check and the page-plan check. No new gate.

Named proof not run: one `serp` task "<service> buffalo ny" with `resolve_goto_urls: true` from the Buffalo office coordinates, ~$0.002. It decides URL identity versus breadcrumb identity in the script. The pick survives either answer.

**Rejected.** Standard queue for goto resolution: P21 works ($0.0006, 40 s) but needs a two-call async command shape `runPaidBatch` lacks. Maps SERP command: measures the pack, not the pages being created. Calls inside IA dispatch: splits the cost record from the `info-gathering` reads already taken. Script-decided merges: violates S5.

**Evidence.** `better-than-training`, inspected 2026-11-15: `commands/serp.ts` (endpoint, `ALLOWED_FIELDS`), `commands/business-info.ts`, README Paid commands; `kit/process-local.md` PLB-2/3/5; `check-keyword-duplicates.ts` header; page-plan Taken checks; P17-P22.

**Pitfalls.** Coordinates are not a taken `facts/gbp-profiles.yaml` field: read them from the saved `business-info` raw answer when building tasks, store nothing new. Two offices in one metro share a `location_code`: dedupe volume tasks by code or pay $0.09 twice for identical data. Depth 10 returns 7-9 organics (P18): report shared counts against the smaller set, borderline pairs go to the operator.

**Unasked.** Who refreshes clusters post-launch as SERPs move? Does national/e-commerce reuse this with bare phrases, where P18's non-local results are the correct measurement?
