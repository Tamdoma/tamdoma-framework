# read-scope round 3 consult: slot D

2026-11-16. Read: fork sections Consult round 2 and Operator round 3. Checked on disk, with no paid call and no Google load:
- the keyword skill's steps, commands and settings (`arch-research-keywords`)
- the three saved `keyword-ideas-*.json` answers and the saved Ads location list in the fixture
- the local facts method and its check script (`write-research-voc`)
- the Buffalo `geo-areas.md` records and the town entries in `phrases.yaml`

Short forms: `KR` = `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`. `ps` = `forks/page-selection.md`. `ads-list` = `.claude/hooks/tests/fixtures/ia-spine/recordings/locations-ads-us.json`.

## Picks in one view

| Code | Point | Pick |
|---|---|---|
| R1b | No provider-seeking term in a group | The script adds "<service phrase> <office city>" to every service group and asks its volume in the existing search-volume call. It counts as provider-seeking. So no group can lack one, and it wins elsewhere only on volume. |
| R6 | Geo-area ranking | Rank by the volume of the site's main term at each geo area's own Ads location code. A page needs volume above the Ads floor and local facts. At most 10 per site. No population step. |

Cost of both on Buffalo: 27 search-volume tasks, about $2.43 once. Reruns reuse saved answers at $0.

## R1b. No provider-seeking term in a service group

### Pick

- B1 Who builds the phrase: the script, from records. For each service and office it builds "<service phrase> <office city>", for example "mosquito control buffalo". The service phrase is the owner's own phrase from the business records. The script already builds the homepage region phrase the same way (`KR:380`).
- B2 Why the script and not the model: the grouping rule says "Add no term and no key" (`group-terms.md:22`). Ads ideas will not supply the phrase either. The three saved answers hold 3,726 terms each and none contains a city word.
- B3 How volume is checked: the phrases go into the existing search-volume call, one task per office Ads code. That step already asks for record phrases missing from the idea rows (`KR:488`). No new command and no change to the step order.
- B4 How it is picked: the city phrase counts as provider-seeking by construction. The round 2 rule then runs unchanged: highest volume among provider-seeking terms. On a tie the bare term wins, so the city phrase is never forced.
- B5 Every candidate null or 10: a group with no model-marked term has only the city phrase left, so the city phrase is read whatever its volume. The log names the service and says the volume is unknown.
- B6 Read and page target: the same term. The read types "<service phrase> <office city>" at the office's own place. The page's keyword cell is that same string. The IA must not add the city a second time. The script already has a word check for this (`hasWord`, `KR:371`).
- B7 Backstop: the existing thin-read stop, unchanged.

"Another variation that's the same": near-me terms already arrive in the Ads ideas when they have volume, and the model marks them. The city phrase is the only one that has to be built.

Cost: one more task per office code, $0.09 each. Buffalo: $0.27. The $1.00 cap per call covers 11 offices.

### Rejected

- O1 Build the city phrase only for groups with no marked term: it needs a second volume call after the grouping pass. That changes the step order to save at most $0.27.
- O2 The model writes variants such as "mosquito exterminator": it breaks "Add no term". If that phrase had volume, the Ads ideas would already hold it.
- O3 Read the top unmarked term and flag it: the saved reads show what that returns. "mosquito mosquito control" gave 0 local firms in 7 results.
- O4 Skip the service: the operator said no.
- O5 Ask volume at the state code instead of the office code: the other terms in the group are measured at the office code, so the numbers would not compare.

### Evidence

- Operator: "don't skip it, try to find the best most commerical option. For example service + city, or another variation that's the same" (round 3). "I like the idea of service + city, but I wouldn't force it" (round 2).
- Repo: `group-terms.md:21-25`, `KR:371`, `KR:380`, `KR:488-489`, `KR:540-545`. Cost $0.09 per task in all four saved answers. Cap `settings.yaml:12-13`, checked per call (`integrations/dataforseo/shared.ts:410`).
- Repo: my count of city words in the fixture `answers/keyword-ideas-*.json`: 0 of 3,726 at each of the three office codes.
- Repo: "<service> buffalo ny" came back 10-30 or empty (`ps:31`).
- Practitioner: Colan Nielsen, Sterling Sky, 2020-12-14: with the city word, Yelp was in the top three 90% of the time. https://www.sterlingsky.ca/proximity-google-organic/
- Model-knowledge: that a city-word search returns local firms for a service with no provider term. No saved read used a city word.

### Pitfalls

- City-word searches pull general city pages (`ps:44`). Two services both read by city phrase can look like one service to the merge rule. The door should decide if a merge needs at least one bare-term read in the pair.
- Most city phrases will come back null or 10. That is expected. They win only when nothing else is marked.
- Two spellings exist: "buffalo" and "buffalo ny". Both can go in the same task at no cost. The script keeps the one with more volume, and the form without the state on a tie.
- A service phrase that already holds the city would get it twice. The same word check removes that.
- The head-term rule lets the record phrase win within one Ads bucket (`KR:542`). That should apply only when the record phrase is marked.

## R6. Geo-area pages

### Pick

- G1 Ranking number: the monthly volume of the site's main term ("pest control" on Buffalo) at the geo area's own Ads location code. It counts searches made by people in that area, which is what "the biggest ones" means for this business.
- G2 Where it runs: the keyword skill. Each geo area gets its Ads code from the same saved Ads list the offices use (`KR:264`). The existing search-volume command gets one task per geo-area code. The number is written on the town entry in `phrases.yaml`.
- G3 Page rule, applied by the IA in this order:
  1. The area has an Ads code, and its Ads type is not Neighborhood.
  2. Its volume is above the Ads floor, so 20 or more.
  3. `facts/local.md` holds at least one entry for it (no `NO_AREA_FACTS` line).
  4. Highest volume first, at most 10 per site. A tie goes to the order in `geo-areas.md`.
- G4 No Ads code, or volume 10 or null: no page. The area is still named on its office's location page and office service pages. The writer rule already covers every row (`extract-unit-specs.md:731-733`).
- G5 Neighbourhoods inside the office city: no page, mention only. The Ads list already tells them apart. Kaisertown has type Neighborhood. North Buffalo has no code and is already logged as unresolved.
- G6 Town-specific facts stay required. The facts pass researches every row anyway, because location pages name every area. So the facts for unpicked areas are not wasted.
- G7 Demographics: do not build it. No step collects population today. Local facts are free text that a script cannot rank by. Above the floor, volume already orders the areas by size. At the floor no page is wanted.

What the saved Ads list shows for Buffalo: all 24 resolved areas have an Ads code. 23 are type City or Municipality and 1 is Neighborhood.

Cost: 24 tasks at $0.09, about $2.16 once per site. The cap of $1.00 per call stops the run at task 12, so `max_cost_usd_per_call` must rise to 3.00. The unused `town_search_limit_per_office` setting becomes the page limit, 10 per site.

What I expect on Buffalo (model-knowledge, from town sizes and Buffalo's 720): areas under roughly 8,000 people sit at the floor. About 15 of 24 land above it, led by Amherst, Cheektowaga, Tonawanda, Hamburg, West Seneca and Lancaster. The cap of 10 then makes the cut.

### Rejected

- O6 "pest control <town>" phrases in one task at the state code ($0.09): those phrases return null or 10. "pest control western new york" returned null at the state code.
- O7 Population from the census: it is a new step with a new source, it covers the US only, and it gives the same order as volume above the floor.
- O8 Population as a local fact: the facts file holds word-for-word text, and reading a number out of it is fragile.
- O9 Volume summed over all service terms per area: at small places the sum counts how many terms report 10, not demand (round 2, R2).
- O10 No floor, always fill 10: a page for a place Ads cannot measure is the near-copy page the operator's uniqueness rule is against.
- O11 A cap per office: three offices would allow 30 pages. Practitioner advice is 10-15 for the whole business.

### Evidence

- Operator: "we need to do the search volume for them or even do some demographic analysis to do the biggest ones. The focused location service pages and location pages will have them mentioned, too" (round 3).
- Repo: `ads-list`, checked for all 25 names. Towns today match the SERP list only and carry no Ads code or volume (`KR:336`, `KR:591`).
- Repo: fact kinds are history, landmark, neighbourhood, community, geography and market. None is population, and no fixture holds one (`write-research-voc/libraries/local-facts.md` Facts file format, `scripts/check-local-facts.ts`).
- Repo: Sanborn's largest service term reports 10 (round 2, R2). Niagara Falls' largest reports 40.
- Practitioner: Darren Shaw, Whitespark, 2024-10-22: "Create landing pages for a maximum of the most important 10-15 city names you want to rank." https://whitespark.ca/blog/rank-in-cities-with-no-physical-address/
- Model-knowledge: town populations and the expected count above the floor. Not measured.

### Pitfalls

- Ads areas overlap. Williamsville, Getzville and East Amherst lie inside or beside Amherst. All four can score, and the pages would cover the same people. The script cannot see this, because every area's parent in the Ads list is the state. The operator's record decides.
- Ads volume comes in steps (10, 20, 30, 40, 50, 70, 90). Ties near the cut are likely. Record order breaks them, so the operator should list areas by priority.
- A client whose areas all sit at the floor gets no geo-area pages. I think that is right, but it is the operator's call.
- The check passes a place with one fact. The door may want a minimum. Fixtures show 4-6 entries per place.
- This is a paid call. It needs a grant line and a recorded answer in the fixture.
- An area's own code measures people searching from there. It misses people elsewhere who type the town name. For a home service that is the smaller group.
