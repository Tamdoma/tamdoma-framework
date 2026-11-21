# Map A: area-facts-in-context (2026-11-19)

## Surfaces (better-than-training, inspected 2026-11-19 on main 9a0712d9a)

- S1 `.claude/skills/write-content/libraries/writer-brief.md` § 4 "Page job" and § 5 "Facts only from records": no area-fact usage rule. The consumer's local § 5 "The place itself" bullet (intake) is not on framework main.
- S2 Area rows sentence, four copies, sourcing only (no usage rule): `subroutines/units/location-page.md:184`, `service-page.md:254`, `core-homepage.md:136`, `core-contact.md:139`.
- S3 `location-page.md:175` template line `[Area context from inputs.area_facts]` in `location-intro`: invites a standalone context line.
- S4 Wireframe request: `arch-create-wireframe/libraries/section-patterns.md:36` (`local-area`: "Nearby towns, neighbourhoods, landmarks and local market content"); `arch-create-wireframe/scripts/assemble-wireframes.ts:281` appends topic `Local facts about <area>, this page's own area` (contract `arch-create-wireframe/kit/contracts.md:202`, pinned by `hooks/tests/ia-spine.test.ts:4452` and ia-spine wireframe fixtures). It asks for facts about the place with no link to the page subject. The consumer's `overrides.yaml` operator topic says the same in consumer words.
- S5 Prep: `extract-unit-specs.md` Step 5b decides area-using units and runs `allocate-area-facts.ts` (#719, place-pages chart). No framework text drops facts for being unflattering (grep "unflattering|badly|own town" over write-content, arch-create-wireframe, write-research-voc, write-batch: no hit). The intake says that drop came from consumer handoff wording.
- S6 Review: `write-review-copy/subroutines/lanes/website.md:29` checks area numbers, dates and names against `area_facts`; nothing on usage.

## Forks

F1 Where the tie-in rule lives.
- 1a (pick) One rule in writer-brief (carried to every write-content worker), applying to every `inputs.area_facts` row on every unit: use a row only tied to the page's main topic (decision text); a row that cannot be tied is left out and named under Open in Handoff Notes with its id and why. Plus S3's template line reworded to tied area facts. Reason: one definition reaches every area-using unit; fixes at the writer, where standalone lines are written (signpost 3a).
- 1b Add the clause to each of the four S2 copies. Rejected: four copies of a model rule drift; writers-write-the-spec-sections' D2 already plans to collapse them.
- 1c Also reword the wireframe topic (S4). Open: it is where the subject-free request is created, but a writer rule already covers both the framework topic and any consumer operator topic; rewording adds a second statement of the same rule. Pick: no, unless a peer shows a writer reading the topic as overriding the brief.
F2 Review lane (S6) gets a usage check? Pick no: signpost 3a, removing over adding; the reviewer is a model and the decision is about writing.
F3 Proof. The tie-in is a model choice (standing-design model-choice line): the writer decides, on the row and the spec's topic, recorded in the page plus Handoff Notes Open for left-out rows. No paid call is bought for a choice. Function proof: a write-batch render (`_shared/scripts/inject-context.ts --render`) for an area-using unit carries the rule. Existing recordings: website happy has no `area_facts` (summit.yaml:110 notes "not allocated"); local S5 write output is consumed by S6 review tests (`local-area-facts.test.ts`) whose property (review corrects area numbers) does not depend on tie-in, so no re-record. Unproven and stated: the writer's tie-in on a real run.
F4 Overlap. writers-write-the-spec-sections (D2: move the four S2 copies to § 5) and writers-write-full-unique-pages (owns § 4 and § 5 rewrite) are leaf drafts in writer-follows-spec, not handed off, another door (A seat t2dd). File overlap only; no output consumed either way. No blocked-by. Risk: a later § 5 rewrite drops the sentence. Removal: the rule sits in its own short place in the brief with the decision cited, and the chart records the overlap.

## Pitfalls

- P1 "Left out" silently loses a sourced fact the operator wanted used: removed by naming each left-out row under Open with id and reason.
- P2 Writer forces a fake link ("Sanborn, renamed in 1866, also has bed bugs"): the rule says a fact that cannot be tied truthfully is left out; claim rules in § 5 already forbid unsupported claims.
- P3 Scope creep into allocation (#719) and the unflattering-drop (consumer wording): Off route with reasons.
- P4 A test pinning instruction wording: refused (function over form); proof is the render carrying the rule plus the reviewing seat's read.
