# read-scope round 2 consult: slot D

2026-11-16. Read: fork sections Findings, Operator round 1, Operator round 2. Checked on disk, with no paid call and no Google load:
- the 13 Buffalo city reads saved by attempt 3 (`implementation/evidence/buffalo-attempt-3-captcha/run/reads/`)
- the three saved `keyword-ideas-*.json` answers and `groups.yaml` under the fixture `phrases/buffalo/`
- the load counts in `report.md`
- the local facts method in `.claude/skills/write-research-voc/libraries/local-facts.md`

Path short forms as in `read-scope-D.md` (`report`, `lib`, `settings`, `phrases`, `ps`, `sp`).

## Picks in one view

| Code | Point | Pick |
|---|---|---|
| R1 | Read phrase | The keyword model marks the terms that name hiring a provider. The script takes the highest-volume marked term. The same term is the read phrase and the page's target. Not the Labs intent label. |
| R2 | Grouped volume | Count each close-variant cluster once. It changes the order, not the top 10, on Buffalo. |
| R3 | Rest between offices | 5 minutes is not enough. 60 minutes. A rest of about 42 minutes held once. |
| R4 | Town pages | A listed town gets a page when the local facts record holds facts for it, up to 10 per site. No town reads. |

Two corrections to the fork facts sit under R3. The third block came at load 47-48 of its sitting, not 28. And a rest shorter than hours was tried: about 42 minutes, followed by 42 loads with no block.

## R1. Picking the read phrase

### Pick

The keyword skill's model already reads every term to assign it to an offering (`keyword-research-skill brief:8`). It adds one mark per term: does this term name hiring a provider for this offering as a whole. The script then takes the highest-volume marked term as the head term.

- The read phrase and the page's target phrase are the same term. A page built from one result page and aimed at another has no evidence behind its target. A term whose results are guides is also a poor target for a service page.
- "Service + city" stays as it is: the city comes from the read place, and the page's keyword cell is already "<term> <city>" (`ps:76`). The city word stays out of the search because it pulls general city pages (`ps:44`).
- No marked term in a group: the service is not read. It keeps its page and takes the unread path already decided (3a, 3c). The log names it. The operator can add an alias in `facts/services.yaml` (`ps:73`) to give it a candidate.
- Cost: no new command, no paid call, one more field in `groups.yaml`, one re-record of the keyword run.

What the saved reads show:

| Head term read | Top results | Marked under this rule |
|---|---|---|
| bed bug, cockroach, flea, fly, tick exterminator | local firms and local lists | yes |
| bee exterminator near me | local firms | yes |
| mouse pest control | local firms | yes |
| rodent control | 6 of 8 local, 2 product or blog | borderline |
| wasp nest disposal | 3 of 8 local, the rest how-to | no |
| pest control for rats | 3 of 9 local, the rest county, state, DIY | no |
| carpenter ant control | 0 of 6 local | no |
| mosquito mosquito control | 0 of 7 local | no |

Every term that names the provider worked. The four that failed name a pest plus a method or an object. Each failed group holds a provider term to switch to: "ant exterminator" 90, "rat exterminator" 20, "wasp exterminator" 30, "mosquito exterminator near me" 40.

### Judging the door's proposal (Labs `search_intent`)

I expect it to fail on the cases we already know.

- J1 The label has no "local" class. The operator's need is local commercial (round 1). "best backyard mosquito control" is commercial in that scheme and returns product lists.
- J2 It reads the words, not Google's results. Two of the four bad terms read as commercial: "pest control for rats" and "carpenter ant control". Advertisers pay for both (CPC 12.43 and 39.14 in the saved Buffalo answer). Google still shows guides for them. So I also checked whether saved bid data could do the job. It cannot: "ant exterminator" has competition index 17 and "carpenter ant control" 37.
- J3 It needs a new command, a recording and a grant line. The model mark needs none.
- J4 No location field is not the problem. The missing class is.

If the door still runs the paid test, set the pass bar first: in each of the 12 Buffalo groups, the highest-volume term labelled commercial or transactional must not be one of the four known-bad terms. My prediction is that "carpenter ant control" and "pest control for rats" come back commercial, and the test fails.

### Rejected

- O1 Labs intent label: J1-J3.
- O2 CPC or competition index from the saved answers: does not separate good from bad (J2).
- O3 Force "<service> <city>": the operator would not force it, those terms have 10-30 or no volume (`ps:31`), and the city word pulls general pages (`ps:44`).
- O4 No filter, rely on the thin-read stop: 4 of 12 Buffalo head terms failed. That is 4 wasted reads and 4 operator stops per office.
- O5 A fixed word list ("exterminator", "company"): it fits pest control only.
- O6 When no term is marked, read the top term anyway: it spends 2 loads on a result page already expected to be guides.

### Evidence

- Repo: attempt 3 reads listed above. Saved Ads fields `cpc` and `competition_index` in the fixture `answers/keyword-ideas-*.json`. Door's label counts in the fork (Operator round 1 facts).
- Operator: "most search volume that mostly presents commercial intent ... service + city, but I wouldn't force it" (round 2).
- Practitioner: Colan Nielsen, Sterling Sky, 2020-12-14: with the city word, Yelp was in the top three 90% of the time, and 0% without. https://www.sterlingsky.ca/proximity-google-organic/
- Model-knowledge: what the Labs label returns for these terms. Not called.

### Pitfalls

- A subtype can out-volume the service's own term: "yellow jacket exterminator" 70 against "wasp exterminator" 30. Removed by the wording of the mark: the offering as a whole.
- The mark is a model judgment with no measured accuracy. Removed by the first real run: the four switched terms get read, and the thin-read stop stays as the backstop.
- The backstop is loose. A read is thin below 3 real competitors (`settings:29`). "pest control for rats" has 3 local firm results and would pass. The door may want that number looked at.
- Close variants tie on volume ("bed bug exterminator" and "bed bug pest control", both 390). The script needs one fixed tie rule.

## R2. Grouped volume

### Pick

Count each close-variant cluster once. A cluster is the set of terms in one group that share the same volume, the same 12-month series and the same bid numbers in the Ads answer. It is a script change over data already saved. Cost: $0.

Does it matter? On Buffalo it changes the order and not the top 10.

| Buffalo | Sum | Once per cluster | Ratio |
|---|---|---|---|
| bed bugs | 4980 | 1630 | 3.1 |
| rodents | 2080 | 980 | 2.1 |
| cockroaches | 1150 | 400 | 2.9 |
| bees | 1010 | 500 | 2.0 |
| ants | 1000 | 660 | 1.5 |
| fleas | 240 | 50 | 4.8 |

- Cockroaches fall from 3rd to 5th. Rats and mosquitoes swap.
- Flies and ticks are the two left out at all three offices under both counts.
- The inflation is uneven (1.5 to 4.8 times), so on a client with 20 services it can move the cut. That is why the fix is worth its few lines.

A second distortion the fix does not remove: at Sanborn the largest term in every group reports 10, the Ads floor. The sum there is 10 times the number of phrasings, not demand. Bees rank 2nd at Niagara Falls and Sanborn because that group holds 61 terms. I would accept this and say so in the log. It affects read order at small offices only.

### Rejected

- O7 Keep the plain sum: bed bugs count one 390 nine times.
- O8 Use the largest single term: it throws away the grouping the operator asked for.
- O9 A separate rule for floor offices (use the site-wide order): more logic for a case that does not change the Buffalo cut.

### Evidence

- Repo: computed from the fixture `answers/keyword-ideas-*.json` and `run/groups.yaml` for location codes 1022764, 1023197 and 1023340. Nine bed bug terms share volume 390, CPC 28.29 and index 52.
- Operator: "Search volume needs to be figured out (all keywords grouped) per office/location" (round 2).
- Model-knowledge: Google Ads reports one number for close variants. The identical rows in the answer fit that.

### Pitfalls

- Two unrelated terms can share every number by chance and be counted once. Rare, and it only lowers a sum slightly.
- Today the plan orders reads by the head term's volume (`lib:188-194`). It needs the group number in `phrases.yaml`.

## R3. Rest between office sittings

### Pick

5 minutes is not enough. Use 60 minutes between office sittings. One office is 22 loads (home 2, 10 services at 2 pages), about 16 minutes. Three offices take about 2 h 50 min of elapsed time and 48 minutes of loads.

Two corrections to the fork facts:
- "Attempt 7 blocked at about 28 loads" leaves out the loads made just before it in the same sitting.
- "No data on rests shorter than hours" is wrong. The report holds a fourth sitting.

| Sitting | Loads | Span | Rest before it | End |
|---|---|---|---|---|
| 1, 23:27Z | 44 (`report:53`, `:64`) | about 13 min | none | block |
| 2, 03:29Z | 46 (`report:90`) | 7 min | 3 h 50 min | block |
| 3, 08:04Z | 47-48: check 1, attempt 5 4, attempt 6 14, attempt 7 28-29 (`report:99`, `:125`, `:128`, `:132`) | 38 min | about 4 h 30 min | block |
| 4, 09:24Z | 42: checks 3, attempt 8 5, attempt 9 31, attempt 10 3 (`report:150-152`, `:160-161`, `:180-182`, `:188`) | 35 min | at most 42 min after block 3 | no block, stopped by the operator's order |

What this shows:
- The block comes at 44-48 loads in one sitting. Three paces gave the same count.
- Short breaks do not reset the count. Sitting 1 had gaps under 2 minutes between four runs. Sitting 3 had a 33-second gap and a 10-minute gap, and its count held across 38 minutes.
- So two offices with a 5-minute rest reach 44 loads inside about 37 minutes. That is the block point.
- A rest of about 42 minutes was enough once: 42 more loads went through with no block (`report:171`).
- Rests of about 4 hours cleared the count twice.

Why 60 and not 45: the 42-minute rest is one observation with three other changes around it. The host rebooted at 09:28Z. The pause was 30 s. The report names the signed-in "Ivan profile" only from that point (`report:159`), so I cannot tell if the earlier sittings were signed in. 60 minutes leaves some margin over a single case.

When the pick is wrong:
- Rest too short: Google blocks near load 45, at the end of office 2 or the start of office 3. The run stops cleanly and saved reads stay (S21). The operator's own searches show a CAPTCHA for a while. The rerun reads the rest after a longer rest. Then fall back to 4 hours, which worked twice.
- Rest longer than needed: the build waits longer than it must. Nobody has to watch.

If the operator wants the minimum: 45 minutes is the observed value with no margin. Anything from 10 to 40 minutes is untested, and 10 minutes or less is contradicted.

### Rejected

- O10 5 minutes: a 10-minute gap did not reset the count.
- O11 Two offices per sitting: 44 loads is the first block point.
- O12 A shorter pause between loads: three paces gave the same count.
- O17 4 hours: it works, but a 42-minute rest already carried 42 loads, and 4 hours turns one build into a day.

### Evidence

- Repo: `report:53`, `:64`, `:83`, `:90`, `:99`, `:125`, `:128`, `:132`, `:139`, `:150-152`, `:159-161`, `:171`, `:180-182`, `:188`. The grant count went 91 to 139 across sitting 3 and 139 to 181 across sitting 4.
- No outside source gives a count or a reset time (my round 1 search).

### Pitfalls

- Every rest in the data followed a block. A rest after 22 unblocked loads is untested. It should be no worse, but that is model-knowledge.
- One Chrome on one day is a small sample. Removed over time if each run report keeps its load count and times.
- The limit may count something other than loads, for example page-2 loads. All three blocks fell on a page-2 load. The pick does not depend on which.

## R4. Town pages

### Pick

A town gets a page when both hold:
- it is a row in the office's `geo-areas.md`, taken in record order up to 10 per site
- the local facts record `facts/local.md` holds facts for it

No town reads. Sections come from the parent office's home read, as the operator said. The existing borrow rule keeps that read's real query and place label (`ia-skill-revamp brief:8`).

Why this fits "pages must be unique, look at the framework": the framework already researches outside facts for every `geo-areas.md` row before IA runs, and prints `NO_AREA_FACTS <place>` for a town where it found none (`local-facts.md` Method steps 1 and 3, `save-local-facts.md:17`). A town with facts has something only its page can say. A town with none would be a copy of its parent with the name changed.

Cost: 0 loads. The town bucket leaves the read plan. `ia-skill-revamp` criterion 3 changes from a town read case to a facts case: a town with local facts gets a page, a town with `NO_AREA_FACTS` does not.

### Rejected

- O13 6c every listed town: 24 pages on Buffalo, some with nothing unique. It breaks the operator's own uniqueness rule.
- O14 6d operator-picked towns as a new list: the operator already picks by editing `geo-areas.md`. A second list is the same record twice.
- O15 6e town keyword volume: Ads reports small numbers as 10 or nothing. The region phrases came back empty (`ps:99`) and "<service> buffalo ny" came back 10-30 or empty (`ps:31`). Empty means not reported, so it cannot say no.
- O16 The old S7 read rule: it costs a load per town, and the 9 saved town reads would have built no page (fork Findings).

### Evidence

- Operator: "They need to be inferred from the actual location they fall under ... these pages have to be unique. Look at the framework" (round 1).
- Repo: `.claude/skills/write-research-voc/libraries/local-facts.md` and `subroutines/finalize/save-local-facts.md:17`.
- Practitioner: Darren Shaw, Whitespark, 2024-10-22: "Create landing pages for a maximum of the most important 10-15 city names you want to rank." https://whitespark.ca/blog/rank-in-cities-with-no-physical-address/
- Practitioner: Elizabeth Rule, Sterling Sky, 2024-01-09, on a page for every city: "Typically, no, but it depends." (`ps:36`)
- Model-knowledge: Google's spam policy on doorway pages names near-copy pages aimed at cities. Not opened this round.

### Pitfalls

- I did not read how many facts the check asks for per place. One weak fact may pass. The door should look at that number before relying on this rule.
- `geo-areas.md` is alphabetical in the fixture, so a cap of 10 takes Alden before Lancaster. Removed by the operator ordering the record by priority.
- Kaisertown is a Buffalo neighbourhood. It would get a page beside the Buffalo city pages. The operator should drop it from the record.
- I did not check whether the Buffalo fixture holds a `facts/local.md`. The changed criterion needs one committed.
