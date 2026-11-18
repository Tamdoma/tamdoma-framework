# Google read scope cut (competition-read-skill)

## Question

How far to cut the Google reads that competition-read-skill makes, so a run is short and stays under Google's CAPTCHA rate, and what replaces the evidence the cut removes.

Trigger: competition-read-skill blocked at implement. Google blocks the operator's Chrome after 28-46 loads; a Buffalo run is about 120 loads (3 offices, service reads and town reads, page 1 and page 2 each) and about 90 minutes at the N13 30 s pause; criterion 2 needs two back-to-back runs. Evidence: issues/open/ia-revamp/competition-read-skill/implementation/report.md (attempts 1-9 and the operator blockers).

### Intake (operator, verbatim, typed in chart door t1tm, 2026-11-16T09:48:02Z)

> We need to cut down the criteria for searching. 90 minutes is too much, plus Google is showing captcha a lot. Consult with slot b, c, and d on what the optimal cut would me. My thoughts (challenge them freely): only get the competitors for highly local search terms intent (pest control near me, pest control buffalo -> they have to have those types of modifiers, 2 searches most). This is for local only. And then maybe we cut the list down to 10 services at the most? We'll still do keyword research for all of them, and all the other parts, but competition read skill would be for top 10 services (provided by the agent + checked by the operator) and the other sections would be inferred from those by similarity or some kind of statistical analysis (example: bed bugs and cockroaches services are similar, so some kind of statistical inference based on that for those services that don't make it to top 10). These are just my thoughts, discuss with consultants, and let's map the changes.

### Carries (locks this fork must respect or name as reopened)

- page-selection Taken E19: every physical location gets its own service page for every service, volume or not. Reads decide only merges (S3) and town pages (S7).
- page-selection S9: one search limit per office in the settings file; phrases read in volume order up to the limit; unread services keep their default page and are logged unread. (The limit mechanism exists.)
- page-selection E10b/S5/S10: the read is the bare head term at the office city through a place-name `uule` + `pws=0`, footer checked by script.
- page-selection S3/E9: a service pair merges only when every office city's read shares 3+ real-competitor pages; 0-1 keep; 2 model decides; thin reads inconclusive.
- page-selection S7: a town read is the homepage head term at the town; a town page exists when it shares 0-1 real competitors with the office city read.
- signposts S21 (14b): a CAPTCHA never stops the build; saved reads stay, missing ones are skipped and reported; the operator starts a rerun of the missing ones.
- N13: 30 s pause between loads; N14: grants[0] 30 runs.
- serp-wireframing (handed off, not started) uses saved reads positions 1-20: IA marks every position (ia-page-detail-drop), wireframe-evidence fetches marked competitors page 1 and page 2 (punish rule needs 5+ usable pages on each side), Buffalo scope = pages of the 12 Buffalo-office service reads plus pages with no read; pages with no usable read get facts-only briefs and stems pool across pages of one template.
- Operator: framework patterns only, no invented mechanisms; Slot D's decisions weigh a little more.

## Findings

- Exchange 2026-11-16: blind notes slots/read-scope-{A,B,C,D}.md, merged slots/read-scope-merged.md, rebuttals slots/read-scope-rebuttal-{B,C,D}.md.
- Free checks on saved Google reads (no new loads), A, 2026-11-16, script over issues/open/ia-revamp/competition-read-skill/implementation/evidence/buffalo-attempt-{3,7}-captcha/run/reads/*.yaml, status ok reads only (attempt 3: 22, attempt 7: 13):
  - Stability (D QD5.1): all 13 Buffalo city reads saved in both attempts, read 5 hours apart (03:30Z and 08:30Z), share at least 7 of the top 8 (6 at 8/8, 7 at 7/8). Criterion 2's 7-of-8 property holds on saved data across sittings. Limit: one day, one Chrome, the older plan form is the same form (bare + place uule + pws=0).
  - Page 2 (D QD5.3): on the 13 Buffalo service and home reads, page 2 holds 4-9 results whose host is not on a hand-made directory/info list (median 8). Limit: host heuristic, not IA's competitor marks and not content-parsing usability. Contradicts "page 2 rarely yields 5 usable firms" for service reads; town reads hold 3-7.
  - Towns (D QD5.2): 9 Buffalo town reads ("pest control" at the town) share 2-4 non-directory hosts with the Buffalo "pest control" top 10 (Buffalo has 5 such hosts). S7 makes a town page only at 0-1 shared real competitors, so on this host proxy no Buffalo town read would earn a page. Limit: host proxy, not marks; 9 of 24 towns.

## Operator round 1 (2026-11-16, verbatim)

"1 - Leaning towards a, but the problem is the intent. The intent for the keyword must be local commercial. Look at the results so far, some top pages are completely informational or with a different intent | 2 - This is the problem, right? These three offices are in three different cities, so we need to do it on a per location basis. But we shouldn't be doing the searches for Buffalo location from Sanborn location or Niagara Falls. Let's discuss this more | 3a - But the prohibited sections also need to be inferred as well. Prohibited sections are very important part of the process | 4 - I don't understand what you mean by this. Are you telling me that there is no search volume for pest control in Niagara Falls? | 5b | 6a - They need to be inferred from the actual location they fall under. We still need to stick to the fact that these pages have to be unique. Look at the framework. But the sections can be inferred from the actual location they belong to | 7a | 7 - Let's remove the proof. This was good enough. Only one search | 9a |"

Taken: 5b (no pre-read operator stop), 7a (page 2 on read services and office home reads), 8 (no stability proof run; the saved attempt 3/7 comparison stands; one run), 9a (one cap for all routes). Adopted without objection: main office = most volume; reads ordered by value. Open: 1 intent, 2 per-office reads, 3 banned topics for unread pages, 4 (clarified below), 6 town sections from the parent office.

Facts gathered for round 2 (A, 2026-11-16):
- Intent: top-10 labels on attempt 3 Buffalo reads (host/path heuristic, I = info/DIY/forum/.gov/.edu): "carpenter ant control" 6 I, "mosquito mosquito control" 7 I, "pest control for rats" 7 I, "wasp nest disposal" 4 I; "... exterminator" phrases 0-3 I (tick 0, bed bug 1, cockroach 1, bee near me 1).
- Volume: the keyword step never asked city volume for "pest control" (seeds are service words; evidence/../answers/keyword-ideas-*.json). Buffalo "pest control" 720 (P34). Service head terms: Niagara Falls bed bugs 40, cockroaches 20, rest 0-10; Sanborn 0-10; 20 of 24 marked unknown. Google Ads reports small numbers as 10 or none, so these offices cannot be ranked by volume.

## Operator round 2 (2026-11-16, verbatim)

"1 - it still needs to be the one with most search volume that mostly presents commercial intent. That's why I like the idea of service + city, but I wouldn't force it. Come up with a solution. | 2 - leaning towards c, but the long pause should be minimal. 5 mins good enough? | 3c | 6 - what was the previous decision? Why does it conflict with what I told you | Search volume needs to be figured out (all keywords grouped) per office/location."

Taken: 3c (unread pages take a ban only when most read pages of the same template ban it, labelled borrowed). Leaning 2c (each office read at its own city, one office per sitting). New operator rule: service volume is the sum of all grouped terms, per office.

Facts for round 3 (A, 2026-11-16):
- Grouped sums per office from the fixture answers (keyword-ideas-*.json joined to phrases.yaml terms): Buffalo bed bugs 4980, rodents 2080, cockroaches 1150, bees 1010, ants 1000, wasps 710, mice 570, rats 450, mosquitoes 340, fleas 240, flies 50, ticks 20. Niagara Falls: bed bugs 1090, bees 560, wasps 280, rodents 280, cockroaches 270, mice 240, ants 220, rats 180, mosquitoes 150, fleas 120, flies 50, ticks 10. Sanborn: bed bugs 450, bees 260, rodents 220, wasps 200, mice 200, rats 180, mosquitoes 180, ants 160, fleas 120, cockroaches 80, flies 40, ticks 20. Limit: Google Ads gives close variants one shared number ("trapping mice" and "trapping a mouse" both 480), so sums count some searches more than once.
- Rest between sittings: block 1 at 2026-11-15T23:38Z (44 loads); attempt 3 at 03:29Z, about 4 hours later, ran 46 loads; attempt 7 blocked at about 28 loads after more loads earlier that day (report.md:51, :82, :90, :131). No data on rests shorter than hours.
- DataForSEO Labs `search_intent/live` (docs page read 2026-11-16): per keyword a label informational / navigational / commercial / transactional with probability; up to 1000 keywords per call; no location field; price not on the page (sample 4 keywords $0.0125). Not yet called.
- Previous town rule: E19 (operator, page-selection.md:60, :62) research decides town pages, whether the office's pages already cover the town; S7 fill (:78) town read of the home term, page only at 0-1 shared real competitors.

## Consult round 2 (B, C, D, 2026-11-16)

Notes: slots/read-scope-r2-{B,C,D}.md (brief slots/read-scope-r2-brief-X.md).
- R1 read phrase: all three reject the Labs intent label as the rule (no local-service class; reads words, not results; "pest control for rats" and "carpenter ant control" carry CPC 12.43 and 39.14, so likely labelled commercial) (B,C,D). Pick: the keyword model that already groups terms marks the terms that seek a provider for the offering; a script takes the highest-volume marked term; same term for read and page target (B,C,D). Buffalo switches (D): ant exterminator 90, rat exterminator 20, wasp exterminator 30, mosquito exterminator near me 40. No city-word terms exist in any Buffalo group (C,D). No marked term: unread path (D), read top term flagged intent_unverified (C), operator alternative path (B). Paid test: skip (D predicts fail), or comparison only before any Labs build (C).
- R2 grouped volume: collapse terms with identical volume, monthly series and bid numbers inside one group, count once (C,D). Buffalo bed bugs 4980 -> 1630; order changes, top-10 set unchanged at all 3 offices (C,D recomputed). B: only collapse what the source names, check cutoff first. Small offices: sums there track phrase count at the 10 floor (D).
- R3 rest: correction (D, report.md:99,:124,:127,:131): the third sitting blocked at 47 loads counting check + attempts 5-7, not 28. Blocks at 44, 46, 47 loads per sitting; gaps of 33 s to 10 min did not reset; about 4 h cleared it twice. Picks: 4 h (D), one office per day (C), 5 min as an untested try (B).
- R4 towns: a town page needs town-specific facts (B,C,D). Who picks: operator list (B), page-town mark in geo-areas (C), any geo-areas.md row with facts in facts/local.md, existing NO_AREA_FACTS check, up to 10 per site (D). Neighbourhoods inside the office city (Kaisertown, North Buffalo) should not get town pages (C,D).
- D side note: thin-read bar is 3 real competitors (settings), so a guide-heavy read with 3 firms passes the backstop.
- R3 correction 2 (D revised, checked by A in report.md:131, :152-:183): block 3 at 08:42:35Z; from 09:24Z (42 min later) to 09:59Z, 42 loads (grants[1] 139 -> 181) ran with no CAPTCHA across attempts 8-10 and two checks, ending by reboot and operator stops, not by a block. Confounds: host reboot and the switch to the Ivan profile window in between. The earlier fact "no data on rests shorter than hours" is wrong. D now picks 60 minutes.

## Operator round 3 (2026-11-16, verbatim)

"1 - don't skip it, try to find the best most commerical option. For example service + city, or another variation that's the same | 2 - we upgraded the breaks to 30 seconds. No waiting 4 hours, are you crazy? 5 mins, tops. Even if we get captchad, I'll solve them. | 3 - yes | 6 - the towns (lets call them geo areas) Are already predetermined in the shared business folder. The problem is we need to do the search volume for them or even do some demographic analysis to do the biggest ones. The focused location service pages and location pages will have them mentioned, too |"

Taken: R2-sum collapse (identical volume + monthly series + bid numbers counted once inside a group). Rest between office sittings at most 5 minutes; the operator solves any CAPTCHA by hand (the reader still never solves one; it stops, and the rerun keeps saved reads). R1: never skip a service; when no grouped term seeks a provider, find the most commercial variant (for example service + city). R6: geo areas are the existing geo-areas.md rows; pick the biggest by search volume or demographics; location pages and office service pages mention them.
Open: R1 variant method; R6 ranking source and how many geo-area pages.

## Consult round 3 (B, C, D, 2026-11-16)

Notes: slots/read-scope-r3-{B,C,D}.md.
- R1b: the grouping rule says "Add no term and no key" (group-terms.md:22, D); the 3 saved Ads answers hold 0 of 3,726 terms with a city word (C, D). Options: D, the script adds "<record service phrase> <office city>" to every group per office, volume asked in the existing search-volume call (one task per office, $0.27 on Buffalo), counted as provider-seeking, wins only on volume, bare term wins ties, read and target the same string, no double city (hasWord). C, the model writes at most 3 variants only for groups with none, one volume batch per office, volume wins when a bucket apart, else model order. B, the model writes variants (city form and synonyms), volume batch, model judges, script picks highest. D pitfall: two services both read by city phrase can look alike to the merge rule.
- R6: options: D, volume of the site's main term at each geo area's own Ads code (Buffalo: 24 of 24 resolved areas have a code, 23 City/Municipality, Kaisertown Neighborhood, North Buffalo unresolved); page when above the Ads floor (20+), facts in facts/local.md, not Neighborhood, top 10 per site, ties by record order; $2.16 once per site, needs the $1.00 per-call cap raised or calls split; no population step (no step collects population; local facts are free text). B, the same volume first, official population (Census) only for ties at 10 or null, facts gate, 10 per site. C, population first, collected by the existing local-facts pass with an added Census instruction, facts gate, 10 per site and 5 per office, volume reported only. All: in-city neighbourhoods mention only; nested areas (Williamsville inside Amherst) need the operator's record to decide.

## Operator round 4 (2026-11-16, verbatim)

"1 - This is a good idea. How about we also take the first real competitor in the search engine result page and then look at the keyword that they are mostly targeting? You can find it in the title tag and maybe the H1 tag as well, and then make that the actual keyword. How about that? This is only in case where we are not sure what keyword we should be targeting. Does that make any sense? Consult with the consultants. | 6 - I'm leaning towards i, But with a couple of modifications. First, we will not put any restrictions, so, not at most 10 pages per site. The local facts can be made up, not in the sense that we are making them up, but in the sense that we can pull the data and make the page more relevant for the search results. We don't have to get any actual facts from the client, but these would be good to have. |
Discuss both points with consultants."

Leaning: 1h (script adds "<service> <office city>" per group, counted provider-seeking, wins on volume; no merge when both reads used the city form). 6i without the per-site cap; local facts may be outside research, client facts optional.

## Consult round 4 (B, C, D, 2026-11-16)

Notes: slots/read-scope-r4-{B,C,D}.md.
- R1c: all three: useful as a suggestion, not an automatic swap; a changed target needs a fresh read of the new phrase (2 loads), since read and target stay one term. Title source: the read already walks each result's h3 (serp-js.ts LINKS), titles can be saved by a second script call on the loaded page 1, 0 loads, 0 paid calls (C, D); H1 only via content-parsing, which runs later in wireframe-evidence, so skip it (C, D); B would fetch via content-parsing early. Trigger: thin read at the existing S3 stop, the IA model suggests "<service words> <office city>" from real competitors' titles, operator accepts, rerun one page (D); flagged unsure (only the 1h city phrase was provider-seeking, unknown volume, or bucket tie) with at least 2 of the first 3 real competitors' titles agreeing, volume checked, shown at the IA stop, adopted only through a targeted re-read (C); no provider term or all null, first marked competitor (B). Pitfalls: brand words (compare with host), city words (strip plan place names), home pages titled "pest control" (same-offering check), title lists naming several services.
- R6b: outside research already meets "pull the data"; local-facts pass is outside research and client facts are already optional (B, C, D). No cap: accept (B, D); keep a raisable settings cap, default 10 (C). If no cap, facts gate rises: at least 3 entries of at least 2 kinds (D; check-local-facts.ts prints NO_AREA_FACTS only at zero entries; fixtures hold 4-6 per place); C adds at least 1 market or geography entry tied to the service and one sentence in the local-facts method preferring service-relevant facts; B: at least one verified service-relevant fact, judged. IA output lists every geo page with volume, fact counts and parent office (C).

## Operator round 5 (2026-11-16, verbatim; message ends mid-word)

"1j | 6 - yes, they all need to be unique all the time. All the fact, But they don't all have to come from the client or from the infogathering process. The agent will find the facts and create them and put them into the context of the page so it reads fluently for humans, makes sense, but sends a lot of geographical relevance, and they're unique enough w"

Taken: 1j. 6: no cap; every geo-area page unique; facts may be found by the writing agent, not only client records or the local-facts pass; real and sourced (round 4: "not in the sense that we are making them up"), woven into the page for geographic relevance. No fixed fact-count gate.

## Final shape (draft for peer check)

- F1 Read phrase, per service per office: the keyword model marks grouped terms that seek a provider for the offering; the script adds "<record service phrase> <office city>" to every group per office (volume via the existing search-volume call), counted provider-seeking; the highest volume among marked terms wins, the bare term wins ties; the same term is the read phrase and the page target (no double city); no service is skipped.
- F2 Unsure services (only the city phrase was provider-seeking, unknown volume, bucket tie, or a thin read): the reader saves page-1 result titles with a second script call on the loaded page (0 loads); the IA model suggests a phrase when at least 2 of the first 3 real competitors' titles agree after brand and place words are stripped and it names the same offering; it shows at the IA stop; if the operator accepts, the targeted route re-reads that page (2 loads).
- F3 One search per read (place-name uule + pws=0); pages 1 and 2 on service reads and office home reads.
- F4 Each office's pages are read at that office's own city. Up to 10 services per office, ranked by that office's grouped volume with close variants (identical volume, monthly series and bid numbers) counted once. The 10 cap covers local, national and e-commerce routes.
- F5 One office per sitting; at most 5 minutes between office sittings; 30 s between loads (N13). At a CAPTCHA the reader stops (it never solves); the operator solves it by hand and reruns, saved reads kept (S21).
- F6 Main office = most grouped volume. Read order: home, then services by volume.
- F7 Merge (S3): a pair merges when every office city's reads meet the band; a pair with a service unread at any office does not merge; no merge when both reads used the city form.
- F8 Services past the cap at an office keep their page (E19), facts-only brief, pooled template stem, and a ban only when most read pages of the same template ban it, labelled borrowed (3c).
- F9 Criterion 2: no stability run. Met by the saved attempt 3 vs 7 comparison (13 Buffalo reads, at least 7 of top 8, 5 h apart); one fresh run becomes the fixture.
- F10 Geo areas: no Google town reads. The site's main term volume at each geo-areas.md row's own Ads code (existing search-volume command, calls split under the $1.00 per-call cap; Buffalo about $2.16 once, inside keyword-research-skill's $6.00 grant). A page when the row has an Ads code, its type is not Neighborhood, and volume is 20+; no cap; ordered by volume; nested areas follow the operator's record. Every page is unique: the writing agent finds real, sourced local facts and weaves them in; client facts optional. Location pages and office service pages mention every area.
- F11 Side defect for this leaf: serp-js.ts cuts saved paths at 80 characters (QD6).

## Final shape check (B, C, D, 2026-11-16)

Notes: slots/read-scope-final-{B,C,D}.md. Accepted: F2 merged two triggers that cannot share the 2-of-3 test (C X1, D X2); no route re-reads one page with a new phrase (B, C X2, D X1); F2 lacked the volume check and target/mark update (B, C); F8 must cover CAPTCHA-skipped pages and the facts-only contract gains borrowed bans (B, D X7); F10 lacked parent-office sections, the tie rule, where writer-found facts are saved, and a no-fact rule (C X3-X4, D X4-X6); reopened locks unnamed and 5b missing (D P1-P2). Option 1j text as offered: "Whenever we're unsure about a phrase: for example, no 'hire someone' phrase existed, there are no search numbers, or Google found too few real competitors. It suggests a phrase only if at least 2 of the top 3 competitors agree on it."

## Final shape (revised)

Replaces the draft above. F1, F3, F4, F5, F6, F9, F11 unchanged.
- F2 Titles: the reader saves page-1 result titles on every page-1 read with a second script call on the loaded page (0 loads). Unsure = only the city phrase was provider-seeking, unknown volume, bucket tie (known before the read), or a thin read (known after IA marks). With 3+ real competitors, the IA model suggests a phrase when at least 2 of the first 3 real competitors' titles agree; with 1-2 (thin), the first real competitor's title gives the suggestion at the existing thin stop. Brand words (host compared), plan place names and other offerings are stripped; a bare business-type phrase is not suggested. Volume comes from the saved Ads rows, else unknown. All suggestions show at the IA stop. Accepting one is a change: the operator's pick becomes that service's head term for that office through the keyword skill's targeted route (one office), which makes the read missing, and the competition skill's targeted route reads it (2 loads); page target, marks and merges for that service are recomputed; the old read is kept as history, not evidence. The pinned head term input to the keyword targeted route is new and named as a leaf change.
- F7 Merge (S3): unchanged from draft; a re-read replaces the superseded read.
- F8 Unread pages (past the office cap, or skipped by a CAPTCHA and not yet rerun): own page (E19), facts-only brief plus a borrowed ban when most read pages of the same template ban the topic, labelled borrowed; the wireframe-skill-revamp facts-only contract gains that ban line.
- F10 Geo areas: no Google town reads. The site's main term volume at each geo-areas.md row's own Ads code (existing search-volume command, calls split under the $1.00 per-call cap; Buffalo about $2.16 once, inside keyword-research-skill's $6.00 grant). A page when the row has an Ads code, its type is not Neighborhood, and volume is 20+; no cap; ordered by volume, ties by record order; nested areas follow the operator's record. Sections come from the parent office's pages (borrowed read keeps its real query and place). Every page is unique: an agent finds real, sourced local facts (the local-facts pass, or the writer during writing); every fact used is saved with its source to facts/local.md so the copy review keeps it; an area where no fact is found gets no page yet and is listed at the IA stop. Client facts optional. Location pages and office service pages mention every area.
- F12 5b: no operator stop before the reads; the IA stop shows plan, merges, suggestions and geo pages.
- F13 Locks reopened: E10b/S5 (a city phrase can be read), S3 (merge rule), S7 (town reads), S9 (cap per office, ranking by grouped volume), S18 (criterion 2), readiness grants[1] per-run bound. Kept: E19, S10, S21, N13.
- Unconfirmed by operator words: the 20+ floor and the Neighborhood rule in F10 (round 4 removed only the cap).

## Operator round 6 (2026-11-16, verbatim)

"q1 - yes | no that was it."

## Taken

2026-11-16, operator rounds 1-6 above. The read scope is "Final shape (revised)" with F1-F13 as written, the draft's unchanged lines included; the 20+ volume floor and the Neighborhood rule in F10 are confirmed; round 5's message was complete.

## Handoff proofs (2026-11-16)

- HP1 keyword-intent-geo, search_volume at town Ads codes: operator go "go hp1" (door t1xr, 2026-11-16). `bun run integration dataforseo search-volume --input <scratchpad>/hp1/tasks.json --out <scratchpad>/hp1/out --max-cost 0.50`, 2026-11-16T15:26:31Z, identity: repo .env DataForSEO login (name only), tasks keywords ["pest control"], language en, location_code 9199127 (Amherst, Municipality) and 9051720 (Cheektowaga, City). Result: both answered, $0.09 per task, $0.18 total (counts against keyword-intent-geo grants[0], $0.18 of $5.00). Volumes: Amherst 50 (cpc 6.57), Cheektowaga 90 (cpc 43.78). So town codes return volume, and 10 one-keyword tasks per call cost $0.90, under the $1.00 per-call cap. Cleanup: none needed (read-only); answers kept in the scratchpad manifest-20261116T152631.717-16959386.json. Limits: one keyword, two towns; does not prove every geo row has non-null volume, or which Alden code holds volume.
- HP2 competition-read-skill, city-phrase read and page-1 titles: one Google load, 2026-11-16 ~15:20Z, operator's Chrome via claude-in-chrome from door t1xr (counts 1 against competition-read-skill grants[1], now 182 of 1200). URL `https://www.google.com/search?q=bed%20bug%20exterminator%20buffalo&hl=en&gl=us&pws=0&uule=<uule("Buffalo,New York,United States")>` (same params as competition-reads.ts:168). CITY_JS (serp-js.ts at fbb9743a0c) returned 9 links, no block, footer "Buffalo, New York - From your IP address". A throwaway title script over the same `#rso a h3` nodes returned 9 titles in the same order as the links (about 600 characters, under the extension ceiling). Cleanup: tab closed. Limits: one query, one time; the footer label says "From your IP address" though the uule set the place, so the footer proves the city only, not the source of the location; titles at 9 of 10 does not prove 10 titles always fit.
- HP3 Ads `location_type` for Buffalo areas, free, read from `.claude/hooks/tests/fixtures/ia-spine/recordings/locations-ads-us.json`: Kaisertown 9213458 Neighborhood; Amherst 9199127 Municipality; Cheektowaga 9051720 City; Williamsville 9053167 City; Alden 1022675 City and 9222454 Municipality. Limits: a committed recording, not a fresh call.
- HP4 Buffalo client `facts/local.md` exists with sourced entries for every geo-areas place (120 entries, 6-12 per place, 3990 non-empty lines). Free read, path `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/shared/business/facts/local.md`. Limits: count only, not fact quality.
- HP5 competition-read-skill, chunked link+title extraction (F11 fix shape): one more Google load of the same query and URL as HP2, 2026-11-16 ~15:45Z, same identity (counts 1 against grants[1], now 183 of 1200). Two javascript_tool calls on the one loaded page, each running one shared selection (`#rso a h3`, google hosts excluded, dedupe on full host+path, first 10) and returning [path cut at 140, title cut at 90] for index range 0-4 and 5-9. Both returned without truncation, 9 results, titles aligned with links, no block. Full path lengths 18,15,63,13,52,25,33,145,52: the facebook path is 145, so a 140 cut still cuts it. Limits: one query; output size at 5 per call with a 200-character path not observed. Taken from this: chunks of 3 with a 200-character cut (worst case about 3 x 300 = 900 characters, under the 1,000-1,300 ceiling in serp-js.ts:3), 4 calls per page, no extra loads.

## Operator round 7 (2026-11-16, verbatim, door t1xr)
Context: the operator asked why keyword cost rose; the door showed the Buffalo recording's $2.43 = 3 office lookups ($0.27) + 24 geo-area lookups ($2.16) at $0.09 per task.
"Ok, let's remove area page lookups. We'll do them without search volume. All of them."

## F10 amended (proposed, for peer check)
- F10a No search-volume lookups for geo areas. Every geo-areas.md row gets an area page candidate: no Ads code, no location type, no volume floor, no cap, ordered by record order; nested areas follow the record.
- F10b Kept from F10: sections come from the parent office; geo pages borrow the parent office home read (K5); every page needs a real, sourced fact in facts/local.md, and an area with none gets no page yet and is listed at the IA stop; location and office service pages mention every area.
- F10c Removed: geo_tasks_per_call, geo_min_volume, the per-area volume calls and their task files, location_type matching (K12), the Neighborhood rule; HP1 and HP3 no longer back a criterion.
- F10d keyword-intent-geo's grant drops the geo-area spend; its saved office answers are reused at $0.
- Operator addition (verbatim, door t1xr, 2026-11-16): "But we will make them for individual locations, don't omit that. Locations where the actual offices are."
- F10e Area pages are built per office: each office's own `locations/<office>/geo-areas.md` rows become that office's area pages, under that office's location, with that office as parent. Location pages follow the existing locations rules (E19, L3: offices in one city share one landing page); an area listed under two offices stops for operator resolution as L6 already says. A service-area business with no office folder gets no area pages. (Revised after peer check: the door's earlier "one page per office" and "every office keeps its own location page" went beyond the operator's words, B F8, F9.)
- Operator addition (verbatim, door t1xr, 2026-11-16): "The section inference still stays." F10b unchanged: area page sections are inferred from the parent office (its home read, K5), with borrowed bans per F8.

## F10 amendment check (B, C, D, 2026-11-16) and door decisions
slots/f10a-{B,C,D}.md.
- J1 `phrases.yaml` `geo_areas: [{office, area}]` in file order; `geoAreaTexts` keeps file order across tables and bullets (C, D). North Buffalo and Kaisertown become candidates.
- J2 `geo_areas[].office` uses the data-format G2 office key; the IA join to facts/local.md uses the existing link from that key to the office folder (`location` in facts/local.md); if no link exists in the records, `geo_areas` also carries `location` (the folder) (D A6, A7).
- J3 Facts join on area and location, never area name alone (C, D).
- J4 Area page route under the office's location route, `/locations/<location-slug>/<area-slug>/`, using the kit's `/locations/` prefix (arch-create-ia/kit/contracts.md:107) (D A8).
- J5 Removed with F10c: `ads_location_code`, `location_type`, `volume`, `eligible`, `reason`, the unresolved-row log, the geo task files and their command print, the geo file name in ANSWER_MISSING, ordering by volume, `geo_tasks_per_call`, `geo_min_volume`, held K11, K12 (B, C, D). HP1 and HP3 stay in readiness as spend history only; the $5.00 ceiling stays; $0.18 stays counted (B, C, D).
- J6 keyword-intent-geo's Buffalo run is recorded again: one model run of the 6, about $0 DataForSEO since office answers are saved (B, D). Its plan.md is invalid in the parts listed by B and D, so it is replanned.
- J7 The IA stop lists area pages without volume, plus areas with no fact (C, D).
- J8 Each amended design gets the round 7 block (Operator round 7, additions, F10a-F10e, J1-J7) appended as the later binding block (B, C).
- HP6 (free, 2026-11-16) area name join: Buffalo client facts/local.md scope places use the stripped form ("Kaisertown", "North Buffalo") with `location` = office folder (buffalo-ny, niagara-falls-ny, sanborn-ny), matching the keyword parser's stripped `geo-areas.md` rows; all 25 geo rows plus the 3 office cities appear (28 places). Limits: one client.
