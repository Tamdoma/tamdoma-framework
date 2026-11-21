# Merged map and fork notes: tie-rule (A, B, C), 2026-11-19

Sources: map-A.md, map-B.md, map-C.md (blind). Tags name the slots that wrote the point.

## Facts

- Framework writer-brief has no area rule; four unit copies say where rows come from, none says how a row is used: location-page.md:184, service-page.md:254, core-homepage.md:136, core-contact.md:139 (A,B,C).
- location-page.md:175 template slot `[Area context from inputs.area_facts]` invites a standalone line (A,B).
- The defect reproduces on the framework's own recording: local/recording/snapshots/s5/pages/location-pages/summit.md:56 "In 1773, residents changed the community's name ..." (B,C; A checked).
- Review lane website.md:29 step 8 checks area numbers only; :33 step 12 makes an uncovered required topic a brief miss, so a reviewer would restore a left-out trivia row (B,C).
- assemble-wireframes.ts:281 appends `Local facts about <area>, this page's own area` (landed by page-briefs-name-their-area); consumer operator topics ask the same (A,B,C).
- No framework text drops facts for sentiment; place-pages Taken 4 keeps negative facts (A,B,C).
- No test or hash ties a recording to instruction text (B; A grep). Website happy specs carry no area_facts (A,B,C). Local S5 write and S6 review are the only recorded stages with area_facts (B,C).
- writer-follows-spec drafts (#721 D2, #722 T2/T4/T6/T9) rewrite § 5, the unit copies and website.md; they are another door's unhanded drafts (A seat t2dd), so no leaf folder exists to name in blocked-by (A).

## Q1 Where the rule lives and which leaf carries it

- 1a One paragraph in writer-brief § 5 plus the location-page.md:175 slot reworded; unit copies untouched (their sourcing rule stays true); its own leaf, no blocked-by (A). Cost: the later #721/#722 rewrite of § 5 must keep it.
- 1b Fold into the #722 draft so one capture covers it (B). Blocked: that draft is another door's chart; this door cannot edit it.
- 1c Sequence after writers-write-full-unique-pages (C). Blocked: no leaf folder exists to name in blocked-by, and preflight refuses a missing target.
- 1d Edit the four unit copies (rejected by A,B,C).

## Q2 What the rule says

All three: a row is used only tied to the page's main topic; a row that cannot be tied truthfully is left out; the tie adds no claim about the place beyond the row and records (B,C anti-fake-bridge); flattery is not the test (B,C); left-out row ids and reasons go under Open in Handoff Notes (A,B,C); applies to research and folder rows and every section and unit type (B,C); a section with no tieable row is written from what the records give, no invented local fact (C).

## Q3 Review lane

- 3a Edit website.md step 8 (a passage stating an area row with no link to the page subject is tied honestly or removed) and step 12 (an area topic left uncovered because its rows could not be tied, with rows named under Open, is not a brief miss) (B,C; A adopts after B,C).
- 3b Writer only (A's map). Withdrawn: step 12 undoes it.

## Q4 Wireframe topic text (assemble-wireframes.ts:281)

- 4a Leave it; § 5 limits every topic, framework and operator alike (A,B).
- 4b Reword the topic in a deterministic leaf (C). Cost: a second copy of the rule, ia-spine pin and fixtures change, operator topics still ask the old way.

## Q5 Proof and recordings

- 5a No paid call: the tie is a model choice, read not tested; function proof is the rendered worker and review contexts carrying the rule; the report records the recording investigation: local S5/S6 are replayed by local-area-facts.test.ts, whose property (review corrects or removes a planted year) holds either way, so they stay; place-pages' planned local S1-S7 recapture refreshes them later; unproven: the tie on a real run (A).
- 5b One paid write-batch plus review run under an N1 grant with tieable, trivia-only and unflattering rows (C), or ride #722's capture (B). B and C read the recorded-output rule as making S5/S6 stale.

## Q6 Out of chart

Research steering of local-facts.md toward service-relevant facts (B,C: out; record for place-pages). Prep sentiment drop: no framework change (A,B,C).

## Differences

- Q1: B fold into #722, C sequence after it, A separate leaf now.
- Q4: C reword the topic.
- Q5: B and C want a fresh run; A none.
