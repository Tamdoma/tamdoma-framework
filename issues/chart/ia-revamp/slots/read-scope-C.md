# Read-scope fork notes, slot C (blind)

My cut in one line: keep 1 bare head-term query per read service (no added modifier searches), read at most 10 services per site at 1 primary office with page 1+2, read only the homepage term (page 1) at other offices, drop town reads from the default run, and shrink criterion 2 to a 5-read page-1 pair. Buffalo production run: 24 loads, about 17-20 minutes. Detail per question below; the load math and leaf changes are in Q7.

## Q1. Which searches per service, and is page 2 still needed

**Pick.** Keep today's form: 1 query per read service, the highest-volume head term from keyword research, bare, at the office place (`uule` + `pws=0`). Do not add "<service> near me" and "<service> <city>" queries. Keep page 2 only on the primary office's homepage and its 10 read services. Read page 1 only everywhere else. Reason: the `uule` already puts the searcher in the city, so a bare term is the local search. A "near me" word in the query names the same intent Google reads from the searcher place, and a city word in the query can fight the `uule` place instead of confirming it. Cost: we never see a SERP for the exact typed phrase "pest control buffalo" as a separate list. That phrase still exists where it belongs, as the page's target keyword cell, not as a second read.

**Rejected.**
- Operator's 2 modifier searches per service: it raises loads, it does not cut them. Today 1 query x 2 pages = 2 loads. Two queries x 2 pages = 4 loads, and 2 queries x page 1 only = 2 loads for less evidence than today (no page 2 for the punish rule). It also needs a new phrase-building rule the framework does not have. The volume path already picks a "near me" phrase when searchers actually type it: the Buffalo bees head term is "bee exterminator near me" (.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml:136 in the competition-read-skill worktree).
- Page 2 on every read (signposts S9): page 2 has exactly one job that needs it, the wireframe punish rule (5+ usable pages on each side). The IA merge test and the town test count shared competitors, and criterion 2 checks the top 8, all page-1 facts. Reading page 2 for town and extra-office reads pays half the run for a rule that never runs on them.
- Page 2 nowhere: it kills the punish rule, which wireframe-evidence defines as needing at least 5 usable pages on each side (issues/open/serp-wireframing/wireframe-evidence/brief.md:10). The 10 primary reads keep page 2, so the rule keeps working on the exact scope wireframe-evidence already uses (Buffalo-office service reads, brief.md:22).

**Evidence.**
- better-than-training (repo proof, 2026-11-15): P29 showed a bare term with place-name `uule` + `pws=0` returns that city's results and the footer names the city (issues/chart/ia-revamp/forks/page-selection.md, Taken, P29 entry).
- practitioner: Whitespark's Local Search Ranking Factors (Darren Shaw / Whitespark, https://whitespark.ca/local-search-ranking-factors/, checked live 2026-11-16) ranks searcher proximity at the top of local results, which supports "place of the searcher drives the local list" over "city word typed in the query". Tier: practitioner; the proximity claim is the only part I rely on.
- model-knowledge (2026-11-16): "near me", "<service> <city>" and a bare term searched from inside that city are one local intent in Google's handling. Practitioners who cluster keywords by SERP overlap treat such variants as one cluster when the same pages rank. That is why a second modifier read buys a near-duplicate list, not a new competitor set.
- operator (intake, 2026-11-16, forks/read-scope.md Intake): the 2-search idea, challenged above.

**Pitfalls.**
- A head term that is itself "near me" (bees) read through a `uule`: fine, both point at the same place. What removes risk: nothing new, the footer check already fails a read whose place does not match.
- A service term with no local intent (informational head terms from keyword ideas) returns national pages and wastes a read slot. What removes it: the keyword skill's existing grouping and service fence, not a new read-time filter.
- Dropping page 2 on extra offices makes punish inconclusive there. That is a designed outcome, not an error: fewer than 5 usable on either side = inconclusive (wireframe-evidence/brief.md:10), and inconclusive keeps the GBP-locked section, which is the safe default.

**Questions the fork does not ask.** Should the read order inside a run be value-first across the whole run, so a CAPTCHA always eats the least valuable reads? Today's planner already orders services by volume inside one office bucket (competition-reads.ts:196-200 in the worktree). Under my cut the primary bucket runs first, so the CAPTCHA tail is the extra-office homepages. That order should be stated as a rule, not left as an accident of bucket order.

## Q2. How many services get a read, who picks them, per office or per site

**Pick.** At most 10 services per site, read once, at 1 primary office. The script picks them by the existing rule, volume order (S9 mechanism, competition-reads.ts:198-200 in the worktree), with volume summed over the offices so the pick is a site pick. The primary office is the office with the highest summed service volume in phrases.yaml, ties broken by phrases order. No agent pick, no operator check before the run. Cost: services below the cut get no merge test and no page-level wireframe evidence (Q3 covers what they get instead). Reopened lock, named: S9's "one search limit per office" (forks/page-selection.md:80) becomes one limit per site, because a per-office cap of 10 still means 30 reads and 60 loads on Buffalo, which Google blocks.

**Rejected.**
- Operator's "agent picks the top 10, operator checks": adds a pre-read stop that does not exist in the framework and duplicates the one operator stop the design already has, at the end of information-architecture (S19). An agent pick is also unauditable next to a volume sort the script already does. If the operator later wants a named service read, the targeted route already does that, operator-started.
- Cap of 10 per office: 3 offices x 10 reads x 2 pages = 60 loads, still above the lowest observed block point of 28 loads (implementation/report.md:139). It fails the problem it is meant to solve.
- Keep S9 as is (50 searches per office): that is the current 120-load Buffalo run that blocked 3 times.

**Evidence.**
- better-than-training (repo, 2026-11-15/16): Google blocked at 44 loads with no pause, 46 loads fast, and about 28 loads at a 15 s pause, and the report reads this as a per-day browser/IP flag, not a per-minute rate (issues/open/ia-revamp/competition-read-skill/implementation/report.md:139-140). So the binding budget is total loads per sitting under about 28, not loads per minute.
- better-than-training (repo fixture, 2026-11-15): wireframe-evidence's Buffalo scope is already only the Buffalo office's service reads (issues/open/serp-wireframing/wireframe-evidence/brief.md:22,28). The second and third offices' service reads have no wireframe consumer today, so cutting them costs wireframing nothing.
- operator (intake, 2026-11-16): cap of 10 services, kept, but moved to per site and script-picked.

**Pitfalls.**
- Primary office picked by summed volume fails when every volume is null (unknown-volume services). What removes it: ties and all-null fall to phrases order, first office wins, one line in the planner. No new record field.
- Volume order starves a low-volume service the client cares about most. What removes it: it keeps its own page by default (E19, it loses nothing structural), and the operator can targeted-read it later. Do not add a manual priority list for a case that has not happened.
- Rank 11 service that pairs with a read service (a merge candidate split by the cut): no merge, both keep pages. Safe direction, see Q3.

**Questions the fork does not ask.** Is the 10 counted with or without the homepage term? I count 10 services plus the homepage term at the primary office (11 reads). The door should state this, because today's planner gives the homepage priority inside the same bucket (competition-reads.ts:195 in the worktree).

## Q3. What unread services get

**Pick.** Unread services get the existing framework paths, nothing inferred. IA: they keep their own page and are logged unread (S9 default, forks/page-selection.md:80), same as a CAPTCHA-skipped page keeps its default decision (ia-skill-revamp/brief.md:8). No merge: a merge needs both services read at the primary office, so any pair touching an unread service stays split. Wireframing: the service-page stem comes from the template pool built from read services, and the page brief is facts-only, both existing paths (wireframe-skill-revamp/brief.md:7-9). No punish counts, no banned topics, no competitor numbers for an unread page. Cost: an unread service page is built from client facts and the shared template shape, with no evidence about its own SERP. That cost is visible in the run log, which is the point.

On S3 specifically: keeping "merged only when every office city's read meets the band" (forks/page-selection.md:74) while reading one office means no merge ever passes. So I name S3 reopened: the primary office's read decides the merge, one decision per pair for the whole site as today. If a targeted read at another office is saved later and contradicts it, the IA stop (S19) is where that shows. I do not add a two-stage "read candidates again at other offices" step: competitor marking happens inside IA, after the competition phase, so a confirmation loop means new phase sequencing for a rare pair, and each extra sitting spends the same scarce load budget.

**Rejected.**
- Operator's similarity/statistical inference (bed bugs inferred from cockroaches): service-name similarity is not SERP similarity, and this pair is a clean counterexample. Bed bug results are dominated by specialists and heat-treatment firms with their own sections (inspection, heat vs chemical), cockroach results by general pest firms. Inferring one from the other would write competitor evidence no search returned, and every downstream count would trace to a guess. The system's own gates check traceability to saved data. A guessed count has nothing to trace to. The whole reason reads exist is that names mislead: mice, rats and rodents are 3 record services in Buffalo whose page split only Google overlap can settle.
- Transferring punish or topic counts from a similar read service to an unread one: same defect, smaller dose. The template stem pool already transfers shape, labelled as the default tier. Counts must stay per-read.
- Reading a cheap page-1-only pass for all remaining services to "cover" them: on a 25-service client that is 15 more loads and the run is back over the block point. Coverage by budget-breaking is the current failure.

**Evidence.**
- operator (locks): every physical location gets its own service page for every service, volume or not (E19). So an unread service loses no page. Reads only ever decided merges and town pages.
- better-than-training (repo briefs): facts-only briefs for thin/skipped/absent reads and stem pooling across one template already exist in wireframe-skill-revamp (brief.md:8-9), and CAPTCHA-skipped pages already take that path (brief.md:28). Limit-unread is the same shape as CAPTCHA-skipped, so one path covers both.
- better-than-training (repo fixture): Buffalo's 2 dropped services under a cap of 10 are flies and ticks, volume 10 each, the lowest in phrases.yaml. The cut spends its loss where search demand is smallest.

**Pitfalls.**
- Stem pooling quietly becomes inference by another name if briefs for unread pages carry competitor wording. What removes it: the facts-only brief tier already forbids evidence-sourced items, keep that line (typed source per must_include item, wireframe-skill-revamp/brief.md:8).
- A wrong merge from one office's read on a client whose offices sit in different states. What removes it: the merge still needs 3+ shared real competitors, the decision is shown at the S19 stop, and the operator can targeted-read the pair at the other office before approving. I accept this residual risk for adjacent-metro clients like Buffalo (3 offices, one metro), and flag distant multi-state clients as the case to watch.
- Unread count grows silently on big service lists. What removes it: the run report already lists unread reads per page (S21 shape). Keep limit-unread in that same report, with reason service_limit, which the planner already emits (competition-reads.ts:72 in the worktree).

**Questions the fork does not ask.** Does an unread service at the primary office also lose its hub/nav treatment anywhere else downstream, for example SEO planning keyword cells? Keyword research still covers every service (operator keeps that), so cells exist. The door should confirm no downstream step treats "no read" as "no page".

## Q4. Town reads and the second and third offices

**Pick.** Drop town reads from the default run (town limit default 0). Without a town read, no town page: the office city pages cover the town, and the town stays a named service area from the records. A town page can still be earned later: the operator starts a targeted read for named towns, and S7's band applies unchanged (0-1 shared with the office city read = town page, forks/page-selection.md:78). Keep one read at each non-primary office: the homepage term, page 1 only. That is the comparison baseline a later targeted town read needs, and it gives the location page a competitor list. Cost: a town that truly has a different competitor set gets no page until someone targeted-reads it. For Buffalo's towns (suburbs inside one metro: Amherst, Cheektowaga, Kenmore and similar) that loss is small, because the same regional firms rank across the metro.

**Rejected.**
- Keep town reads with a small cap (for example 3 per office): 9 more reads, 9-18 more loads, spent on the lowest-value decision in the run. Town pages borrow their parent page's section data anyway (locations L8), so the town read only ever gated existence. Existence of a thin geo page is the decision most safely defaulted to no.
- A page for every record town with no read: reverses E19's correction, which says research decides town pages. Unread = page would multiply near-duplicate geo pages with no evidence.
- Drop non-primary offices entirely (no homepage read): saves only 2 loads on Buffalo and removes the S7 baseline plus location-page evidence. Bad trade.

**Evidence.**
- better-than-training (repo, 2026-11-16): both CAPTCHA stops in full Buffalo attempts landed on town reads (Kenmore page 2, report.md:82; Alden page 2, report.md:131). Towns spent the load budget after the service reads were done. Buffalo has 24 towns in phrases.yaml, 21 read under today's cap, 42 of the 120 loads.
- operator (lock E19, restated in the fork's carries): research decides only town/geo pages. Defaulting unread towns to no page contradicts nothing in E19, since E19's guarantee covers physical locations, not towns.
- model-knowledge, supported by practitioner writing on location pages (Sterling Sky, Joy Hawkins' firm, https://www.sterlingsky.ca/, checked live 2026-11-16; BrightLocal's local SEO hub, https://www.brightlocal.com/learn/local-seo/, checked live 2026-11-16): suburb pages with swapped city names and shared content are the classic low-value local page. The burden of proof belongs on creating the page. Tier: practitioner for the general stance, model-knowledge for applying it here.

**Pitfalls.**
- A far, large town (its own small city, 40+ minutes out) wrongly gets no page. What removes it: the operator knows these towns by name, and one targeted read plus the S7 band settles it. State that in the run report next to the unread town list.
- Town phrases carry no volume, so "read the biggest towns first" cannot be script-picked today (town order is phrases rank, competition-reads.ts:197 in the worktree). That is another reason not to half-keep town reads with a cap: the cap would cut by list order, not by value.
- Records list a town under 2 offices (existing L6 stop): unchanged, records still decide ownership.

**Questions the fork does not ask.** Should dropping default town reads also drop town phrases from keyword research output? No. Phrases stay complete and cheap (DataForSEO volume work, no Google loads), so a later targeted town read needs no keyword rerun. The cut belongs only in the read planner.

## Q5. Criterion 2 and pacing

**Pick.** Replace criterion 2's two full fresh runs with a stability pair on 5 page-1 reads, run back to back in one sitting: the homepage term, the highest-volume service, a median-volume service, the lowest-volume read service, and 1 town read (which also keeps the footer-names-the-town proof). Same pass rule, at least 7 of the top 8 shared. 10 loads total, about 8 minutes. The full production set is recorded once, in a separate sitting if needed. Reason: criterion 2 tests a property of the read form (bare term + place-name `uule` + `pws=0` gives a stable list), and every read uses the identical script-built URL form (competition-reads.ts:168-171 in the worktree). Five reads chosen to span the variance cases (broad term, thin term, town place) test that property. Sixty reads test it 12 times more at 12 times the block risk and prove nothing extra about the form. Cost: stability is shown on a sample, not a census, so the leaf claim must say "on the 5-read stability set".

**Rejected.**
- Keep two full runs of the new smaller set back to back: 24 x 2 = 48 loads in one sitting, above every observed block point (28-46, report.md:139-140). The sitting total is what Google flags, so this fails by design.
- Keep criterion 2 unchanged and just wait a day between the 2 runs: "fresh in one sitting" exists because same-sitting removes day-to-day SERP change from the comparison. Splitting days changes the property being measured and makes failures uninterpretable.
- Drop the stability proof entirely and trust P29: P29 was 1 phrase. The pair test is cheap at 5 reads, keep it.

**Pacing pick.** Keep the 30 s pause (settings.yaml:21-24 in the worktree). At 24 loads the run is about 17 minutes of load time, acceptable. Do not spend grant runs tuning pause length: the 15 s attempt blocked sooner than the no-pause attempts (28 vs 44/46 loads, report.md:139), so there is no evidence any tested pause changes the block point. The control that works is total loads per sitting, plus S21 (saved reads stay, operator reruns the missing ones in a later sitting).

**Evidence.**
- better-than-training (repo, 2026-11-16): block points 44, 46 and 28 loads across no pause, fast and 15 s pause sittings (report.md:139). Slowing down did not delay the block.
- better-than-training (repo): criterion 2 today needs about 240 loads for the pair (report.md:140). Even the new set needs 48. Both are over the flag threshold.
- operator (2026-11-16): pause set back to 30 s by operator instruction (settings.yaml source line, worktree settings.yaml:24).

**Pitfalls.**
- Hand-picked 5 reads could cherry-pick stable phrases. What removes it: the script picks by fixed rank rules (homepage, top volume, median, lowest read, first town), no human choice per run.
- The town read in the stability set could be mistaken for a production town decision input. What removes it: label it a proof read in the fixture, and Q4's rule (no production town reads by default) means IA must not consume it as an S7 read unless the operator targeted that town.
- A future client read form change (new URL parameter) would not be covered by old stability evidence. True of any size set; the criterion is re-run when the form changes, not when the client changes.

**Questions the fork does not ask.** Who counts loads across sittings on the same day? Grants count loads per leaf, but Google flags per browser per day, and Buffalo attempt 7 blocked sooner after 139 leaf loads that day (report.md:139). The run report should carry "loads so far today" so the operator's rerun decision (S21) has the number that actually predicts a block.

## Q6. Local only, or also national and e-commerce

**Pick.** The structural cut (primary office, towns, page 2) is local only, because only local multiplies reads by offices and towns. National and e-commerce keep their current form, including page 2, and take the same per-site cap value of 10 read phrases, which their fixtures already sit under (national 5 reads, e-commerce 6 reads, both completed with no block, report.md attempts 2-3). One cap value in one settings file, no per-route cap keys. Cost: a national client with 30 offerings gets 10 reads and 20 facts-only pages, same trade as local, accepted for the same reason.

**Rejected.**
- Local-only cap with national/e-commerce uncapped at 50: a 25-category e-commerce fixture would be 50 loads and block the same way. The block does not care about route.
- Applying the modifier idea locally and something else nationally: rejected in Q1 for local, and national reads have no place to modify anyway (`location_honored: false`, no `uule`).

**Evidence.**
- better-than-training (repo, 2026-11-15): national attempt 2 finished 5 reads / 10 loads, e-commerce attempt 2 finished 6 reads / 12 loads, neither blocked (issues/open/ia-revamp/competition-read-skill/implementation/report.md, Live captures 2-3). The failure is specific to the local census size.
- operator (intake): "This is for local only" holds for the search-form discussion, and my Q1 pick changes no search form anywhere. Only the numeric cap is shared.

**Pitfalls.**
- E-commerce category test (mostly listing pages) and the national list-heavy check read positions 1-20. What removes risk: page 2 stays on those routes, so nothing about those checks changes.
- A shared cap key whose meaning changed from searches-per-office to reads-per-site could be misread by a later leaf. What removes it: rename the key when the value changes (settings file is the keyword skill's, see Q7), never keep the old name with new meaning.

**Questions the fork does not ask.** National reads carry no `uule`, so their lists partly reflect the operator's own area (design accepts this; the marking model ignores local businesses). At a cap of 10 that accepted cost stays, but the door should not let this fork quietly also re-decide it.

## Q7. Buffalo load count, minutes, and which leaves and criteria change

**Load math (Buffalo, 3 offices, 12 services, 24 towns).**
- Today: 60 planned reads (39 office reads: homepage + 12 services at each of 3 office places; 21 town reads, 3 towns cut by the town limit) x 2 pages = 120 loads, about 86-90 minutes at the 30 s pause plus reader time (report.md:51 for planned 60; settings.yaml:24 in the worktree for the 90-minute figure).
- My proposal, one production run: primary office Buffalo, homepage + top 10 services by volume (bed-bugs 390, cockroaches 260, rodents 260, ants 170, mice 90, bees 70, mosquitoes 70, wasps 70, rats 50, fleas 30; flies and ticks at 10 drop) = 11 reads x 2 pages = 22 loads. Niagara Falls and Sanborn: homepage term page 1 only = 2 loads. Towns: 0. Total 13 reads, 24 loads.
- Minutes: 24 loads x about 43 s (30 s pause + about 13 s reader time, settings.yaml:24) = about 17 minutes, plus start and report overhead, so about 20 minutes per run against about 90 today. The criterion-2 stability pair adds 10 loads, about 8 minutes, in its own sitting.
- Honest margin: 24 loads is under the lowest observed block point (28) by only 4. A block near the end is still possible on a flagged day. That is acceptable because S21 already turns it into saved reads plus an operator-started targeted rerun, not a failed build. If the door wants more margin, the knob is 8 services (20 loads), not a longer pause.

**Leaves and done-criteria that change.**
- ia-revamp/competition-read-skill: brief What (limits line: 50 per office / 25 towns becomes 10 services per site at the primary office, homepage page 1 at other offices, towns targeted-only; page 2 only on primary reads). Criterion 2 becomes the 5-read page-1 stability pair. Criterion 7 re-records on the smaller Buffalo read set. Readiness grants[1] per-office bounds replaced by the per-site cap. Locks reopened, named: S9 per-office limit (forks/page-selection.md:80), S3 every-office merge (page-selection.md:74), signposts S9 page 2 on every read (forks/signposts.md:57), signposts S18 limit values (signposts.md:72). S7's band and S21 stay untouched.
- ia-revamp/keyword-research-skill: no output change, phrases.yaml still covers every office, service and town. Only the settings file it owns changes values and the limit key name (worktree settings.yaml:15-20). Its brief's settings sentence (50/25) needs a door edit. No re-recording, since phrases output is unchanged.
- ia-revamp/ia-skill-revamp: criterion 1 merge wording "in every office city read" (brief.md:17) becomes "in the primary office read". Criterion 3's recorded Buffalo town case becomes a hand-written or targeted-read case, since production runs save no town reads. Criterion 4 extends from CAPTCHA-skipped to limit-unread with the same default. Criterion 2 (location pages and city sets for all 3 offices) is unchanged, pages never depended on reads per office.
- serp-wireframing/ia-page-detail-drop: criterion 1a already says "every saved position", so page-1-only reads fit with no wording change. Fixture marks shrink with the read set.
- serp-wireframing/wireframe-evidence: criteria 1 and 6a Buffalo scope goes from 12 Buffalo-office service reads to 10 (brief.md:22,28). Criterion 5's thin threshold citation recounts on the 10. Punish and inconclusive rules unchanged; page-1-only reads land in inconclusive by the existing fewer-than-5 rule.
- serp-wireframing/wireframe-skill-revamp: criterion 1 Buffalo scope follows wireframe-evidence. Criterion 5's facts-only path extends in wording from CAPTCHA-skipped to limit-unread and non-primary-office pages, same mechanism. Criteria 8 and 10 re-record against the smaller fixtures.

**Pitfalls.**
- The spine test and every committed Buffalo fixture assume the 60-read plan. What removes surprise: the fixture change lands inside competition-read-skill, and downstream leaves re-record against it in their own criteria above, in dependency order. No downstream leaf has started, so nothing recorded is wasted yet.
- Settings key rename touches the keyword skill's file from the competition leaf. What removes friction: the keyword leaf is the file's owner in name, but the competition planner is its only limit consumer; the door should assign the rename to whichever leaf is dispatched first and say so.

**Questions the fork does not ask.** With the run at 24 loads, is the two-hour criterion-2 sitting language in the settings source (worktree settings.yaml:24) and grants text now dead wording that misleads the next seat? Yes, and it should be rewritten when criterion 2 changes, not left as history.

Production Buffalo run under this proposal: 24 loads, about 20 minutes, down from 120 loads and about 90 minutes, with page 2 and the punish rule intact on the 10 primary-office service reads.
