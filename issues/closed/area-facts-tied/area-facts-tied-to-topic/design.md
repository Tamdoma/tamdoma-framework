# Design: area-facts-tied-to-topic

## Binding decisions, verbatim

### Seed decision #724, from issues/chart/area-facts-in-context/forks/seed-decision-724.md

## Operator decision (Ivan Juras, 2026-11-19)

"area facts have to be tied into the content so they're not sticking out on their own. They have to be in the context of the main topic of the page."


seed decision from Tamdoma/tamdoma-framework#724, taken at import on 2026-11-19, not asked, decided by ivanjuras

### tie-rule, from issues/chart/area-facts-in-context/forks/tie-rule.md

A's picks under full autopilot, 2026-11-19, not operator words.

1. Q1: one separate paragraph in writer-brief § 5, restating no sourcing rule, so a later rewrite of "the area rule" does not cover it; location-page.md:175's slot reworded to area facts tied to the page subject per § 5; location-page.md:184, :241 and the other three unit copies untouched (their sourcing rule stays true). Own leaf, no blocked-by. Signposts 3a, 5a. Rejected: four unit copies (drift; #721 D2 collapses them), folding into #722 (outside the handed list), sequencing after #722 (no leaf folder to block on).
2. Q2: the rule says, citing lock #724: an `inputs.area_facts` row is used only where it bears on the page's main topic, meaning what it tells a reader with this page's problem, or about doing this work in this place; a grammatical bridge that sets the service name beside a founding date or name origin is not a tie (C); the tie adds no claim about the place beyond the row and the records (B,C); a row that cannot be tied truthfully is left out, and its id and a short reason go under Open in Handoff Notes; whether a fact flatters the place is not the test; it binds research and folder rows in every section and unit type, and a folder row's text is still used as written, the rule deciding only whether and where it sits (B X5); a section whose rows are all left out is written from what the records give, with no invented local fact (C).
3. Q3: website.md step 8 adds: a passage stating an area row with no link to the page subject is tied honestly from the row and records, or removed, with an `## Edits` row; step 12 adds: an area topic left uncovered because its rows could not be tied, with those rows named under Open, is not a brief miss (B,C). Reason: step 12 otherwise restores the trivia.
4. Q4: the wireframe topic stays. § 5 limits every topic, framework and operator alike, with one definition; rewording adds a second statement and still leaves operator topics asking the old way (A,B). Signpost: removing over adding. Standing dissent C: reword it at the producer in a $0 leaf (slots/tie-rule-rebuttal-C.md Q4).
5. Q5: split per signpost 4a. Leaf area-facts-tied-to-topic ($0): proof is the reviewing seat reading the rendered write-batch worker context (`_shared/scripts/inject-context.ts --render`) and the website review lane text for the rule; the tie itself is a model choice, read not tested (standing-design model-choice line), and the leaf states it is unproven on a real run. Leaf local-recording-tie-rerecord: one `capture-local.ts --case local` from S1 on main after the first leaf lands, under an operator-approved N1 grant; the reviewing seat reads the re-recorded S5 and S6 pages and records whether each used row is tied and each left-out row is named; it stays a chart draft until the operator approves the grant. If place-pages' area-facts-follow-the-place recapture lands after the first leaf, that run is the re-record and this draft is dropped. Rejected: keeping S5/S6 as valid (B X6, C), riding the #722 capture (outside the handed list), `--from S5` (no evidence root).
6. Off route: wireframe topic reword (Q4); research steering of write-research-voc local-facts.md toward service-relevant facts (B,C, recorded for place-pages); a prep "never drop for sentiment" line (no framework text drops; place-pages Taken 4); rewriting the consumer's written pages (signpost 6a).

Binding avoidance mechanisms: left-out rows named under Open (silent loss); bridge and no-new-claim wording (fake ties); step 12 exception (reviewer restoring trivia); no script check on page prose (signpost 3a, standing-design model-choice line); separate paragraph citing #724 (later rewrite dropping it).

### Signposts: 3a, 4a, 5a, 6a (issues/chart/area-facts-in-context/forks/signposts.md)

Exclusions: Q4's wireframe topic and Q6's research, prep and consumer items are not this leaf's.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the change is model-facing instruction text only, so no script decides anything new. Whether a row bears on the page topic is the writer's choice and the reviewer's reading (model-choice line): the writer decides, on the spec's rows and the page's topic, and records left-out rows under Open in Handoff Notes, an artifact it already writes; no count, keyword or text match stands in, and no test holds an expected tie. The changed text is a model-facing input of recorded stages; the only recorded writer and review stages with `area_facts` are local S5 and S6, re-recorded by the separate draft leaf under its grant, so this leaf buys no paid call and states what stays unproven. No test pins the new wording (a test exists only as a done-criterion's proof or a red-first reproduction).

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-content/libraries/writer-brief.md` § 5: one added paragraph after the existing § 5 text, headed or opened so it reads as its own rule, citing lock #724. It restates no sourcing rule. A folder row has no `id` (`kit/contracts.md` area_facts shape, `allocate-area-facts.ts`), so its Open entry names its place and `source_path` (C).
- `.claude/skills/write-content/subroutines/units/location-page.md`: the `location-intro` template slot `[Area context from inputs.area_facts]` reworded to tied area facts per writer-brief § 5. "Area rows" (sourcing), the validation line "Every area claim comes from an `inputs.area_facts` row" and the input line `inputs.area_facts` stay (a hook test pins the input line). The purpose line "Emphasizes local landmarks and service area details from the records." stays: writer-follows-spec #721 rewrites the unit templates (B L5, exclusion).
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` steps 8 and 12.

Exclusions with owners: the four unit "Area rows" copies (writer-follows-spec #721 D2 moves them); `arch-create-wireframe/scripts/assemble-wireframes.ts` topic text (tie-rule Q4); `allocate-area-facts.ts` and prep Step 5b (place-pages #719); `write-research-voc` local facts (Off route); consumer repos (signpost 6a); recordings (local-recording-tie-rerecord).

State changes and consumers: writer-brief is in write-content `context_loading.always` (`write-content/SKILL.md:74`) and is injected into every write-content route, write-batch worker and targeted repair; write-review-copy loads it whole as its rule (`write-review-copy/SKILL.md`, `writer_brief_path`) and loads `lanes/website.md` for the website route. Render proof inputs (settled, run by A on main 9a0712d9a, 2026-11-19, exit 0, no consumer workspace): `bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/handoff.json --page 2` carries `## Library: libraries/writer-brief.md` (and `units/service-page`), `--page 3` carries `units/location-page`; `bun .claude/skills/_shared/scripts/inject-context.ts write-review-copy .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json website --page 1` carries `## Subroutine: lanes/website` and writer-brief (C, checked by A).

Cross-chart contract (recorded only, outside this session's handed list): writer-follows-spec's writers-write-the-spec-sections (#721 D2) and writers-write-full-unique-pages (#722 T4, T9) later rewrite § 5 and website.md; they keep this paragraph and the steps 8 and 12 additions.
