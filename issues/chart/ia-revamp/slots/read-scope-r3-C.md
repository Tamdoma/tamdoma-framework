# Read-scope round 3 notes, slot C

## R1b No provider-seeking term in a group

**Pick.** Add a bounded variant pass between grouping and writing phrases. It reuses the pieces already in the keyword skill: the grouping model, volume tasks, the `search-volume` command, and saved answers. Steps:

1. The grouping model tags provider-seeking terms, as taken in round 2. For a service group with none, it also writes variant candidates into `groups.yaml`, at most 3, ordered most commercial first. The model builds them. It can form provider nouns ("mosquito exterminator", "wasp removal company") that a suffix script cannot. One candidate can be a "near me" form. City-word forms are written per office, because a Buffalo city phrase is not a Niagara Falls candidate.
2. A script collects variant candidates with no saved volume and writes one `search-volume` task per office Ads location code. The skill runs the existing command exactly as it already runs it for omitted record phrases, and logs the cost line. Batching matters: one task per office code, never one call per candidate.
3. The phrase script picks per office. Highest reported volume wins when it is at least one Ads bucket above the rest. If every candidate is null, or all sit in the same bucket, including all at the 10 floor, volume has ranked nothing. Then the model's written order wins, first candidate, marked `unknown_volume: true`, with the variant hunt listed in the log.
4. The service is read with that term if it makes the cap. Nothing is skipped, as taken.

**Read and target.** Same term. The variant becomes the head term for that office. The read searches it at the office place. The page targets it. If the winning variant already contains the city word or "near me", downstream code must not append the city again in the keyword cell. The cell would read "bed bug exterminator buffalo buffalo". Name that guard for the IA leaf. I do not back reading a commercial variant while the page targets the informational top term. Wireframe evidence would then describe a result list the page is not built to enter.

**Cost.** One extra `search-volume` batch per office, only when a group needs variants. Buffalo runs 3 office tasks in the worst case, at the existing per-task price. The bigger cost is skill flow: grouping no longer ends the paid calls, so `groups.yaml` gains a variant section and the build order gains one loop. Also accept the target cost: the page now aims at a phrase that may report 10 or null searches. That is the operator's trade: a commercial phrase nobody counts beats an informational phrase with counted volume.

**Rejected.**
- Script-built candidates only (add city, add "near me", add "company"): a script cannot derive the provider noun of the next industry. City suffixes also read directory-heavy, from round 2 evidence.
- Model candidates with no volume check: the whole keyword phase is volume-led. An unchecked invented phrase can be a phrase no person types.
- Volume checked at state or area code when the office code returns null: taken volume is per office. A state number for a city phrase is a different market wearing the same words. State-level region phrases returned null in proof P35 anyway (design record, read round 1).
- Skipping the service when all candidates are null: taken against by the operator in round 3. It also deletes merge and wireframe evidence for that page.
- Treating 10 as a measured win over null: 10 is the Google Ads floor bucket. It can mean 1 search. The existing head-term code already treats within-one-bucket gaps as no win (headTerm in keyword-research.ts, worktree). Keep that logic.

**Evidence.**
- operator (round 3 verbatim): do not skip; find the best most commercial option, for example service + city, or another variation that is the same. Source: read-scope.md, Operator round 3.
- repo: the existing volume loop already exists. The keyword skill writes `volume-tasks.json` for phrases missing from ideas answers and runs `bun run integration dataforseo search-volume` on it (subroutines/discovery/keyword-volume.md and cutIdeas in keyword-research.ts, worktree). The variant pass is a second use of that loop, not a new mechanism.
- repo: head-term fallback already exists for no measured winner. When the top volume is null, the code returns the record phrase with `unknown_volume: true`. My pick changes only what fills that slot in the no-provider case: the model's first variant instead of the record phrase.
- repo (round 2 consult fact, restated in read-scope.md Consult round 2): D's Buffalo switches show provider forms exist in groups at lower volume (ant exterminator 90, rat exterminator 20). Groups with no provider form at all should be rare. The variant pass is a backstop, not the main road.

**Pitfalls.**
- The model can drift the service. A variant for carpenter ants must not become general ant control. The group-terms instructions must fence variants to the same offering, and head-term changes show at the IA stop, where a drifted term is visible.
- `check-groups` today refuses any term that is not a candidate (checkGroups in keyword-research.ts, worktree). Variant terms need their own checked section in the shape. They must not be smuggled into assignments before their volume exists.
- A city variant picked at one office can leak to another office's head pick. The phrase script must refuse a variant naming a different office's city.
- The thin-read backstop is weak here. The settings bar is 3 real competitors (D side note, Consult round 2). A guide-heavy read with 3 firms passes it. So a bad variant can read, pass thin, and still give weak evidence. The run log's variant list is the only early warning. State that, do not oversell the backstop.
- Unchosen candidates must not enter the grouped sum. They are constructed phrases, not observed searches. Only the chosen head joins the group's terms.

## R6 Geo-area pages

**Pick.** Rank by population first. Use search volume as reported demand, not as the rank. Gates, in order:

1. Eligibility. The geo area is a geo-areas.md row under its office. It is not inside the office city. It has facts in `facts/local.md`, checked by the existing `check-local-facts.ts`. A `NO_AREA_FACTS` place is out. It also needs a population statement among its entries (type `market`), sourced and dated. Town-specific facts stay required, per the round 2 consensus. Population alone is not enough: at least one other entry must exist, so the page has local substance to write from.
2. Rank eligible areas by that population number, biggest first. Build at most 10 geo-area pages per site and at most 5 under one office. Both numbers live in the keyword settings file as named defaults, next to the other caps.
3. Search volume still gets collected, cheaply, for reporting. One phrase per geo area: "<homepage head term> <geo area>", checked through the existing volume-tasks loop at the parent office's Ads location code, one task per office holding all its geo phrases. The number lands beside the geo area in phrases output with the usual unknown-volume meaning. It breaks no ties that matter, because exact population rarely ties. It shows at the IA stop so a high-population, zero-demand pick is visible.

**Where the population number comes from.** The framework already has the step. `write-research-voc` route `local` runs a local-facts pass over exactly these places: one place per row of each `locations/<city>/geo-areas.md` (libraries/local-facts.md, Method section 1, worktree). It writes `facts/local.md` with sourced entries. Entry type `market` covers local economy and housing facts, and a Census population statement fits that type with its excerpt and date. The local-facts method needs one added instruction: for each place, try an official source (Census first) for population. No new skill, no new integration. The IA model reads the statements and ranks, and the ranked list with sources shows at the IA stop.

**Cost.** Counts of pages are capped, but facts research already runs per geo area in the local route, so the added research is one population lookup per place inside a pass that exists. The real cost is format softness: population is a sentence in an entry, not a numeric field. No script can rank it. The smart IA model extracts and ranks, which is consistent with IA deciding pages, but the ranking is only as checkable as the log table it prints. The door should require that table, with the population, source, and year per geo area, in the IA output. Do not add a numeric population field inside this fork. That is a local-facts format change, owned by the write-research-voc shape, not by read scope.

**Neighbourhoods inside the office city.** No page. They are mentioned on the office city and location pages, as the operator took for geo areas generally. The signal exists in the records: Buffalo rows write "Kaisertown (Buffalo)" and "North Buffalo (Buffalo)" in geo-areas.md. Note the current keyword script strips parenthetical text when it builds town places (officeTowns in keyword-research.ts, worktree). That stripping deletes the in-city signal. Keep the raw row text for the IA gate. General rule: a geo area that is part of the office city, or wholly inside another eligible geo area that got a page, gets a mention on that page, not its own page. A smaller village inside a large town is the same case one level down.

**Rejected.**
- Grouped search volume at each geo area's own Ads code as the rank: it needs one keyword-ideas or large search-volume task per geo area (24 on Buffalo) to produce a number that mostly restates population with floor noise added. Sanborn showed the pattern: head terms all 0-10 at a small code, sums built from floor rows. Areas with no Ads code, or a code missing from one of the two DataForSEO lists, would drop out for a data-vendor reason, not a market reason.
- Explicit "<service> <geo area>" volume as the rank: most will report null or 10. It measures typed geo modifiers, while residents mostly search the bare term from inside the area. Round 1 and 2 settled this distinction for office cities. It applies the same way here.
- Population with no facts gate: the biggest suburbs get pages with nothing local to say. That breaks the operator's uniqueness rule and the round 2 consensus in one move.
- A Census API script or a new demographics integration: a new mechanism and a numeric pipeline, when the local-facts pass already does sourced per-place web research and has used Census sources in its recordings.
- Income or homeownership weighting: the right extra factor depends on the industry. Pest control wants houses. A med spa wants income. Any weight written now is invented for clients not yet seen.
- Every eligible geo area gets a page: Buffalo has 24 rows. Even with facts, 24 unique local pages is a build and maintenance load the caps exist to prevent.

**What when data is missing.** No Ads code for a geo area: no effect under this pick, because ranking does not use the geo area's own code. The reporting volume uses the office code and the geo name inside the phrase. Volume null or 10: reported as unknown, the page decision is unchanged. Population not found after the local-facts pass: the area is unranked and gets no page in this build, listed in the IA log with its sources tried. It stays mentioned on the office pages. A later facts refresh can rank it.

**Evidence.**
- operator (round 3 verbatim): geo areas are predetermined in the shared business folder; do search volume or demographic analysis to do the biggest ones; location and office service pages mention them. Source: read-scope.md, Operator round 3.
- repo: `write-research-voc` local route already researches every geo-areas row into `facts/local.md` before IA, with `check-local-facts.ts` printing `NO_AREA_FACTS <place>` per place with no entry (libraries/local-facts.md, Method sections 1 and 4, and Facts file format, worktree). Entry types include `market` for local economy and housing facts. There is no population field and no numeric demographics anywhere in that format. That gap is why my ranking is model-read, not script-counted.
- repo (Consult round 2 summary in read-scope.md): town-specific facts required (B, C, D); neighbourhoods inside the office city should not get town pages (C, D); D proposed facts in `facts/local.md` with the NO_AREA_FACTS check and up to 10 per site.
- repo (Findings in read-scope.md): the old read-based test was empty in practice. Nine saved Buffalo town reads shared 2-4 hosts with the Buffalo top 10 against a 0-1 bar, so zero pages. A size-based rule replaces a test that only ever said no.
- model-knowledge: Google Ads volume at suburb-sized location codes is modelled from sparse data and floored at 10. It tracks population closely while adding bucket noise. Population from Census is the straighter measurement of "biggest".

**Pitfalls.**
- Population figures must be like-for-like. A town's Census population and a village's population describe different boundary kinds, and ZIP-based figures describe neither. Require one source family and one vintage per client in the log table. Mixed sources make the ranking look precise while comparing unlike numbers.
- Nested areas double count residents. Williamsville sits inside Amherst. If both rank, the containing area's page wins and the nested one becomes a mention. The IA log should name nested drops so the operator sees the choice.
- Population is not customer density. Existing customers cluster by where the firm already works, which lives in client records, if anywhere. The IA stop is the correction point. Do not invent a density input now.
- A facts reuse run can leave old entries with no population statement. Under this gate those areas go unranked. That looks like a silent page loss unless the IA log lists them. Require the list.
- Geo-area pages under the 10/5 caps still each need a keyword cell that does not collide with the office city page. The existing keyword duplicate check owns that. The cell is "<homepage head term> <geo area>" even when its volume is unknown.

Bottom line for the operator: on R1b, let the model invent at most 3 commercial variants and let the existing search-volume batch judge them, model order breaking null ties, and keep read and target as that one term. On R6, biggest means population, collected by the local-facts pass that already exists, gated on real per-area facts, capped at 10 per site and 5 per office, with in-city neighbourhoods as mentions only.
