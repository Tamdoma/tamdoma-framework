# Page selection: merged notes, 2026-11-15

Sources: slots/page-selection-{A,B,C,D}.md and slots/page-selection-addendum-{A,B,C,D}.md. P22 is void. Tags name the slots that wrote the line.

## Diagnosis of P22
Not ranking movement: the same query returned nearly the same pages 3-9 minutes apart (A,B,C,D). P22 was a bad answer (A,C). D: two answer families (on-topic, `se_results_count` 106-119; degraded, 51-83) that requests land in at random, independent of `resolve_goto_urls`; P24 pairs that mix families are void too (D). B: cause not established, location strings differ across runs.

## New evidence after the addenda (A, 2026-11-15; peers have not seen it)
- P25: each saved answer's `check_url` opened in a real Chrome showing "Buffalo, NY". "mouse exterminator buffalo ny" vs "rat exterminator buffalo ny": 8 of 8 organic hosts shared in the browser. DataForSEO's answers share 0-3 of 8 hosts with the browser for those phrases. Map packs match.
- P26: "pest control buffalo ny": DataForSEO vs browser 1 of 8 hosts.
- Advanced Web Ranking (Iulia Lacriceanu, 2026-09-18, updated 2026-11-06): Google serves "poisoned" SERPs to queries it classifies as automated. Ads and packs look normal, organic does not match query or location. Widespread mid-September to October 2026. AWR fix: rendered pages, per-SERP coherence check against the query and the last clean answer, re-query thin pages, more IPs. Normal tracker-vs-browser gaps are a few positions.
- Reading: the DataForSEO organic answers measured so far do not show what a searcher in Buffalo sees. Every overlap count from them is unreliable until a source passes the browser comparison.

## Q1. Services
- Page by default for every service the client offers. Overlap can merge, null volume alone never removes a page (A,B,C,D).
- Phrase form "<service> <office city> <state>" from the office coordinates, because bare phrases return other cities (A,B,C,D).
- Merge evidence: shared organic pages by full URL, position weighted. About 3 shared is a starting reference, not a gate (A,B,C,D; operator's starting idea). Strong top evidence: same number 1 business page plus one more shared (C); 2 shared both in the top 3 of both (D); top-3 agreement weighs most (A,B). Middle band goes to the model, which records why (A,C,D); B: no number decides, judgment over all evidence.
- Directories, social and aggregators: excluded from the merge count and reported beside it (C, a site-type judgment); excluded when a page appears for more than half of the client's phrases, no site list (D); reported separately, judged by relevance (B).
- Local pack: not counted, shown as local-intent context (B,C,D). Whitespark: dedicated service page is local organic factor 1, pack factor 24 (C,D).
- Results compared: top 7 (C, Keyword Insights); all organic in depth 10 (B,D).
- Thin or generic SERP: inconclusive, demotes nothing (C: fewer than 3 business results in top 7; D: mostly generic pages, model decides; B: weak evidence, try a better phrase).
- Owner of a merged page: higher-volume phrase, the other joins its keyword cell after " / " (A,D) or becomes a section (A,C).
- Numbers live as named defaults in one data YAML with sources (D: `test-audit-technical-seo/scripts/rank-pagespeed.ts` with `data/cwv-thresholds.yaml`).

## Q2. Geo and location-service pages
- Same test, reversed default: no page unless the town SERP is shown distinct from the office city's on a conclusive SERP (C,D). B: same evidence plus real local content; different competitor names alone do not prove distinct intent.
- Towns come from the records' served areas (C,D). GBP landing pages stay under the locations decision (B).
- Location-service page needs reported volume and a SERP distinct from its town page (D) or town-specific pages ranking (C).
- Google doorway-abuse policy cited (B,C,D).

## Q3. Mechanism
- New thin `search-volume` command on `keywords_data/google_ads/search_volume/live`, built like `business-info.ts` with `runPaidBatch` (A,B,C,D). One task per office area, $0.09 (P17).
- Existing `serp` command with `resolve_goto_urls: true` (A,B,C,D). Standard queue dropped (C,D).
- Counting script under `arch-create-ia/scripts/`, patterned on `check-keyword-duplicates.ts` (A,C,D); B: an extension of the script-and-gate pattern (`verify-section-traceability.ts`, `runGate`). Script counts, model decides (A,B,C,D, S5).
- Where the calls run: main session in `info-gathering` (C) vs a new IA subroutine before `mapping/plb-locations`, because the phrases do not exist during info-gathering (D) vs IA mapping steps PLB-2/PLB-3 (A,B).
- Trust check: one free `check_url` browser comparison (A,B,C,D); plus a repeat read that must agree, with a different `tag` (D) or one rerun into a fresh folder, 6 of 8 domains (C).
- Time: about 50 s per SERP; 12 phrases about 10 minutes (D), belongs to ia-speed.

## Where slots differ
1. Directory handling: site-type exclusion (C) vs data-driven frequency exclusion (D) vs report and judge (B).
2. Top 7 (C) vs depth 10 (B,D).
3. Call step: info-gathering (C) vs IA subroutine (D) vs IA mapping steps (A,B).
4. Hard bands in a data YAML (D) vs no number decides (B).

## Open questions
- Which SERP source shows what a local searcher sees (P25, P26, AWR)?
- Which office decides service pages for a multi-office client (D)? Which office owns a geo page when areas overlap (C)?
- Spend cap source for an IA run (D, N3). Refresh after launch (C,D). National and e-commerce reuse with bare phrases (C).
