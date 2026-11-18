# read-scope notes: slot D (blind)

2026-11-16. Read: the fork, the leaf brief, design (Standing design, Leaf architecture), readiness and report, page-selection (Findings, Taken, Final shape), signposts, the five downstream briefs, the live skill scripts and subroutines, the settings file and the Buffalo phrases fixture. Not read: other slots' notes, the retained partial recordings under `implementation/evidence/` (outside the permitted list).

Path short forms:
- `report` = `issues/open/ia-revamp/competition-read-skill/implementation/report.md`
- `lib` = `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` (worktree `competition-read-skill`)
- `settings` = `.claude/skills/arch-research-keywords/data/settings.yaml` (same worktree)
- `phrases` = `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml` (same worktree)
- `ps` = `issues/chart/ia-revamp/forks/page-selection.md`, `sp` = `issues/chart/ia-revamp/forks/signposts.md`
- Briefs by leaf name, for example `wireframe-evidence brief:10`.

Evidence tiers: operator, practitioner, better-than-training (repo proof or a dated outside measurement, vendor posts labelled), model-knowledge.

## Proposal in one view

Today's Buffalo plan is 60 reads and 120 loads: 13 reads at each of 3 office cities, 21 town reads, 2 pages each (`report:51` "planned 60 ... unread 3").

| Code | Part | Today | Slot D |
|---|---|---|---|
| D1 | Phrase per service | bare head term, `uule` + `pws=0` | same, one search, no second phrase |
| D2 | Page 2 | every read | the `home` read only |
| D3 | Service reads | 12 at each of 3 office cities | 10 per site by volume, at the main office city only |
| D4 | Unread services | own page, logged | same. No inference across services |
| D5 | Other-office city pages | own read | borrow the main-city read of the same service |
| D6 | Merge rule S3 | every office city's read | the main office city's reads decide for the site |
| D7 | Town reads | 21, 2 pages | 8 per site, page 1, plus 1 page-1 baseline per other office |
| D8 | Criterion 2 | two full runs back to back | one fresh run compared with a retained recording, 7 of top 8 on 8+ shared main-city reads |
| D9 | Pause | 30 s | 30 s, one run per Chrome per day |
| D10 | Routes | all | office and town cuts are local. The 10-read cap covers all three routes |

Buffalo under D1-D7: 2 + 10 + 8 + 2 = 22 loads, about 16 minutes. Locks reopened: signposts S9 (2b), S18 (11a), page-selection S3 fill and S9 fill. Locks kept: E10b, E19, S5, S7, S10, S21, N13.

## Q1. Which searches per service, and page 2

### Pick

D1. One search per read service: the keyword skill's head term at the office city through the place-name `uule` and `pws=0`. No "near me" or "<service> <city>" second search. Cost: 1 load per service.

D2. Page 2 only on the `home` read. Service and town reads take page 1. Cost: on service pages the punish rule returns `inconclusive`, which is an existing outcome (`wireframe-evidence brief:10`), so no topic is dropped as punished there.

Reasons for D1:
- The three phrase forms are three different result sets, so two forms per service give IA two competitor lists and no rule to join them (F1).
- The city-word form pulls city-wide pages. In P25 "mouse exterminator buffalo ny" and "rat exterminator buffalo ny" shared 7 of 8 pages, and those were general pages: a Yelp pest control list, the Orkin Buffalo page, an Ehrlich brands page (`ps:44`). Under the 3+ merge band that form would merge most service pairs. The bare form at the place returned bed bug pages in P29 read 5 (`ps:65`).
- The local intent the operator wants is already enforced. A city read whose footer names another place is saved failed (`lib:303`).
- A "near me" term already becomes the head term when it has the most volume: bees at Buffalo is "bee exterminator near me", 70 (`phrases:136-137`).
- The operator rejected a city-word-only search one day earlier: "We can't be searching just for that. We need to move over to that specific location" (`ps:60`).

Reasons for D2:
- Page 2 has one named use: dropping a GBP-locked section from the GBP landing page when the topic sits on positions 11-20 and not on 1-10 (`sp:24`). The merge rule and the town rule compare top results only (`ps:74`, `ps:78`).
- The punish rule needs 5 usable real competitors on each side (`wireframe-evidence brief:10`). Page 2 has about 10 results before directories and failed parses are removed. Most page-2 loads would end as `inconclusive` anyway (model-knowledge, checkable, see QD5).
- All three CAPTCHAs came on a `start=10` load (`report:51`, `report:82`, `report:131`). Half of all loads were page 2, so chance alone gives this 1 time in 8. It is a hint, not proof.

### Rejected

- O1 two modifier searches per service (operator): doubles the loads and gives two lists (F1).
- O2 "<service> <city>" in place of the bare term: over-merges (P25), reopens E10b and S5, and that form has 10-30 or no reported volume (`ps:31`).
- O3 "near me" in place of the bare term: sources disagree on whether it differs from the bare term (F1 40% similar, F3 "roughly the same"). It resolves through the same place as the bare term, so it adds nothing the `uule` does not.
- O4 page 2 on every read (today): 20 extra loads on the slot D Buffalo set for a rule that mostly returns `inconclusive`.
- O5 no page 2 at all: removes the only data for the lock-drop rule the operator asked for (`sp:21`).

### Evidence

- F1 better-than-training (vendor research): Rob Bucci, STAT, SearchLove London, October 2018 (date inferred from the slides). Organic similarity: "in [city]" vs bare 19%, "near me" vs bare 40%, "near me" vs "in [city]" 32%. Two zip codes, New York and Portland. https://www.slideshare.net/slideshow/searchlove-london-2018-rob-bucci-how-distance-and-intent-shape-a-local-pack/119746392 (opened and checked by D).
- F2 practitioner: Colan Nielsen, Sterling Sky, 2020-12-14, 72 Toronto postal codes. "When the city modifier was added, Yelp appeared in the top three results 90% of the time", and 0% without it. https://www.sterlingsky.ca/proximity-google-organic/ (checked by D).
- F3 forum: Local Search Forum thread, 2021-07-08, "Near me and 'term only' are roughly the same in Organic". https://localsearchforum.com/threads/ranking-for-term-cityname-vs-term.57993/latest (not checked by D).
- F4 better-than-training (repo): P25 recount `ps:44`, P29 `ps:65`, P17 `ps:31`.
- F5 better-than-training (repo): the three block points and their page numbers, `report:51`, `report:82`, `report:131`.
- F6 better-than-training (vendor): SE Ranking, 2026-11-03, unrelated result blocks in scraped SERPs mostly began at position 9 or lower. https://seranking.com/blog/unrelated-google-results-research-study/ (not checked by D).
- No practitioner source says which phrase to use for picking competitors. No source measures whether `start=10` raises CAPTCHA risk.

### Pitfalls

- A bare head term can return guides and national pages, not local firms. Removed by the existing thin-read stop: the operator gives another query or a waiver (`sp:26`). "<head term> <city>" is the natural other query. That is the right place for the operator's modifier idea, at zero default loads.
- The read is only as good as the head term (QD2).
- F1 is from 2018 and two cities. Removed by not relying on its numbers, only on its direction, which P25 and F2 share.

## Q2. How many services, who picks, per office or per site

### Pick

D3. 10 service reads per site, in volume order by script (the S9 mechanism), read at the main office city only. That is the place hub pages already use (`lib:154`, `lib:159`). Cost: 10 loads. On Buffalo the list is bed bugs 390, cockroaches 260, rodents 260, ants 170, mice 90, bees 70, mosquitoes 70, wasps 70, rats 50, fleas 30. Flies and ticks (10 each) stay unread.

The operator's check uses three existing points:
- The plan lines are logged before the first search (`city-reads.md:16`).
- Every merge shows at the one build stop at the end of IA (`sp:73`).
- To add reads, the operator raises the limit and starts the `targeted` route, which plans again and keeps saved reads (`resume-reads.md:17-23`, `plan-reads.ts:19-22`).

Settings: replace `service_search_limit_per_office` 50 and `town_search_limit_per_office` 25 (`settings:15-20`) with `service_reads_per_site` 10 and `town_reads_per_site` 8, counted in reads.

### Rejected

- O6 the keyword agent picks and the operator checks before the reads (operator): adds a model judgment and a second operator stop, against "one operator stop per real build" (`sp:73`). Volume order already gives a sound top 10 on Buffalo, with the mice, rats and rodents group and the bees and wasps pair inside it.
- O7 per-office limit (today, S9): plans grow with the office count while Google counts loads per browser. A 6-office client would plan 6 times the reads. Per site is the unit Google counts.
- O8 service reads at offices 2 and 3: 24 reads for places with almost no demand signal. 22 of the 24 Niagara Falls and Sanborn entries report volume 0-10, and 20 of 24 are `unknown_volume: true` (`phrases:416-1235`).
- O9 no cap (all 12 on Buffalo): 2 more loads here, but a 30-service client would plan 30. The cap is what bounds every client.

### Evidence

- Operator: cap of 10 (read-scope intake).
- Better-than-training (repo): volumes and head terms `phrases:6-1235`. Limit code `lib:198-201`. Unread reasons `lib:72`.
- Practitioner: Darren Shaw, Whitespark, Local Search Ranking Factors, 2025-11-06, "Dedicated Page for Each Service" ranked first for local organic. https://whitespark.ca/local-search-ranking-factors/ (not checked by D). It supports the default of one page per service whether read or not.

### Pitfalls

- The cap can split a close pair, one read and one unread. Then the pair cannot merge and is logged. Removed by the operator raising the limit for a rerun. On Buffalo no close pair is split.
- Ties at the cut are settled by read id (`lib:196`). Good enough. Bucketed Ads volumes make finer order meaningless.

## Q3. What unread services get

### Pick

D4. Existing paths only.
- IA: an unread service keeps its own page, no merge, and is listed unread (`ps:80`). A merge is a claim about one pair. It needs both reads.
- Wireframe sections: the stem list comes from the pooled cards of read pages on the same template (`wireframe-skill-revamp brief:9`). The page brief is facts-only (`wireframe-skill-revamp brief:8`, "absent read"). This is the similarity inference the operator wants, done at the level where it is true. What all service pages share (process, price, FAQ, reviews, area) is pooled. What is specific to bed bugs comes from the client's facts.

D5. A city service page at another office borrows the main-city read of the same service and keeps that read's real query and place label. Town pages already borrow the parent read this way (`ia-skill-revamp brief:8`). Cost: 0 loads and 0 extra `content-parsing` calls, since URLs are fetched once per read (`wireframe-evidence brief:7`). This gives 20 Buffalo pages an evidence brief (10 read services at 2 other offices). Zero-change alternative: those pages get facts-only briefs.

D6. S3 changes from "every office city's read" to "the main office city's reads decide for the whole site". One decision per pair for the site stays. Reason: with offices 2 and 3 unread, the present rule could never merge. Under the present rule a thin Sanborn read would also block every merge on the site.

### Rejected

- O10 statistical or similarity inference across services, for example bed bugs from cockroaches (operator): 10 reads are too few for any statistic. No source measures whether one service's competitor set predicts another's. The part that differs between two services is the part a read exists to find. It is also a new mechanism, against "framework patterns only" (read-scope Carries, last line) and against "stops rather than guesses" (`sp:32`).
- O11 infer merges for unread pairs from read pairs: a wrong merge deletes a page with no evidence. A wrong keep costs one extra page the operator can see at the stop.
- O12 keep S3 as locked and read every office: 24 more reads.

### Evidence

- Better-than-training (repo): P25 shows the merge signal exists in the main city (`ps:44`).
- Model-knowledge: whether Google treats two queries as one topic depends on the query pair far more than on the city. Not measured here.
- No outside source for or against cross-service inference.

### Pitfalls

- Two offices in different metros (for example 100 miles apart) have different competitors. D5 would lend the wrong city's pages. Removed by the operator reading that office through the `targeted` route. The borrowed read keeps its place label, so the page never claims a read it did not get.
- D6 lets one city decide. Removed by the S19 stop, where every merge and its reason is shown (`sp:73`).

## Q4. Town reads and the second and third offices

### Pick

D7. Keep the S7 rule. Read page 1 only. 8 town reads per site, in `geo-areas.md` order with the offices taking turns, plus one page-1 read of the home term at each other office city as the comparison base (`lib:164`). Cost on Buffalo: 8 + 2 = 10 loads. A town with no read gets no town page and is listed unread. More towns: the operator raises the limit and runs `targeted` on another day.

Service reads at offices 2 and 3 are dropped (D3, D5).

### Rejected

- O13 keep all town reads: 24 towns and 2 bases are 26 loads at page 1 alone, more than one safe sitting.
- O14 drop town reads: S7 is the operator's rule for town pages (E19, `ps:62`). `ia-skill-revamp` criterion 3 needs one recorded Buffalo town case (`ia-skill-revamp brief:22`), and criterion 2 here needs one town footer (`competition-read-skill brief:20`).
- O15 page 2 on town reads (today): the town rule never uses it.

### Evidence

- Practitioner: Darren Shaw, Whitespark, 2024-10-22, "Create landing pages for a maximum of the most important 10-15 city names you want to rank." https://whitespark.ca/blog/rank-in-cities-with-no-physical-address/ (checked by D).
- Practitioner: Elizabeth Rule, Sterling Sky, 2024-01-09, on a page for every city: "Typically, no, but it depends." (already in `ps:36`).
- Better-than-training (vendor research): F1 deck, two zip codes in one city share about 80% of organic results. Near suburbs will mostly fail the 0-1 shared bar.
- No source compares organic results for towns 5-20 miles apart.

### Pitfalls

- `geo-areas.md` is alphabetical in the fixture, so the first reads are Alden, Amherst and Cheektowaga. Record order is the read order (`lib:177`, `lib:197`). Removed by the operator listing towns by priority in the record.
- Kaisertown is a Buffalo neighbourhood. Its read may fail the footer check and cost one load.
- The cap of 8 is a guess. Removed by QD5 check 2, which costs no loads.

## Q5. Criterion 2 and pacing

### Pick

D8. Keep "7 of the top 8". Drop "back to back in one sitting" and the full-set pair. New text: two recorded runs share at least 7 of the top 8 results on every main-city read present in both, with at least 8 such reads, plus one town read whose footer names the town.
- Run 1 is one fresh run at the new size, 22 loads. It becomes the committed fixture.
- Run 2 is a retained recording. Attempt 3 saved all 13 Buffalo city reads (`report:82`). Attempt 7 saved 13 reads before the first town, which by plan order are the same 13 (`report:131`, D's inference). Same read form, five hours apart.
- Cost: no loads beyond run 1.
- Why this is the right property: S21 lets one build mix reads from different sittings (`sp:75`). Stability across sittings is what the merge rule depends on. Same-sitting stability is the weaker claim.
- If the comparison fails, that is a finding about Google, not a test defect. The second run is then a fresh page-1 rerun of the main-city reads (11 loads) on a later day.

D9. Keep the 30 s pause (N13). 22 loads at about 43 s each is about 16 minutes (`settings:21-23`). Plan one run per Chrome per day. The readiness bound "100 service and 50 town searches per office per run" (`readiness.yaml:36`) becomes "at most 30 loads per run".

### Rejected

- O16 keep the pair at the smaller set: 44 loads in one sitting, the first block point (`report:60`).
- O17 a longer or shorter pause: the block came at 44 loads at 3.4 a minute, 46 at 6.6 and 28 at 2 (`report:139`). The count matters, not the rate.
- O18 random pauses, typed searches or a second Chrome profile: these disguise the traffic. They do not reduce it. The stop line forbids workarounds (`readiness.yaml:37`).
- O19 drop the stability proof: the merge band rests on it.

### Evidence

- Better-than-training (repo): block points `report:60`, `report:90`, `report:139`. Earlier stability test, 7.56 of 8 on average and 7.92 minutes apart, on the older city-word form (`ps:48`).
- Google doc, undated: automated traffic includes "Use of software that sends searches to Google to find how a website or web page ranks on Google". "If a network you use, including VPN networks, seems to be sending automated traffic to Google Search, you might get the message." https://support.google.com/websearch/answer/86640?hl=en (checked by D).
- Better-than-training (vendor): Myles Anderson, BrightLocal, 2026-09-04, "More sensitive captcha triggers". https://www.brightlocal.com/blog/slow-reports-google-scraping-issues/ (not checked by D).
- Forum, 2020: a block "after approximately 30 Google searches". https://forum.webscraper.io/t/google-unusual-traffic/4508 (not checked by D). It matches the 28-46 seen here.
- No 2025-2026 source gives a count or says how long the flag lasts.

### Pitfalls

- The safe count is unknown. 22 sits under the lowest block seen (28), and that block came after 139 loads the same day. Removed only by S21: a block still ends the run cleanly and the rerun reads the rest.
- The retained recordings sit outside the fixture tree. Removed by committing the one used for the comparison beside the fixture.

## Q6. Local only, or national and e-commerce too

### Pick

D10. The office and town cuts (D5, D6, D7) and the page-2 cut (D2) are local only. The 10-read cap (D3) covers all three routes. Reason: Google counts loads per browser whatever the route. Today's limit lets a national run reach 25 reads and 50 loads (`lib:199`, `settings:15-17`), past the block point. Cost: none now. The two committed recordings plan 5 and 6 reads (`report:39`, `report:43`), under the cap, so they stay valid with no new run.

### Rejected

- O20 local only for everything (operator): leaves a 25-offering national site at 50 loads.
- O21 cut page 2 on national and e-commerce now: forces two re-records for a saving of 9 loads, and nobody has traced who uses page 2 there (QD4).

### Evidence

- Better-than-training (repo): national 10 loads, e-commerce 12 loads, no block (`report:39`, `report:43`, `reads/national/meta.json:56`, `reads/ecommerce/meta.json:56`).

### Pitfalls

- A national site with more than 10 offerings gets unread offerings. They keep their own pages (S9) and facts-only briefs, the same as local.

## Q7. Loads, minutes and what changes

| Run on Buffalo | Loads | Minutes at 30 s |
|---|---|---|
| Today | 120 | about 86 |
| Slot D (home 2, services 10, towns 8, bases 2) | 22 | about 16 |
| Slot D without towns | 12 | about 9 |
| Operator's idea, one city (10 services, 2 phrases, page 1) | 20 | about 14 |

Changes by leaf:

- C1 competition-read-skill
  - What bullet 3 (`brief:8`): page 2 on the `home` read only. Limits become 10 service reads and 8 town reads per site.
  - Criterion 2 (`brief:20`): D8 text.
  - Criteria 1, 3, 4, 5, 6, 7 keep their text. The national and e-commerce recordings stay.
  - Plan code: `needsOf` and the limits in `lib:153-209`. Settings keys `settings:15-20`. Skill description and Purpose ("pages 1 and 2 for every page's head term").
  - Readiness grants[1] bound (`readiness.yaml:36`): at most 30 loads per run.
- C2 keyword-research-skill
  - Settings bullet (`brief:11`): the two renamed limits. The competition leaf already edits this file (`report:100`), so it can carry the change.
- C3 ia-skill-revamp
  - What (`brief:8`): merge when the main office city's reads meet the band. Other-office city pages borrow the main-city read of the same service. An unread service keeps its page and is listed.
  - Criterion 1 (`brief:20`): "in every office city read" becomes "in the main office city reads".
  - Criterion 3 (`brief:22`): text stays. The recorded town case comes from the 8 town reads.
- C4 ia-page-detail-drop
  - What and criterion 1a (`brief:5`, `brief:16`): "every saved position 1-20" becomes "every saved position". Page-1 reads save 1-10.
- C5 wireframe-evidence
  - Criterion 1 (`brief:22`): "12 service reads" becomes the 10 service reads and the home read.
  - Criterion 6a (`brief:28`): the Buffalo scope is the pages of those reads, the pages that borrow them, and every page with no read.
  - Counts rule (`brief:10`): no text change. A read with no page 2 gives `inconclusive`.
- C6 wireframe-skill-revamp
  - What (`brief:8`): a page that borrows a read gets its brief from that read. Unread pages are covered by "absent read". No criterion text changes.

## Questions the fork does not ask

- QD1 The GBP landing pages have no read. Each Buffalo office's GBP website is its `/locations/<office>/` page (`buffalo/offices.yaml:6`, `:13`, `:20`). The phrases file maps reads to 1 home, 36 city, 12 service and 24 town pages and to no location page (`phrases:1360-1579`). GBP locks live on those location pages, so the punish rule has no page-2 data for them whatever this fork decides. If they should be read, the two base reads in D7 become 2-page reads and Buffalo's own location page shares the home read: 2 more loads, 24 in total.
- QD2 Head-term quality. Buffalo head terms include "mosquito mosquito control" (`phrases:290`), "pest control for rats" and "wasp nest disposal". Each costs a load and steers a page. Does the keyword leaf need a check on the picked term before any read?
- QD3 Main office. The plan takes `offices[0]` as the main place (`lib:154`). Is that the highest-volume office by rule, or record order?
- QD4 Who uses page 2 on national and e-commerce pages, which have no GBP locks?
- QD5 Three free checks on the recordings already saved from attempts 2, 3 and 7 (`report:52`, `report:82`, `report:131`), with no Google load:
  1. Stability: top-8 overlap on the 13 Buffalo city reads between attempts 3 and 7. This answers D8 today.
  2. Towns: shared top-10 pages between each saved town read and the Buffalo "pest control" read in attempt 3. This shows how often S7 can say yes and sets the town cap.
  3. Page 2: how many of positions 11-20 are firms and not directories, by host. This tests the "5 usable" claim behind D2.
- QD6 Cut paths. The page script cuts every path at 80 characters (`serp-js.ts:5`). The design says the saved URL stays fetchable (`design.md:155`). A longer path is saved cut, so `content-parsing` would fetch a wrong URL, and two pages can collapse into one. Owner: this leaf, before wireframe-evidence records.
