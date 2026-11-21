# Design: local-recording-tie-rerecord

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

Exclusions: Q1 to Q3's writer and review lane text is area-facts-tied-to-topic's, merged 2026-11-19 (9197799f2); Q4's wireframe topic and Q6's research, prep and consumer items are not this leaf's.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a fresh model call is made because a model-facing input (writer-brief, website review lane) changed; it runs only under the covering grant, and it re-records, never hand-patches. The run is one capture invocation whose sessions run one after another because each step consumes the previous step's consumer state (one consumer working root, `createReplayConsumer`), the shared resource that forces serial order. The tie verdict is the reviewing seat's reading on the run this leaf makes anyway, recorded in its review.

## Leaf architecture

Owned surfaces: `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/` (replaced whole by the capture) and any expectation, in any test that reads `local/recording/`, that the new recording makes false (today `client-voice-spine.test.ts`, `local-area-facts.test.ts`, `area-facts-allocation.test.ts`; a capture from S1 reruns research on the live web, so S3 facts and S4 requests change) (B L8).

Grant (approved by the operator 2026-11-20 under need N1 and written into readiness.yaml): principal the capture's `claude -p` sessions under this host's Claude login; target the local capture case; operations one `capture-local.ts --case local` invocation from S1 (S1 research makes outside web calls), plus its cleanup of the mkdtemp evidence root; bound: at most 1 capture invocation, counting every invocation that reaches a paid session, whatever its outcome; nested: at most 7 sessions per invocation; last recorded cost $8.57 across 7 sessions (meta.json, 2026-10-09). Stop line: no second invocation and no hand edit of a recorded file without new approval.

Drop rule: if place-pages' area-facts-follow-the-place recapture of `local` from S1 lands on main after area-facts-tied-to-topic, that run is the re-record and this draft is not handed off; criterion 3 still runs, as a $0 read of the recording place-pages committed, by this door before the chart closes, recorded in forks/tie-rule.md (B L9).

Live run: 1 invocation, 7 sessions in series (shared consumer state above), last measured wall time 28.3 min (meta.json session wall_ms sum, 2026-10-09).

Sources: none. #724's completion owner is issue area-facts-tied (one completion owner per report, shapes.md); C's proposal to add #724 here is not taken.
