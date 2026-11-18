# KL check and questions: slot C

## Part 1. Final-shape check

1. **K-a defect (gap):** "groups terms into one cluster per service page" lets an implementer merge two services semantically at grouping, bypassing the E9 overlap test that alone may merge services (S3). The line must say clusters are seeded per record service, grouping only assigns terms to services, and merging happens only through S3 on cluster head reads.
2. **K-b agree.**
3. **L-a defect as a keyword target, agree as copy:** a keyword cell must name a query the page answers (contracts Keyword Ownership). "<main service> in <state1> and <state2>" is typed by nobody, and region phrases measure near-null. Region goes in title, H1 and copy; the cell holds the bare main service term. Point 7.
4. **L-b defect (contradiction):** a hidden-address office "targeting the nearest metro city" collides where another office sits in that metro. Sanborn targeting Buffalo gives "pest control Buffalo" two owners, which the duplicate check refuses. Split the line: the **read** happens at the nearest resident-known bigger place; **target phrases** stay the office's own town forms; the metro phrase belongs only to the metro office. Also name a home for the confirmed read place (a `read_place` field in `gbp-profiles.yaml`).
5. **L-c agree**, noting town reads still spend the operator's browser goodwill; the separate town limit belongs in the same settings file.

## Part 2

### Q1. Regional homepage phrase

6. People search the region name residents actually use, and it is rarely the geographic compound. This client's region is **Western New York** (WNY) — the established name for the Buffalo-Niagara region (en.wikipedia.org/wiki/Western_New_York, read 2026-11-15; the fixture's own competitors brand "WNY", e.g. Rodent Stop of WNY in saved reads). "Northwest New York" is not the resident name for it. The elegant rule: the operator supplies 1-3 candidate region names per client, the keyword skill reads their Ads volume with the service attached, highest reported wins, operator confirms (the L5 resident-known test). Never let IA invent a region name.
7. Cost of homepage-vs-office competition is low and mostly internal: the region phrase is a distinct string from every "<service> <city>", the office pages carry GBP proximity and city content, and even when the homepage outranks an office page the visitor lands one click from it (the operator already accepts the homepage will not rank). Most elegant form, one state: keyword cell "<main service>" bare, title/H1 carry "<main service> in <region>". Multi-state: same cell, copy lists the states; never a keyword cell built from a state list. This keeps one real query per page and the region wording the operator wants.

### Q2. DataForSEO endpoint for K-a

8. **Pick `keywords_data/google_ads/keywords_for_keywords/live`** (docs read 2026-11-15, https://docs.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live.md). It is the Google Ads source: same volume definition and same location list (metro codes such as Buffalo 1022764) as the planned `search-volume` command, so seeds, ideas and volumes share one location system per office area. Up to 20 seeds per task, suggestions returned with volume per idea; docs example cost $0.075 per task, Ads live capped at 12 requests/min. Roughly $0.08-0.09 per office area, P17's order.
9. The Labs endpoints (`keyword_ideas`, 200 seeds, category-based; `related_keywords`; `keyword_suggestions`) use a different location list (`dataforseo_labs/locations_and_languages`, country-level examples), not the Ads metro granularity the volume rule uses. Mixing Labs ideas with Ads volumes joins two datasets by string. Labs is a fallback only where Ads returns nothing.
10. Pattern: a sibling thin command like `business-info.ts` (`ALLOWED_FIELDS` plus `runPaidBatch`, registered in `index.ts`, `config.yaml`, README). Since ideas return volume per term, `search-volume` runs second, only for seed terms the ideas response omits; fingerprint reuse stops repeat spend.
