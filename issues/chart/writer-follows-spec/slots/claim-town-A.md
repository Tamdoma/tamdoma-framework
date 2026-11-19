# Fork notes, claim-rule and town-pages, slot A (2026-11-19, framework 1b553644e)

## claim-rule

Root: the writer has one claim rule (writer-brief § 5) but three other copies judge claims differently: location-page.md:184 ("Make no area claim beyond those rows"), the review lane website.md:28 (checks local claims only against `area_facts`) and content-writing-coverage (length). A loosened § 5 that the reviewer and the unit file still contradict is undone in the next phase. Fix class: § 5 is the one claim rule; the unit file and the review lane point to it.

Q1 picks.
- T1 (locked, decision 2): the § 4 subject paragraph lands verbatim. T3 (locked) lands, plus the same comment at extract-unit-specs.md:411 ("section word ceilings live in the section briefs").
- T2 (locked first step) lands verbatim in § 5.
- T4: lands, worded on framework fields. Served place: `inputs.primary_location` is the record that the business does this page's work there (decision 4, locked). `serving_office` drops (place-pages #710 owns per-route office). Place-itself closed list keeps "state and county, kind of place, seasons and weather" and sends everything else to `inputs.area_facts`; `pest_town_facts` drops (Buffalo-only).
- T6 (§ 7 names rule): lands. Needed so § 5's place rule and reviewer names have one home.
- T7: location-page.md:184 becomes "Area claims follow writer-brief § 5." Built without it, decision 4 is contradicted by the unit file the worker also reads.
- T8: lands in the #721 leaf (hero-minimal exemption, already recorded there).
- T9: review lane checks claims by writer-brief § 5 and loads `primary_location` and `reviews`; a town page's short shared passage is a repeat defect only when near-verbatim on a sibling, then reworded, never deleted; a quote is restored only from `inputs.reviews`. Built without it, the review lane removes trade knowledge and served-town lines the writer now writes (seed Suspected cause, contributing).
- T10: coverage line lands ("A section of one or two sentences is real copy; length is never a finding").
- T11: consumer-side, outside the charts.
Q2. U1 (delete `word_ceiling`): recorded only; T1 still names it as the usual length. U2-U5 (wireframe tagging, briefs, topic-card, zero-page topics): to wireframe-brief-control's INTAKE as findings. U6: `inputs.reviews` here (#720 leaf), sibling mark here (town-pages), `serving_office` to place-pages (#710). U7 (#709) to place-pages. U8 (design binding on short town sections): recorded only, untested, no artifacts. U9: forks/write-batch-budget.md.
Q3. One real write-batch run on synthetic specs: the 18-section service spec with topics needing trade knowledge and one topic needing a business fact no record holds. The reviewing seat reads: no section cut to its ceiling, trade knowledge written, the unbacked claim left out and listed under Open.

## town-pages

Root: sibling place pages share one stem and one topic set, and the writer cannot see that it is writing one of many. The stage that knows the stem's pages is `carry-wireframe-briefs.ts` (it maps route to stem). Fix class: that script writes the sibling mark once; the writer rule reads it.
Q1 pick. The carry script writes `inputs.page_brief.siblings`: the routes of the other pages that share this page's stem and set a different `primary_location`, `[]` otherwise. The § 4 town-page rule (T5's body without its Buffalo trigger) applies when `siblings` is non-empty: build on the page's own material (`primary_location`, its `area_facts`, its `reviews`), shared material at most two sentences per section with a link to the parent page, quotes only from `inputs.reviews` or naming the town, no repeat across a batch, length from own material. Parent page: the parent lock link Step 5c already adds to `inputs.internal_links`.
Rejected: T5's trigger (`serving_office` or route suffix: Buffalo-only field and a URL-shape guess); a similarity gate (standing design: no score stands in for a model's choice).
Q2. Lands alone. #709 (per-sibling section sets) and #719 (more own facts) make siblings differ in substance later; this rule makes them stop copying now (pilot: 4 of 52 shared sentences with T5).
Q3. The same real run carries two synthetic sibling town specs with their own `area_facts`; the reviewing seat reads both pages and judges each its own page, recording the reason. `siblings` itself is a script output proven by the carry script's own CLI test.
