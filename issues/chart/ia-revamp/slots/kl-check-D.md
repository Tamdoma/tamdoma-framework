# K and L check: slot D

2026-11-15. No paid call, no browser call, no `.env` opened.

## Part 1

- K-a agree, four gaps.
  1. The ideas call already returns `search_volume` per keyword at the same location (Q2). Keep `search-volume` only for exact phrases the ideas call did not return.
  2. One request can return "up to 20,000 keyword suggestions". A script must cut the list by a settings number before the model groups it (S5: scripts count).
  3. The "names the service" fence now lives in this skill, since it runs the smart model. A term that fits no record service is logged and never becomes a page (S1).
  4. Framework parts to name: routes `default`, `national-brand`, `ecommerce`, a `targeted/apply-change` subroutine, and the phase in all three blueprints (S12, S13).
- K-b agree. Gap: the phrase file must already carry each phrase's place name, so the place lookup and `uule` build move to the keyword skill's script.
- L-a defect, see Q1.
- L-b defect. It mixes two things: the place the read uses and the area word the page holds. The read place must have a place-name entry. The area word must not be another office's city, or two pages hold one phrase. Keep them as two fields (S5 fill: keyword cell and `serp.location`).
- L-c agree. Known cost: a town page exists because its competitors differ from the parent's, and it then borrows the parent's section data. Put the town limit in the settings file.

## Part 2

### Q1. Homepage region

- 1.1 Good idea when the region is a name people use. "Western New York" is the established name. (Wikipedia, Western New York; UB Regional Institute, The Regional Name Game). No source shows "northwest new york" in use.
- 1.2 So the region is picked by volume. The script asks `search-volume` for "<business-type term> <region>" over the candidate names in the records. Highest reported volume wins.
- 1.3 All null: the cell holds the bare business-type term. No other page holds it, since hubs hold service terms.
- 1.4 Multi-state: "<term> in <state1> and <state2>" is a phrase no one types (my reasoning). Use 1.3. The title can still name both states.
- 1.5 One rule covers one-state and multi-state clients: smallest named region containing every office that has reported volume, otherwise the bare term.
- 1.6 Cost of competing: none while the region differs from every office city. Guard: the region must not contain an office city name.
- 1.7 No Google read for the homepage in this case, since it is not expected to rank.

### Q2. Endpoint

- 2.1 Pick `keywords_data/google_ads/keywords_for_keywords/live`. Up to 20 seed keywords per request. It accepts `location_name`, with the documented example "London,England,United Kingdom". It returns `search_volume` per keyword.
- 2.2 Cost: "Your account will be charged for each request". The pricing page lists $0.09 per live Google Ads task, the same as P17. One request per office covers up to 20 services. Limit: 12 requests per minute.
- 2.3 Labs `keyword_ideas` takes 200 seeds and a `limit` up to 1000, but its examples are country-level and the page does not state a finer level. It does not fit "each office area" until proven.
- 2.4 Pattern: `integrations/dataforseo/commands/business-info.ts`, one `runPaidBatch` call with `command`, `endpoint` and `allowedFields`, registered like the other commands.
- 2.5 Unverified: whether a small town's `location_name` returns local volume or falls back to a wider area.

## Sources

- https://docs.dataforseo.com/v3/keywords_data-google_ads-keywords_for_keywords-live/
- https://docs.dataforseo.com/v3/dataforseo_labs-google-keyword_ideas-live/
- https://dataforseo.com/pricing/keywords-data/google-ads
- https://en.wikipedia.org/wiki/Western_New_York
- https://regional-institute.buffalo.edu/wp-content/uploads/sites/155/2020/11/The-Regional-Name-Game-Policy-Brief.pdf
