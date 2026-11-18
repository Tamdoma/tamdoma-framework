# Read-scope round 2 notes, slot C

## R1 Picking the read phrase

**Pick.** Do not build the door's `search_intent/live` pick yet. Use the model that already groups terms in the keyword skill. In that same grouping pass, the model also tags each term as provider-seeking, product-seeking, or informational. A script then picks the highest-volume provider-seeking term as the service head term. Run the door's under-$1 Labs test as a comparison proof in the leaf. Build the thin Labs command only if the labels pass that proof.

Why this fits: the keyword model already reads every grouped term. This adds one column to work it already does. It adds no new integration command, no new phase, and no new threshold setting. The model can separate "seeks a local firm" from "seeks a product" and from "seeks how-to". The Labs label cannot make that separation. Its classes have no local-service class. "Carpenter ant control" can be transactional for sprays and still wrong for a service page.

**Cost.** Model tags are not deterministic. The leaf needs a recorded grouping run to judge them, as it already does for grouping. The picked head term will often have lower volume than today's pick. Example from the Buffalo fixture: ants would move from "carpenter ant control" 170 toward an exterminator form near 90. The service ranking does not move, because taken service volume is the grouped sum, not the head term.

**Rejected.**
- Door proposal as the primary rule: the label has no location field and no local-service class. It measures generic intent. The operator's requirement is local commercial results in one city. Only the read itself measures that.
- Forced "service + city" candidates: the Buffalo groups contain zero city-word terms. I counted every group in phrases/buffalo/run/phrases.yaml in the worktree. No service group at any office holds a term with its city name. Building such candidates means inventing phrases, then paying search-volume calls for phrases Ads usually reports as null or 10.
- Ads competition or CPC as the intent filter: the data already sits in the keyword-ideas answers and it does not separate. Repo check today on the Buffalo answers: "carpenter ant control" has CPC $39.14 and index 37 and its read is information-heavy. "Cockroach exterminator" has index 31 and its read is clean. At Niagara Falls and Sanborn most rows have no CPC at all.
- A script word list (exterminator, removal, near me): it is a pest-control rule dressed as a framework rule. It breaks on the next industry.

**If no term in a group is provider-seeking.** Fall back to the highest-volume term in the group. Mark the service `intent_unverified` in phrases output. Still read it if it makes the cap. The existing thin-read stop is the backstop after the read. Do not skip the read. Skipping would silently take the page out of merge and wireframe evidence. Do not force a constructed city phrase with no volume evidence either.

**Read phrase and target phrase.** Same head term. Keep the existing split in form only: the page's keyword cell holds "<head> <city>", the read searches the bare head at the city place. Do not read one term and target another. The wireframe evidence must come from the result list the page is built to enter. If a high-volume informational term loses to a smaller provider term, that is the correct trade for a service page. The informational term is a guide topic, not a service page target.

**The Labs test bar.** Label the Buffalo group terms. Then check two things against saved reads. First, the 4 known-bad heads ("carpenter ant control", "mosquito mosquito control", "pest control for rats", "wasp nest disposal") must not win under the label rule. Second, the known-good exterminator heads must stay. Passing on 13 saved heads shows correlation on one client. It does not prove the new picks read cleaner. No saved read exists for the alternative picks. The leaf should state that limit.

**Evidence.**
- repo (fork Facts, Operator round 1, 2026-11-16): "exterminator" heads read 0-3 informational in top 10. "Control/disposal/for rats" heads read 4-7 informational. Source: issues/chart/ia-revamp/forks/read-scope.md, Operator round 1, Facts gathered for round 2.
- repo (my count today, 2026-11-16): zero city-word terms in any Buffalo group; CPC values above from phrases/buffalo/answers/keyword-ideas-*.json in the competition-read-skill worktree.
- operator (round 2 verbatim): highest volume that mostly presents commercial intent; likes service + city; would not force it.
- model-knowledge: a 4-class intent label with no location input cannot express "wants a firm near this city". Product-transactional and local-service-commercial collide in that taxonomy.

**Pitfalls.**
- Specificity drift. The best provider term may name a broader pest than the service. The model tag pass must only choose among terms already fenced to that service, and the picked term shows at the IA stop.
- The model may tag by word shape and still miss a city where firms use odd terms. The thin-read stop catches the failures that matter, after one read.
- Two tagging systems later (model now, Labs later) could disagree with no owner. The leaf test must name one winner before either ships.

## R2 Grouped volume double counting

**Pick.** Keep the taken sum for ranking. Add one script step before summing: inside one service group at one office, collapse terms that carry the identical volume, identical monthly search series, and identical CPC and competition index. Count that shared number once. This still sums grouped terms. It stops counting one Google Ads close-variant number several times.

**Does the double count distort ranking enough to matter?** For the numbers shown to the operator, yes. For which services get read on Buffalo, no. I recomputed both sums from the fixture answers today. Buffalo bed bugs falls from 4980 raw to 1630 collapsed. Cockroaches falls from 1150 to 400. Middle order moves: ants and bees pass cockroaches after the collapse. But the top-10 set is the same under both sums at all 3 offices. Flies and ticks stay last everywhere. The main office also stays Buffalo by a wide margin.

So the raw sum is safe for the read cut on this fixture and misleading as a reported demand number. "4980 bed bug searches" is not a real Buffalo number. It is 82 terms, many sharing one Ads number.

**Cost.** The collapse undercounts at small offices. Many unlike terms there share the floor value 10, empty monthly data, and no CPC. They collapse even though they are different searches. On the fixture that undercount changes no top-10 set. It can change order inside the set, which only changes read order.

**Rejected.**
- Raw sum with no collapse: it rewards groups for having more generated variants. Bed bugs has 82 terms. Ticks has 2. Part of that gap is real demand. Part is list length.
- Head-term volume instead of the sum: taken by the operator, and it cannot rank Niagara Falls or Sanborn at all. Their head terms sit at 0-10 with 20 of 24 unknown.
- Dividing by term count: it punishes services people name in many real ways. No source supports it.
- A variant-grouping model pass: a model dedupe of close variants is heavier than the identical-series collapse and judges what the identical Ads numbers already state.

**Evidence.**
- repo (fork Facts for round 3, 2026-11-16): raw grouped sums per office, and the limit note with the "trapping mice" / "trapping a mouse" shared 480 example. Source: read-scope.md, Operator round 2, Facts for round 3.
- repo (my recompute today, 2026-11-16): collapsed sums and rankings above, from phrases/buffalo/answers/keyword-ideas-*.json joined to phrases.yaml terms. "Trapping mice" and "trapping a mouse" both carry volume 480, index 100, CPC 0.35 at Buffalo.
- model-knowledge: Google Ads reports one volume for close variants. Summing them counts the same searches once per wording.

**Pitfalls.**
- The collapse key must use the monthly series, not volume alone. Volume alone would collapse every distinct 10-volume term at a small office into one.
- Rows with no monthly series need a stated rule. Treat empty series as its own key part, as I did in the recompute.
- The reported service volume changes meaning after this fix. Phrases output should name it as the collapsed grouped sum. Old fixture numbers will not compare to new ones.

## R3 Rest between office sittings

**Pick.** One office sitting per calendar day as the default. No 5-minute rest rule. The operator can still start a second office sooner by hand, since each sitting is an operator-started run. The system should not present 5 minutes as enough. There is no evidence for it.

Reason in one line: the blocks tracked total loads on the day, not speed. A 5-minute rest changes speed. It does not change the day's count. Three office sittings at 22 loads each are 66 loads on one Chrome in one day however they are spaced inside that day.

**Cost.** A 3-office client needs 3 days of sittings before IA can finish. That is a real schedule cost. It is the price of per-office reads in one signed-in Chrome. Downstream work on one office can proceed, but site-wide IA decisions wait for the last sitting.

**Rejected.**
- 5-minute rest as a settings value: no observation supports any rest under hours. Encoding it gives the next seat a false safe number.
- A fixed 4-hour rest: the only near-4-hour gap in the record crosses UTC midnight. That may be a day reset, not a 4-hour effect. One point cannot carry a rule.
- Longer pause between loads to fit more offices in a day: already tested. The slowest attempt blocked soonest.

**What happens when the pick is wrong.** If one-per-day is too strict, the only loss is calendar time. No evidence is damaged. If 5 minutes is adopted and wrong, the second office hits a CAPTCHA partway. Saved reads stay, the rest are skipped and reported, and the missed reads rerun in a later sitting under the existing CAPTCHA rule. The build does not break. But the operator's Chrome may stay flagged for their own normal searching that day. That cost falls outside the build. It is the strongest reason not to experiment on a work day.

**Evidence.**
- repo (fork Facts for round 3, 2026-11-16): block 2026-11-15T23:38Z at 44 loads. Attempt 3 at 03:29Z ran 46 loads. Attempt 7 blocked at about 28 loads after more loads earlier that day. No data on rests shorter than hours. Source: read-scope.md, Operator round 2, Facts for round 3, citing implementation/report.md.
- repo (report.md:139, read in round 1): slowing to about 2 loads per minute blocked sooner than faster sittings, after 139 leaf loads that day.
- operator (round 2 verbatim): leaning one office per sitting, asks if 5 minutes is enough.

**Pitfalls.**
- "Per day" has no enforcer across runs. The skill cannot see earlier sittings. The run report should carry loads so far today, counted from saved read timestamps, so the operator sees the real number before starting office 2.
- The operator's own manual searching also spends the same budget. Nobody can count that. One-per-day leaves headroom for it. Tight same-day scheduling does not.
- A client with many offices makes one-per-day untenable. That client is the trigger to revisit per-office reads, not to shorten rests blind.

## R4 Town pages

**Pick.** 6d, narrowed. A town gets a page only when two things hold. First, the town is marked as a page town in the office's geo-areas record. Second, the records hold at least some town-specific facts for it, such as jobs done there, reviews from there, or service notes for that town. Sections come from the parent office stem, as the operator took. Town facts fill them. A picked town with no town facts gets logged as skipped for missing facts. It does not get a page with swapped names.

Unpicked towns stay named service areas on the office location page. They get no page.

**Cost.** Someone must mark page towns per client. That is real operator or client input at records time. Some towns that could rank get no page until marked. Adding one later is a record edit plus an IA change run. No Google loads are spent either way.

**Rejected.**
- 6c every listed town: Buffalo's records list 24 towns from one archived service page. The Buffalo office list includes Kaisertown and North Buffalo, which are Buffalo neighborhoods. Under 6c they would get pages competing with the Buffalo city pages. The lists hold names only, no per-town facts. Twenty-four unique pages cannot be written from one parent fact set without invented local color.
- 6e volume per town decides: volume measures how many people search. It does not measure whether a separate page is needed, and it does not supply unique content. Small-town Ads data sits at the 10-or-null floor, as Sanborn showed. A threshold would be invented. It also spends keyword-ideas calls per town to mostly rank towns by population.
- Keep the old town read rule: the operator took no town reads. It also produced nothing. On the 9 saved town reads, towns shared 2-4 hosts with the Buffalo top 10, which holds only 5 such hosts. At a 0-1 threshold almost every suburb in a shared metro fails. The rule spends loads to say no.
- Page for every picked town with no facts condition: that is 6c with a shorter list. The uniqueness requirement still fails on the facts available.

**Evidence.**
- repo (fork Findings, 2026-11-16): 9 saved Buffalo town reads share 2-4 non-directory hosts with the Buffalo "pest control" top 10. Zero would earn a page under the old 0-1 rule. Limit stated there: host proxy, not competitor marks.
- repo (fixture records): buffalo/business/locations/buffalo-ny/geo-areas.md in the worktree lists town names with one shared source, an archived bed bug page. It holds no facts that differ by town.
- operator (rounds 1-2 verbatim): town sections inferred from the office they fall under; pages must be unique; no town reads.
- practitioner (Whitespark, Darren Shaw, via fork round 1 merged notes, https://whitespark.ca/local-search-ranking-factors/, checked live 2026-11-16): location pages are worth building for a limited set of most important place names, not every served name. I rely only on the "limited set" stance.
- model-knowledge: pages that differ only by a swapped town name are doorway-shaped. A shared section layout is fine. Shared substance is the problem. Town-specific facts are the difference.

**Pitfalls.**
- A marked page town can cannibalize the office city page. The town page needs its own keyword cell ("<home term> <town>") under the existing duplicate check. Neighborhoods inside the office city should never be markable. They are the city page's own ground.
- "Town-specific facts" can decay into one token sentence per town. The IA stop should show picked towns and their fact sources, so thin picks are visible before pages are built.
- Clients may mark too many towns. The records step should not cap the count by rule. The facts condition is the natural brake, since facts must exist per town.
- Service-area towns with no page still need a home on the office page, so dropping town pages does not drop the towns from the site.

My strongest disagreement with the door is R1. The Labs label answers a different question than the operator asked. Test it cheap, but do not build the pick on it before it beats the model tag that costs nothing.
