# Provider source

## Question
Q2 Where do the real providers come from: operator-supplied list at network setup, or automated lookup through an external places API at planning time?

### Carries
Q1 (third-party-identity.md): real providers, client ranked first.

## Findings
(A 2026-09-22, better-than-training) Framework has no places or maps integration; the only external lookup client is `_shared/libraries/ahrefs-client`. `satellite-network-config.schema.json:86-100` `client` carries name, industry, source, primary_site, target_offer and no competitor list. Google Places Text Search (New), https://developers.google.com/maps/documentation/places/web-service/text-search, read 2026-09-22: returns `displayName`, `formattedAddress`, `websiteUri`, `rating`, `userRatingCount` for a query like "hvac contractor in Phoenix AZ", API key in `X-Goog-Api-Key`, max 60 results, "not guaranteed to be consistent for identical requests", use subject to Places policies and attribution. Consequence: an automated lookup breaks the sitemap generator's byte-determinism (`generate-sitemap.ts:81`) unless the lookup result is frozen into an artifact once and the planner reads that artifact.

## Taken
Q2 (2026-09-22), operator verbatim: "agent does web search". An agent skill with web search gathers the real providers and their data; the result is frozen into a network artifact the planner reads. Foreclosed: Places API client (A), hand-written list (B). Open: what each provider record must carry and whether the operator approves the frozen file before planning (see review-markup.md Q5 to Q7).

## Taken
Q2 "agent does web search"; Q6 "6b"; Q7 "7a" (2026-09-22): an agent skill with web search writes the frozen provider file; planning runs straight from that file with no operator approval step (operator accepted that a wrong competitor or number goes live unseen); every record carries name, website, city, Google rating and review count as observed, and for every fact used in ranking or prose the source URL and fetched date; a fact without a source cannot appear on a page. Foreclosed: Places API client, hand-written list, approval gate, name-and-website-only records.

## Leaf review merge (2026-09-22)
B's D7 to D13 accepted: the dossier gains `active` with an inactive shape, one `Geography` per review-site `target_city` with its own providers and ranking, `Sourced<T>` per printed field, membership and permutation invariants, an `operator_ranking` with direction whose derived order must still place the client strictly first, and a deterministic `build-providers.ts` boundary over an agent-written observations file (search replay of free-form extraction is not claimed byte-deterministic). provider-dossier owns the wrapper's `00-network/` resolution rule.
