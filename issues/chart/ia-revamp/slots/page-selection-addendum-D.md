# Addendum: page-selection, slot D

2026-11-15. No paid call, no `.env` opened. `R` = `/home/ivan/Work/infra/tamdoma/framework/.claude`, `I` = `/home/ivan/Work/infra/tamdoma/framework/integrations/dataforseo`. Tiers: T1 run proof, T2 inspected file or fetched page, T3 unfetched summary or inference.

## 1. Diagnosis of P22

A's diagnosis is half right. It was not ranking movement: "mouse exterminator buffalo ny" returned the same 7 of 8 pages in three runs between 08:00 and 08:09. It was also not one bad response fixed by `resolve_goto_urls`. The raw files show two families of answer for the same kind of query, and each request lands in one of them:

- Family A, on topic: service and brand pages, `se_results_count` 106-119.
- Family B, degraded: MapQuest listings, `pestcontrolbuffalo.net.mc`, batchgeo, a HomeAdvisor birds-and-bats page, `se_results_count` 51-83.

The field does not decide the family. P24 with the field on still returned family B for rat, rodent exterminator, ant and carpenter ant. P22 with the field off returned family A for rat and bed bug. Rat flipped A to B, mice and rodent control flipped B to A, and carpenter ant shares 0 pages between its two runs. So the P24 overlap counts are void too wherever a pair mixes families. Which family a real searcher sees is unproven. (T2, raw files in `serp-city/out`, `serp-resolve/out`, `serp-city2/out`.)

## 2. What makes two SERPs one page

Evidence:
- E1 Shared results. Tools merge at 3-4 shared URLs or about 40%. 0-1 shared means separate pages. 2 is weak. (T2 Keyword Insights docs, undated, fetched 2026-11-15, https://docs.keywordinsights.ai/learning-center/the-features/keyword-clustering/. T3 search summaries of Nightwatch and others, 2026-11-15.) The operator's "three pages" sits inside this range.
- E2 Position. Ahrefs gives a 0-100 similarity score with a judgment band in the middle and no cutoff (T2 Joshua Hardwick, 2023-10-31, https://ahrefs.com/blog/keyword-clustering/). One practitioner method weights order as well as overlap and merges at 40% (T3 Search Engine Journal tutorial, unfetched, https://www.searchenginejournal.com/automate-search-intent-clustering). No source publishes the weights.
- E3 How many results. Keyword Insights compares the top 7 because Google no longer shows 10 links (T2, same page). Our answers hold 7-9 organic results.
- E4 Local pack. Practitioners rank the two result types on different factors: a dedicated service page is factor 1 for local organic and factor 24 for the pack (T2 Whitespark, Darren Shaw, 2025-11-06, https://whitespark.ca/local-search-ranking-factors/). The pack lists businesses, so it says nothing about pages.
- E5 Directories, social posts, aggregators. I found no practitioner rule (T3, two searches 2026-11-15). Tools match by exact URL only.
- E6 Low-volume phrase with a generic answer. No source. The raw files show it: the same generic pest-control pages fill several unrelated phrases.

Rule I would defend:
- RU1 Compare all organic results in depth 10, by resolved URL.
- RU2 A page counts as evidence only if it is specific to the pair. A page that appears for more than half of the client's phrases is generic and is not counted. This handles directories and aggregators from the data, with no site list.
- RU3 `same`: 3 or more specific pages shared, or 2 shared with both in the top 3 of both SERPs. `review`: 2 shared. `distinct`: 0-1.
- RU4 The local pack is not counted.
- RU5 A phrase whose answer is mostly generic pages has no SERP of its own. The script marks it and the model decides. The default stays "page", per the operator.

Geo and location-service pages: same count, different pair. A town phrase is compared with the office-city phrase for the same service, and a location-service phrase with its town's geo page. RU2 runs across that service's town phrases, so city-wide directories drop out.

Conditions that flip the advice:
- High-volume or national queries with 10 clean results: raise `same` to 4.
- The trust check in section 3 fails: no rule may rest on this source.
- Family B turns out to be what searchers see: RU2 removes most of each answer, and volume must carry the decision.

## 3. Showing the measurement is trustworthy

Smallest check, free: take one phrase that flipped ("rat exterminator buffalo ny"), open its `check_url` from the saved answer in a real browser, and see which family the top 8 match. One look settles which family is real.

Standing check: read each phrase twice and accept the answer only when the two runs agree on most hosts. The second read can leave `resolve_goto_urls` off, because the breadcrumb host is enough to detect a family flip and that read is fast. A phrase that never agrees stops under S3.

## 4. Revised picks

- Q1 changes. The bands become RU1-RU5. My earlier "rodents does not cover mice" rested on P22 and is withdrawn. The numbers stay named defaults in one data YAML with their sources (S5. `R/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`, `rankPagespeed`, with `data/cwv-thresholds.yaml`).
- Q2 unchanged, with RU2 applied per service across towns.
- Q3 changes in two places:
  - M1 passed (P23, P24): the existing `serp` command returns real URLs with `resolve_goto_urls: true`, about 50 seconds each. The standard queue fallback is dropped.
  - Each phrase is read twice. The repeat uses a different `tag`, because `tag` is part of the fingerprint (`I/shared.ts`, `fingerprintTask`). The script refuses a phrase whose two answers disagree. Cost doubles to about $0.004 per phrase. Pattern: same script, same blocking step.
- Time is now the main cost: 12 phrases at 50 seconds each is about 10 minutes. This belongs to the ia-speed fork.
