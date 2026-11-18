# Slot D leaf review: serp-wireframing handoff drafts

Read 2026-11-15: six briefs, readiness and state files, each design's Leaf architecture and Spine, the fork fills, the three ia-revamp briefs, `standing-design.md`, `shapes.md` § Leaf files. Twelve defects. Second-fill items K2', B3, K2a', K6', K3', K10', K4' are reflected correctly. K12' is not (L7).

## Blocking

### L1. Recorded-run bounds cannot cover the criteria (skill-revamp, readers-move, seo-planning-narrow, e2e: readiness `bounds`)

- Fails: each bound counts "every invocation of a skill this leaf records that reaches a paid model session". One wireframing run is a prep invocation, one per batch worker, and a finalize invocation. skill-revamp criteria 1, 8 and 4a need at least 11 against a bound of 4. readers-move criterion 7 alone is write-content prep, write-batch and write-review-copy, and criterion 8 adds three prep runs, against 3. e2e criterion 2 has five model stages (IA `targeted`, worker, finalize, SEO planning, write-content prep) against 3.
- Cited: `shapes.md` § readiness.yaml ("each repeat bound names its unit ... a nested unit is its own bound"). `.claude/workflow/orchestrator/parallel.md` § Round Dispatch Protocol. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`. Practice counts one driver case as one run (commit 4f23bc1f49, "grant run 3 of 3").
- Repair: the unit is one capture-driver case. Worker dispatches inside a case get their own nested bound. Re-size N11 on that unit before the operator is asked, including L2, L3 and L4.

### L2. readers-move edits IA instructions after everything downstream is recorded (readers-move What, criteria 6 and 8)

- Fails: dropping Page Summary, per-page sections and Page Details changes `arch-create-ia` instructions and its output contract. Under the recorded-output rule that forces fresh IA runs on all three fixtures, and the `keyword-intent` case. Fresh IA output changes the marks and page plan, so the evidence parses (paid, no DataForSEO grant in this leaf), wireframe cards and SEO planning recordings become stale too. No criterion or bound covers any of it.
- Cited: `standing-design.md`, the recorded-output line ("a fresh call is made only when a model-facing input changed ... output contract"). `.claude/hooks/tests/fixtures/keyword-intent/README.md` re-record rule. `issues/open/ia-revamp/ia-skill-revamp/brief.md` What ("until the wireframing leaf moves them").
- Repair: move the IA-side drops and the role enum to a first small leaf, blocked-by ia-skill-revamp, that re-records the three IA runs. wireframe-evidence becomes blocked-by it. readers-move keeps only the reader-side move from `business-type` to `office_type`. Cost: the old wireframe skill loses its IA Sections input until skill-revamp lands, the same kind of window K14 already accepts.

### L3. readers-move and seo-planning-narrow run in parallel on the same unit spec (both state files, seo criterion 3)

- Fails: seo-planning-narrow owns "the unit-spec H1 field" and the write-content `kit/contracts.md` Hero H1 edit. readers-move owns `extract-unit-specs.md` Step 3 templates. The spine table has the write-content prep stage consume meta-mapping. Whichever leaf lands second changes write-content prep instructions and makes the other's recorded prep stage and the client-voice-spine case stale.
- Cited: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2.5 (reads meta-mapping) and the unit-spec templates. `.claude/skills/write-content/kit/contracts.md`, Hero H1 canonical sources. Both designs' Leaf architecture and the Spine table.
- Repair: readers-move is blocked-by seo-planning-narrow, and e2e is blocked-by readers-move only. The unit-spec H1 field and the `contracts.md` edit move to readers-move, so write-content is edited and re-recorded once. seo criterion 3 keeps `parseMetaMapping` and the test-verify check.

### L4. seo-planning-narrow has no criterion for the schema-spine re-record (seo criteria, bound)

- Fails: the leaf edits planning subroutines. The schema-spine recordings name that as a re-record trigger. Its driver runs three planning routes and a `dev-assemble-batch` worker. The bound of 4 covers the three ia-spine planning runs only, and the stop line forbids a run outside the criteria.
- Cited: `.claude/hooks/tests/fixtures/schema-spine/recordings/README.md` ("Re-record trigger: any change to ... a planning subroutine"). `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts`.
- Repair: add a criterion in the form of ia-skill-revamp criterion 10 (re-recorded, replay passes), and count it in N11.

### L5. No leaf owns the way back into wireframing for a mid-build project (e2e criterion 3, S16)

- Fails: `advance-phase.ts` only moves forward. `enter-blueprint.ts --at <phase>` refuses a phase the blueprint does not declare in `entry_phases`. The three website blueprints declare none. e2e excludes new behavior, so criterion 3 cannot pass.
- Cited: `.claude/workflow/scripts/enter-blueprint.ts` (`ENTRY_PHASE_NOT_DECLARED`). `.claude/hooks/infrastructure/phase-actor.ts`, `entry_phases` read. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` frontmatter, the only blueprint that declares it.
- Repair: skill-revamp criterion 6 adds that the three blueprints declare `wireframing-prep` as an entry phase, the existing pattern. The door should check what "deletes the previous blueprint's records" removes on re-entry. I did not verify that.

### L6. The added page has no committed read, marks or parses (e2e criterion 2, skill-revamp criterion 4a)

- Fails: a new page needs a Google read through the operator's Chrome, IA marks and paid content parsing. No leaf commits them, and e2e has no DataForSEO grant or env input.
- Cited: e2e and skill-revamp `readiness.yaml`. `issues/open/ia-revamp/competition-read-skill/brief.md` What (reads through the operator's Chrome).
- Repair: both criteria say the page is one withheld from the Buffalo copy, whose read, marks and parse recordings the earlier leaves already committed.

## Smaller

### L7. wireframe-evidence brief still states the old `not_offered` rule (What, criterion 4, Consumes)

- Fails: the brief says "service with no IA service page, or in `facts/services.yaml` `never_page`". Its own design states K12'. Criterion 4 points at "the rule above". Consumes names only `facts/services.yaml`, not the record offerings K12' reads. K12's last line, a lock for a service with no record offering shown as a client-fact conflict, has no owner in any leaf.
- Cited: `forks/evidence.md` Second fill, K12'. `issues/open/ia-revamp/business-facts-records/brief.md` Fixtures ("its record service names").
- Repair: replace the brief sentence with K12', name the record offerings in Consumes, and give skill-revamp a criterion for the conflict line in the run log.

### L8. readers-move criterion 5 fails on a file it does not own

- Fails: `verify-section-traceability.ts` `sectionIdsFromMarkdown` parses `## Sections` itself. skill-revamp owns that script, and no skill-revamp criterion moves it to the shared reader.
- Cited: `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`, `sectionIdsFromMarkdown`.
- Repair: skill-revamp criterion 7 adds that the skill's own scripts read stem lists through the shared reader.

### L9. trust-facts-record criterion 3 is not observable

- Fails: nothing holds old-website content at `info-gathering`. That phase is a user phase where no skill runs, and the leaf has no recorded run. "Present old-website claims as candidates" has no input and no proof.
- Cited: `.claude/workspaces/website/blueprints/local-business-website.md`, `info-gathering` actions (business files, photo and video intake, GTM and GA4). `issues/open/ia-revamp/business-facts-records/brief.md` What.
- Repair: state the result a confirmation input proves: only confirmed facts are written, unconfirmed candidates are not, an existing file is kept. Name where candidates come from (the raw business files the operator supplies), or name the step that fetches the old site.

### L10. skill-revamp Owned leaves out the batch worker and the capture path

- Fails: the worker is `arch-template-build-batch`, parent `arch-create-wireframe`, units keyed `template-type`. Page units writing cards change it or replace it, and neither folder is owned. No capture driver exists for `arch-create-wireframe`, and the design names none.
- Cited: `.claude/skills/arch-template-build-batch/SKILL.md` frontmatter. `.claude/workflow/scripts/lib/phase-capture.ts` `captureStage`, the shared part existing drivers use.
- Repair: add the worker folder to Owned, and an "Open for the plan" line on capture through `captureStage`.

### L11. wireframe-evidence grant fit is not shown (criteria 1, 3, 6)

- Fails: the bound is 300 requests. The parse list covers every read of the Buffalo office, the caps are open, and competition-read allows up to 50 service searches per office. The epic leaves 385 requests in total.
- Cited: wireframe-evidence `readiness.yaml` bounds. `issues/open/ia-revamp/competition-read-skill/brief.md` What (limits).
- Repair: the design states the arithmetic (reads × both caps, plus two synthetic batches). If it does not fit, criteria 1 and 3 name a page subset.

### L12. wireframe-evidence criterion 1 rests on marks for positions 11-20 (low)

- Fails: ia-skill-revamp leaves the marks shape "Open for the plan". If landed marks stop at position 10, criterion 2's refusal fires on the Buffalo fixture, and criteria 1, 3, 6 and 7 cannot pass inside the leaf.
- Cited: `issues/open/ia-revamp/ia-skill-revamp/design.md`, Leaf architecture.
- Repair: a note to ia-skill-revamp's planner while that leaf is still at `plan.synthesis`. K13 already decided the refusal, so this only keeps the criterion passable.
