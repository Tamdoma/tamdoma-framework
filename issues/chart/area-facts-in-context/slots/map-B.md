# Map B: area-facts-in-context (#724)

Slot B, 2026-11-19. All paths are under `/home/ivan/Work/infra/tamdoma/framework` and were read on main at `9a0712d9a` unless a line says otherwise. Evidence tier: `read` = I opened the cited lines; `agent` = a Haiku Explore pass reported it and I spot-checked only the lines marked `checked`.

## Summary

- The framework's writer-brief holds no area rule today. The intake's "§ 5 place itself" and "§ 4 town-page" bullets exist only in the consumer's local copy and in the waiting #722 leaf draft. On main the rule is four copies in unit files plus one review-lane step, and none says how a row is used.
- The defect reproduces on the framework's own committed synthetic recording (S1 below), so it is not Buffalo-specific.
- One framework script appends a required topic that asks for town facts with no subject link (S6). With the review lane's "uncovered required topic is a brief miss" (S8), a writer who leaves an untieable row out gets it restored. That conflict is the fork that changes the build most (F3).
- Pick: no new script, no new gate, no allocator change. One rule sentence in writer-brief § 5 and one matching review-lane line, carried by the waiting writers-write-full-unique-pages draft so its one paid capture covers it (F1). If A keeps a separate leaf, it is one leaf blocked by that draft.

## 4. Live surfaces (read)

Writer side, states the area rule:
- S1 `.claude/skills/write-content/subroutines/units/location-page.md:184` "Area rows": content comes only from `inputs.area_facts`, research `statement` within `qualifications`, folder `text` "used as written", "Make no area claim beyond those rows." Nothing on use. Also `:118` (input line, pinned by `.claude/hooks/tests/research-route.test.ts:74-78`), `:175` (`[Area context from inputs.area_facts]` template slot), `:241` (validation: every area claim from a row).
- S2 `.claude/skills/write-content/subroutines/units/service-page.md:254` same sentence.
- S3 `.claude/skills/write-content/subroutines/units/core-homepage.md:136` same sentence.
- S4 `.claude/skills/write-content/subroutines/units/core-contact.md:139` same sentence.
- S5 `.claude/skills/write-content/libraries/writer-brief.md:23-29` § 4 "Page job" and § 5 "Facts only from records". No mention of `area_facts`, place or town. This is where the waiting drafts put the rule.

What asks for the facts:
- S6 `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts:279-281` appends `Local facts about <area>, this page's own area` to the page brief's `local-area` `required_topics`. Stated in `.claude/skills/arch-create-wireframe/kit/contracts.md:200-202`. Pattern text `.claude/skills/arch-create-wireframe/libraries/section-patterns.md:36`. Pinned by `.claude/hooks/tests/ia-spine.test.ts:4452,5355-5371`. Landed by closed leaf page-briefs-name-their-area.
- S7 Operator topics reach the spec through `overrides.yaml` `required_topics` (`.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts:173-174`, `assemble-wireframes.ts:128`, source kind `operator`). The Buffalo topic in the intake is consumer data.

Review side:
- S8 `.claude/skills/write-review-copy/subroutines/lanes/website.md:29` step 8 checks local numbers, dates and names against the page's `area_facts`. `:33` step 12: "a required topic the section leaves uncovered is a brief miss". `:12` loads `inputs.area_facts[]`. `.claude/skills/write-review-copy/SKILL.md:123` the four questions (sense, record, voice, brief miss). None asks whether a fact connects to the page subject.

Prep and producer, no usage rule and no filter:
- S9 `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:764-777` Step 5b. Area-using is decided by the section brief asking for "local area content" (`:768`).
- S10 `.claude/skills/write-content/scripts/allocate-area-facts.ts:46-66` scores by place, type spread and index. No sentiment or trivia filter. Quota 2 per non-location unit (`:43`).
- S11 `.claude/skills/write-content/kit/contracts.md:141-146` spec shape. A research row is the `facts/local.md` entry copied whole, so the writer sees `type` and `subject`.
- S12 `.claude/skills/write-research-voc/libraries/local-facts.md:38` "Gather a few solid entries per place", `:99` type list (history, landmark, neighbourhood, community, geography, market). Research has no steer toward the business's services.
- S13 `.claude/skills/write-batch/SKILL.md` holds no area rule. It renders write-content's unit and library text.

## 1. Forks

### F1. Where the tie-in rule lands, and in which leaf

- O1 Now, in the four unit copies S1-S4 plus S8. Could break: the waiting #721 leaf D2 moves those four copies into § 5 once, and the #722 leaf then replaces that text (`issues/chart/writer-follows-spec/slots/leaf-drafts/writers-write-the-spec-sections/design.md:23`, `writers-write-full-unique-pages/design.md:33-34`). The sentence is lost unless both drafts are also edited. It also buys its own paid re-record now (section 5).
- O2 A separate leaf blocked by writers-write-full-unique-pages, editing the § 5 "Place itself" text that leaf creates. Could break: nothing in text, but it changes the same writer render a second time, so it needs a second paid capture for one sentence, and it waits behind two parked grants.
- O3 Carry the sentence in the writers-write-full-unique-pages draft (not handed off): one added binding decision citing lock #724, one added done-criterion, read on the sibling-town capture that draft already records. No leaf of its own for the writer and review text.
- Pick O3. Reason: that draft already owns every file this needs (§ 5 place itself, every unit copy, `lanes/website.md` T9) and already records two sibling town specs with their own `area_facts` read by the reviewing seat. One capture, one edit of each file, and the rule cannot be dropped by a later rewrite. It gives up signpost 5a's one-leaf-per-outcome for this outcome. If A holds 5a, take O2 and state the second capture in its grant. O1 is the only option I would reject outright.

### F2. What the rule says

- O1 Use rule: a research row is used only in a sentence that also says what it means for this page's subject (what § 4 says the page is for: this service in this place, or the business's work in this place). The link is built from the row plus general knowledge of the subject as § 5 allows, and adds no new claim about the place. A row with no such link is left out. Whether the fact flatters the town is not the test.
- O2 O1 plus a form rule (no sentence may consist of the fact alone, or a position rule). Invites a script proxy later and is satisfied by gluing a clause on.
- O3 Require every allocated row to be used and tied. Forces invented links on name-origin rows.
- Pick O1. Reason: it is the operator's words and the intake's expected behavior, and it stays a model choice. Record of the choice: each left-out row id with a short reason under Open in Handoff Notes (`.claude/skills/write-content/kit/contracts.md:335`), an artifact the writer already writes.

### F3. The required topic that asks for town facts (S6, S7) against the leave-out rule

- O1 Leave S6 text as is. State in § 5 and in the review lane that the area topic is covered only by tied rows, and that a page with no tieable row covers it with what it has and names the rows under Open. That is not a brief miss.
- O2 Reword the appended topic in `assemble-wireframes.ts:281` to carry the subject link. Could break: a second copy of the rule in a script string, `ia-spine.test.ts:4452` and the committed wireframe fixtures change, and operator topics (S7) still ask the old way.
- O3 Both.
- Pick O1. Reason: the #721 section rule already says a section covers each topic "as far as § 5 allows", so putting the tie rule in § 5 limits every topic, framework-appended and operator-written, with one definition. The review lane needs the same limit in words, because step 12 (S8) is what restores the trivia.

### F4. Does the review lane enforce it

- O1 Writer rule only. Could break: the reviewer's brief-miss question undoes it (F3), and repair and rewrite paths have no second reader.
- O2 Review lane too: a passage stating an area row with no link to the page subject is a defect. The reviewer ties it from the row plus general subject knowledge when that is honest, else removes it, with an `## Edits` row. A removal that would empty a section is a rewrite of the section from what remains.
- O3 A script check. Rejected by signpost 3a and the standing-design script line: relevance has no one-right-answer source.
- Pick O2, inside the T9 edit the #722 draft already makes to `lanes/website.md`.

### F5. "Prep does not drop facts for being unflattering"

- O1 No framework change. Facts: no framework text or script filters rows (S9, S10), the intake says the drop came from operator-handoff wording, and place-pages Taken 4 already records "No script trivia or sentiment filter; negative facts stay" (`issues/chart/place-pages/forks/area-facts.md`, `## Taken` point 4).
- O2 Add a Step 5b sentence forbidding prep to drop rows. Guards a state the framework does not create, and changes prep's model-facing text (recorded S4 and S7).
- Pick O1, with the one clause in F2's wording ("whether the fact flatters the town is not the test") so the writer, who is the one choosing among rows, has the operator's test.

### F6. Supply of tieable rows (allocation and research)

- O1 Out of this chart. #719's leaf drops the quota for single-place units, so a town page holds every entry of its town and the writer picks the ones that tie.
- O2 Steer research (S12) toward facts that bear on the business's services (housing age, water, terrain, building types). Changes the research stage's model-facing input and needs a paid recapture with outside calls.
- O3 Weight allocation by `type`. A script deciding relevance by a keyword, already rejected in place-pages.
- Pick O1. Record O2 as a finding for place-pages (it meets B's kept dissent there on research tags). Consequence to state: until #719 lands, a page whose only rows are name-origin or founding-date rows ends with no local fact in `local-area`.

### F7. Scope of unit types

- O1 Every area-using unit (location, service-in-town, geo, homepage, contact), because the rule sits in § 5.
- O2 Town pages only (`inputs.sibling_place`).
- Pick O1. The intake's two pages are one `city_service` and one `geo_area`, and S3 and S4 carry the same rule text.

## 2. Practitioner questions

- Q1 What is "the main topic" on a geo or location page of a business with many services? "Pest control" ties to almost anything. Proposed answer: the tie must say what the fact means for a reader with this page's problem or for doing this work here. Read on a geo page in the proof, not only a service-in-town page.
- Q2 Do `folder` rows fall under the rule? They are the owner's words "used as written" (S1). Proposed: yes for placement (inside a passage about the work there), with the text itself unchanged.
- Q3 Is the tie itself a claim? It must not be: row plus general subject knowledge, conditional, no frequency claim about the place (#722 T4 wording, `writers-write-full-unique-pages/design.md:33`).
- Q4 Where is a left-out row recorded, and does `test-verify` or the review lane count it as a gap? (F2, F3.)
- Q5 Does the review lane tie or remove? (F4.)
- Q6 The 131 written Buffalo pages: rewrite is consumer-side (signpost 6a, #722 decision 6). Not a leaf.
- Q7 Do the synthetic sibling specs in the #722 capture hold one tieable row and one name-origin row each? They must, or the run shows nothing about this rule.
- Q8 Does `location-page.md:175` (`[Area context from inputs.area_facts]`, a fixed slot) survive #721's removal of fixed section lists? If it stays, it invites a standalone area block.

## 3. Pitfalls

- R1 Invented links: the writer manufactures a causal claim to keep a row ("founded 1866, so its old houses..."). Removed by F2's wording (no new claim about the place, leave out otherwise) and the review lane's existing record question on the same passage.
- R2 The reviewer restores left-out trivia as a brief miss. Removed by F3 O1 in the review lane text.
- R3 The rule is dropped when #721 D2 and #722 T4 rewrite the same text. Removed by F1 O3, or by O2's blocked-by.
- R4 A proxy check appears later (pest word in the same sentence as the fact, a count of standalone sentences). Removed by a done-criterion that names the decider (writer, then reviewer), the evidence (the spec rows and the page) and the record (Handoff Notes Open, `## Edits`), and says no script reads it.
- R5 Copies drift (four unit files, brief, review lane, wireframe topic). Removed by one definition in § 5, unit files pointing to it (#722 point 3), and F3 O1 leaving the script string alone.
- R6 Thinner town pages: fewer used rows means less own material, against #722 decision 5 ("its own page"). Removed in part by #719's no-quota allocation. Stays unproven until both land. State it in the leaf.
- R7 A formula tie repeated across siblings ("X's older homes mean..."). Covered by #722's batch repeat line and the review lane's cross-page repeat rule. Read side by side on the sibling capture.
- R8 Hand-patching S5 or S6 pages to look tied. Removed by the hard limit: re-recorded, never hand-patched.
- R9 The consumer's local writer-brief (with #722 edits) differs from the framework's. A `framework:update --overwrite` replaces it. Evidence only, no leaf action.
- R10 A deleted pin: `research-route.test.ts:74-78` needs `inputs.area_facts` in `location-page.md`. #721 D2 already keeps `:118`.

## 5. Proof

Recording facts (agent, 2026-11-19, two lines checked by me):
- The committed local recording reproduces the defect on synthetic data. `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/location-pages/summit.md:56` reads "In 1773, residents changed the community's name from John Day's Bridge to Chatham." (checked). `.../s5/pages/service-pages/sports-injury.md:47` puts an 1869 incorporation fact and a Bell Labs fact on a sports-injury page (checked). Recorded 2026-10-09 at `27e62d70`, `capture-local.ts --case local` (`.../local/recording/meta.json:3-5`, checked).
- This is the only committed writer or review recording whose specs carry `area_facts`. The website happy, rewrite and review recordings have none (agent, not checked).
- No test or hash ties a recording to instruction text. `hashes.json` covers only `voc/research.md` and `facts/local.md` and no test reads it. So editing S1-S5 or S8 turns nothing red (agent). Literal pins exist only on `extract-unit-specs.md` (Step 5b heading and script path, `website-writer-context.test.ts:295-311`), which no pick here edits.
- Tests on use: none. `local-area-facts.test.ts:79-86` checks one planted year value (agent).

What that means under the standing design:
- The writer text and the review-lane text are model-facing inputs of recorded stages S5 (writer) and S6 (review) of the local recording. The recorded-output rule calls for a fresh run, although no test would go red. Silent reuse is not allowed. So a paid re-record is needed, and it runs only under a grant.
- Cheapest way to get it: no capture of its own. Under F1 O3 the #722 draft's `capture-website.ts` sibling case is the one real run, with rows per Q7. The local recording's S5 and S6 are also stale for the same reason under #721 and #722, and place-pages already asks for a `capture-local.ts` recapture from S1 for #719 (`issues/chart/place-pages/CHART.md:60`). That recapture should run after the writer text lands so one run refreshes both.
- Done-criteria I would write:
  - C1 (text, read by the reviewing seat on the rendered write-batch worker): § 5 states the tie rule once, no unit file restates an area rule, the review lane states the same test and the not-a-brief-miss line.
  - C2 (model choice): on the recorded sibling run, the writer decides per row, on the spec's rows and the page's subject, and records left-out row ids with reasons under Open. The reviewing seat reads each used row's sentence and records in its review whether it is tied and why. No expected value, no case, no script.
  - C3 (function check only, if A wants one mechanical line): none new. Existing `check-review-edit.ts` invariants still pass on the re-recorded review.
- Stays unproven: behavior on a geo page with only untieable rows on a real 100-page batch, and R6.
- Deterministic work to split from re-record work (signpost 4a): none. No pick changes a script. So a refused paid launch parks the whole outcome, which is another reason to ride the #722 grant.

## 6. Overlap

- writer-follows-spec, writers-write-the-spec-sections (#721): moves S1-S4 into § 5 (D2). File overlap only, but it destroys an O1 landing.
- writer-follows-spec, writers-write-full-unique-pages (#722): writes § 5 "Place itself", points every unit file at § 5 and rewrites `lanes/website.md` (T9). This is where #724's text must sit. Under F1 O3 it is the same leaf. Under O2 it is a real dependency: the #724 leaf edits text that leaf creates and reads the capture it records. Its town-page rule ("leads with its own material ... its `area_facts`") pulls toward using rows, and #724 limits which rows. The two sentences must be written together.
- place-pages, area-facts-follow-the-place (#719): allocator and Step 5b. File overlap: none with the picks here. Not a dependency. It changes how many rows a page can choose from (F6, R6). Its `service_entries` list (Taken 3) is prep naming which entries are about a service. That is allocation evidence and does not replace the writer's tie test.
- place-pages, page-briefs-name-their-area: closed and landed. It created S6. F3 O1 leaves it alone.
- Chart order: signpost 1a puts this chart last for the reason above, and the picks here agree.

## Finding against the lock

None at the Fix bar. One consequence to record with evidence: applying the lock without F3 leaves the framework asking for town facts as a required topic (S6) while forbidding untied ones, and the review lane (S8 step 12) then restores them.
