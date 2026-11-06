# Territory map C: ranked-opening-run (#558)

## System view
- Stock: one earned `ranking.order` per city (in this network the same head in every city, client at rank 1), and the ranked runs printed on 11 pages. Flows: `build-providers` ranking, planning of `client_link` rank placements, prep briefs, writer window choice, assembly and verify ranked checks.
- Broken loop: #544 gave writers permission to start at any rank, but no producer assigns a window and no check compares printed runs across pages. Writers default to rank 1, repetition passes every gate, and the operator is the first detector. Permission without assignment is the defect, not writer error.
- Hard fact: a contiguous run that must include rank 1 always starts at rank 1. Window assignment can fix only pages without that duty. Any fix for planned pages must touch run length, the include-client rule, or contiguity. Reordering earned ranks is off the table (locks).

## Forks

### F1. Planned pages where the client is rank 1 (3 of the 6 repeated lists)
- O1. Vary run length only (for example 1-2, 1-3, 1-5). Keeps both rules. Cost: the opening names stay identical as far as the shorter run goes, so it meets the expected behavior only if "identical opening run" means the whole run. Later risk: length becomes a fake-difference dial and very short top-N pages read thin.
- O2. Drop contiguity: print selected true ranks with gaps (1, 4, 5). Cost: rewrite of `rankedListItems` start-plus-index indexing and every caller, gapped numbering in rendered HTML, and a cherry-picking look when providers between printed ranks vanish. Reject.
- O3. Fewer forced rank pages: planning stops giving every review site a rank placement, so fewer pages carry the include-client duty and the rest get free assigned windows. Cost: the link-placement and anchor mix change, which is a link-strategy decision, and already planned networks change only on replan.
- O4. Accept the identical start on planned rank-1 pages and fix only the rest. Cost: 3 of the 6 reported lists stay as they are, against the stated expected behavior.
- Pick: O3 if the link strategy allows it, plus O1 length variation on the rank pages that remain. Reason: it removes the rule that forces sameness at the producer (planning) instead of faking difference in the list. If every review site must keep rank placement, no honest option meets the expected behavior for these pages and that limit must be stated, not engineered around.

### F2. Who picks the window on pages without a client link (the other 3, plus future pages)
- O1. Prep assigns each ranked page a window (start and length) in its brief, spread across the network per city order. The writer prints that window and assembly checks the printed start against the brief.
- O2. Writer instruction only ("vary your window"). Already the de facto state: writers chose rank 1. Reject.
- O3. A network gate that compares opening runs across pages and blocks repeats. Cost: a new late judge and repair loop for a choice nobody upstream made. The operator already rejected a content-release blocker here. Reject.
- Pick: O1. Reason: the choice gets made once, by the producer that already knows every site and page, and the existing assembly check enforces the brief like it enforces other brief fields. Later risk: a brief window field becomes one more contract writers can violate, so assembly must refuse a wrong start from day one, or assignment decays into advice the way #544 permission did.

### F3. What assignment can promise when the order is short
- With an order of length L and run length k there are only L-k+1 possible starts. Eleven ranked pages against one city order will collide on starts no matter the scheme.
- O1. Assign start and length together, rotating both, so collisions share at most a prefix, not the same run. O2. Assign start only and leave length to the writer, which reintroduces writer defaulting on half the window.
- Pick: O1, with the promise stated as "no two pages print the same run" where the order allows it, not "no shared opening names", which short orders make impossible. What counts as the banned repetition (whole run, first four, first two) is Q1.

### F4. Which surfaces get assigned windows
- `page-kind-comparison.md` tables the same kind of contiguous run with no ranked check behind it. Assigning windows to `topn_list` only moves the identical head to comparison tables.
- Pick: brief assignment covers both page kinds that print a run of `ranking.order`. Cost: comparison has no assembly enforcement today, so its window stays advice unless a check is added, or that residual is accepted in words.

### F5. Repair of already written networks (lock 7a)
- Reader-side repair cannot rewrite a printed list. A window assigned in prep changes a page only when content is rerun, and an F1-O3 placement change needs replanning first.
- Pick: state it that way. Existing networks repair on the rerun they already need for the handwritten workaround. No transform of written bodies.

## Practitioner questions
- Q1. What exact repetition is banned: identical first four names (the report), identical whole run, or any shared opening pair? F1-O1 and F3 pass or fail on this answer.
- Q2. Must every review site keep a rank placement for link value, or can some review sites take footer or home placement (F1-O3)? What does that cost the anchor mix?
- Q3. Is the client rank 1 in every city earned per city, or is one operator ranking applied across cities? If applied, the shared head is upstream of every page rule.
- Q4. What is the shortest ranked run that still reads as a credible top-N page? This bounds F1-O1 and F3 lengths.
- Q5. Do page titles or subjects promise "top" or "best", which would make a window starting at rank 5 read as a bait and switch even with the range stated in words?

## Pitfalls
- Assembly ties `ranked_list_excludes_client` to `planned_topn_slug` only, so non-planned windows may exclude the client entirely. Assignment must not quietly reintroduce an include-client expectation there.
- The planned page is one hashed top-N slug per review site, and every review site gets one. The forcing count is the number of review sites, not the number of cities.
- A per-site rotation that cannot see other sites will re-collide. Prep iterates all sites in one run, so a network-wide rotation per city is possible there. Verify before designing around it.
- Assigned windows interact with the methodology duty to name the client's evidence even when the client is outside the printed window. Existing behavior, but assignment makes it common instead of rare.
- Proof must run the real chain (prep, writer fixture or assembly, verify) on a multi-review-site network with the client at rank 1, and count printed opening runs. A unit test of the assignment function proves nothing about writer compliance.

## External operations
- None. No API, deploy, or external call in any option, so no proof call is owed. The proof above is local.

## Evidence (read 2026-11-05)
- Operator tier: INTAKE.md (#558 report, 6 of 11 lists, operator rejection), signposts Taken (1a systems lens, 5a no new judge, 7a repair on rerun), prior chart ranked-data Taken 3b (window contract from #544, stated rank-1 limit).
- Inspected code, better than training: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` section LLM Template (run is the writer's choice, planned page includes the client's rank) and `page-kind-comparison.md` same section (table prints the same run).
- Inspected code: `.claude/skills/_shared/libraries/ranked-list.ts` `rankedListItems` (one provider `<ol>`, start from `<ol start>`); `.claude/skills/write-satellite-content/scripts/assemble-page.ts` topn_list block in assembly (contiguity by `order[start - 1 + index]`, `ranked_list_excludes_client` only when the slug is `planned_topn_slug`); `verify-network.ts` finding-kind map (ranked kinds exist, no cross-page run comparison).
- Inspected code: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (brief copies `provider_context` geography and `planned_topn_slug` from the link plan, no window field; iterates all sites); `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` placement loop (every `review_or_comparison` site gets placement `rank` with one hashed top-N slug); `link-allocator.ts` `allocateSiteLinks` (rank link sits on the client item only).
- Inspected code: `.claude/skills/arch-discover-providers/scripts/build-providers.ts` `buildProviders` and `rankGeography` (order is sorted evidence per city, operator ranking applied when supplied).
- Closed leaf `issues/closed/ranked-provider-lists/ranked-list-window/brief.md` sections What, Why, Done-criteria (#544 delivered windows, assigned nothing).

## Fog
- Whether sites 5, 6 and 7 sit in one city or several cities sharing a head. F1-O3 helps either way, but a per-city cap idea inside O3 depends on it, and I did not inspect the client network.
- Typical `ranking.order` length and minimum provider counts in live networks, which set the real collision math in F3.
- Whether the 11 counted lists include comparison tables, which sets the true scope of F4.
- Whether any subject or title wording already promises a from-the-top list, which would bound legal assigned starts per page (Q5).
