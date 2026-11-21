# Tie area facts to the page's topic

## Question

Q1. Where does the tie-in rule live, and which leaf carries it?
Q2. What does the rule say?
Q3. Does the review lane enforce it?
Q4. Is the wireframe's appended `local-area` topic reworded?
Q5. How is it proven, and what happens to recordings made under the old instructions?

### Carries

Lock: forks/seed-decision-724.md. Signposts: forks/signposts.md `## Taken` (3a, 4a, 5a, 6a, hard limits). Related: issues/chart/writer-follows-spec/forks/town-pages.md and slots/leaf-drafts/ (#721 D2, #722 T2/T4/T6/T9); issues/chart/place-pages/forks/area-facts.md and slots/leaf-drafts/area-facts-follow-the-place/ (#719 recapture of local from S1).

## Findings

Notes: slots/map-A.md, map-B.md, map-C.md (blind), merged in slots/tie-rule-merged.md; rebuttals slots/tie-rule-rebuttal-B.md, tie-rule-rebuttal-C.md. All inspected on main 9a0712d9a, 2026-11-19 (better-than-training tier: repository files).

- Writer side: framework writer-brief.md has no area rule. Four unit copies state only where rows come from: location-page.md:184, service-page.md:254, core-homepage.md:136, core-contact.md:139. location-page.md:175 holds the slot `[Area context from inputs.area_facts]` (A,B,C).
- The defect is on the framework's own recording: local/recording/snapshots/s5/pages/location-pages/summit.md:56 and review/after/location-pages/summit.md:56 ("In 1773, residents changed the community's name from John Day's Bridge to Chatham."), review/after/service-pages/sports-injury.md:47, post-surgical-rehab.md:43 (B,C; A checked summit.md:56).
- Review lane: write-review-copy/subroutines/lanes/website.md:29 step 8 checks area numbers only; :33 step 12 makes an uncovered required topic a brief miss, which restores a left-out row (B,C).
- Wireframe: arch-create-wireframe/scripts/assemble-wireframes.ts:281 appends `Local facts about <area>, this page's own area` (contract kit/contracts.md:202, pinned ia-spine.test.ts:4451-4452). Consumer operator topics ask the same in their own words (A,B,C).
- No framework text drops facts for sentiment; place-pages area-facts Taken 4 keeps negative facts (A,B,C).
- Recordings: no test or hash ties a recording to instruction text (A,B). Website happy specs carry no area_facts (summit.yaml:110). Local S5 write and S6 review are the only recorded writer and review stages with area_facts, and S6's output keeps the standalone line the new rule forbids (B X6, C Q5). local-area-facts.test.ts replays S6 and passes whether the planted year is corrected or removed (C).
- capture-local.ts `--from S<n>` resumes only on an intact evidence root under a fresh mkdtemp (capture-local.ts usage text); no root from 2026-10-09 survives (A probe: no match under /tmp), so a re-record starts at S1. Last run's sessions cost $3.98, $0.51, $0.98, $1.13, $0.44, $0.88, $0.63 (local/recording/meta.json, recorded 2026-10-09); S1 research makes outside web calls.
- Overlap: writer-follows-spec and place-pages are this door's own charts (seat A t1xr), outside this session's handed list; their leaves are unwritten drafts, so no leaf folder exists to name in blocked-by (shapes.md Preflight: refuse a missing blocked-by target) (A, corrected by B X1). #722 T9 also rewrites website.md (C).

Peer positions: B first wanted the rule folded into the #722 draft (withdrawn, handed-list limit); C wanted sequencing after it (withdrawn, no leaf folder). B and C held that S5/S6 are stale under standing-design's recorded-output rule; A's map said they could stay (withdrawn).

## Taken

A's picks under full autopilot, 2026-11-19, not operator words.

1. Q1: one separate paragraph in writer-brief § 5, restating no sourcing rule, so a later rewrite of "the area rule" does not cover it; location-page.md:175's slot reworded to area facts tied to the page subject per § 5; location-page.md:184, :241 and the other three unit copies untouched (their sourcing rule stays true). Own leaf, no blocked-by. Signposts 3a, 5a. Rejected: four unit copies (drift; #721 D2 collapses them), folding into #722 (outside the handed list), sequencing after #722 (no leaf folder to block on).
2. Q2: the rule says, citing lock #724: an `inputs.area_facts` row is used only where it bears on the page's main topic, meaning what it tells a reader with this page's problem, or about doing this work in this place; a grammatical bridge that sets the service name beside a founding date or name origin is not a tie (C); the tie adds no claim about the place beyond the row and the records (B,C); a row that cannot be tied truthfully is left out, and its id and a short reason go under Open in Handoff Notes; whether a fact flatters the place is not the test; it binds research and folder rows in every section and unit type, and a folder row's text is still used as written, the rule deciding only whether and where it sits (B X5); a section whose rows are all left out is written from what the records give, with no invented local fact (C).
3. Q3: website.md step 8 adds: a passage stating an area row with no link to the page subject is tied honestly from the row and records, or removed, with an `## Edits` row; step 12 adds: an area topic left uncovered because its rows could not be tied, with those rows named under Open, is not a brief miss (B,C). Reason: step 12 otherwise restores the trivia.
4. Q4: the wireframe topic stays. § 5 limits every topic, framework and operator alike, with one definition; rewording adds a second statement and still leaves operator topics asking the old way (A,B). Signpost: removing over adding. Standing dissent C: reword it at the producer in a $0 leaf (slots/tie-rule-rebuttal-C.md Q4).
5. Q5: split per signpost 4a. Leaf area-facts-tied-to-topic ($0): proof is the reviewing seat reading the rendered write-batch worker context (`_shared/scripts/inject-context.ts --render`) and the website review lane text for the rule; the tie itself is a model choice, read not tested (standing-design model-choice line), and the leaf states it is unproven on a real run. Leaf local-recording-tie-rerecord: one `capture-local.ts --case local` from S1 on main after the first leaf lands, under an operator-approved N1 grant; the reviewing seat reads the re-recorded S5 and S6 pages and records whether each used row is tied and each left-out row is named; it stays a chart draft until the operator approves the grant. If place-pages' area-facts-follow-the-place recapture lands after the first leaf, that run is the re-record and this draft is dropped. Rejected: keeping S5/S6 as valid (B X6, C), riding the #722 capture (outside the handed list), `--from S5` (no evidence root).
6. Off route: wireframe topic reword (Q4); research steering of write-research-voc local-facts.md toward service-relevant facts (B,C, recorded for place-pages); a prep "never drop for sentiment" line (no framework text drops; place-pages Taken 4); rewriting the consumer's written pages (signpost 6a).

Binding avoidance mechanisms: left-out rows named under Open (silent loss); bridge and no-new-claim wording (fake ties); step 12 exception (reviewer restoring trivia); no script check on page prose (signpost 3a, standing-design model-choice line); separate paragraph citing #724 (later rewrite dropping it).

```text
writer-brief § 5                     website.md
+--------------------------------+   +----------------------------+
| ...facts only from records...  |   | 8  area numbers + tie or   |
|                                |   |    remove an untied row    |
| Area facts (lock #724): tied   |   | 12 untied rows named under |
| to the page topic, else left   |   |    Open: not a brief miss  |
| out and named under Open       |   +----------------------------+
+--------------------------------+
```
