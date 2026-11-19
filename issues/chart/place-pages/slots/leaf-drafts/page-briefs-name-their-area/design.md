# Design: page-briefs-name-their-area

## Binding decisions, verbatim

Copied from the chart `issues/chart/place-pages/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #709 (issues/chart/place-pages/forks/seed-decision-709.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

The operator expects each place page to be clearly different from its siblings and focused on its own area: the brief names the page's area and directs local sections to that area's facts, and sibling pages can differ in section set or order, so pages are not doorway-like copies.

seed decision from Tamdoma/tamdoma-framework#709, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Page identity on the brief (#709) (issues/chart/place-pages/forks/page-identity.md, Taken)

A's picks under full autopilot, 2026-11-19, not operator words.

1. 1a. `PageBrief` gains `area` when route facts hold it, copied by assembly. No spec-side copy: prep reads the joined route view (`read-wireframes.ts`), and the writer receives the area through the topic in 2; the #722 leaf keeps `inputs.sibling_place` (D rebuttal: two spec records would drift). Reason: one stage knows the area (signposts 2a). Rejected 1b: brief stays identical to its parent.
2. 2a. On a page whose route facts hold `area`, assembly appends to the page brief's `local-area` section one required topic, text `Local facts about <area>, this page's own area`, with the section's own computed source (#710 `pageSource`). Pages without `area` get none. Reason: reaches the writer through `required_topics`, needs no gate change, never halts a project without `facts/local.md`. Rejected 2b: breaks #710's Done when and never reaches the writer. This topic also delivers what Buffalo's stem-level "Pest-in-town pages only: the page's own town" operator line did by hand.
3. 3a. A's reading of #709 "sibling pages can differ in section set or order": "can" is a capability, which split stems (`base_stem`) already give; the operator's background words were "Maybe also different orders" (INTAKE #709). Other reading: every sibling must differ in set or order; the leaf would then need per-page section lists plus build work. Reason: built HTML renders composition order, so per-page order is not deliverable inside this chart; difference comes from own area, topic and facts (#719). Rejected 3b (C dissent kept): shape, reader and composition changes that still cannot reorder built pages.
4. 4a. Off route. Reason: 2's topic removes the reported workaround; removing over adding. Rejected 4b (B, C, D dissent kept): a town-only operator topic written later still reaches parent pages.

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B, C on M8 elsewhere): `PageBrief` also gains `services` (route-facts `services`, copied by assembly as `area` is), so prep can name each unit's service keys in the allocation request (forks/area-facts.md 3).
- 2 (B, C, D): the gate's existing AREA_SECTION_MISSING rule (`verify-section-traceability.ts`, today "a stem holding a city_service page needs local-area") extends to a stem holding any page whose route facts hold `area`; kit/contracts.md §Local Area says the same. Reason: geo pages sit on their landing's stem, which need not hold `local-area`, so the topic had no home and the area reached no writer. This widens one existing rule's page set, no new gate (signposts 3a); the section stays the pool-stems model's to write (the gate halts and the model adds it).

### Recordings and split (issues/chart/place-pages/forks/recordings-and-split.md, Taken)

A's picks under full autopilot, 2026-11-19, not operator words.

1. #710, #709 and #711 leaves regenerate script output by running the scripts (`plan-units.ts` route facts, assembly briefs) and make stage 6 formally stale by the README's literal trigger (plan-units output, kit/contracts.md and section-patterns.md prose). Effect on the model stage, investigated: pool-stems sees `office` on more pages and the §Local Area literal `<office>`; assembly maps any `locations/<segment>/` to the page's office, so recorded sidecars stay valid inputs; `child-links` is operator-only and no recorded case enables it. The re-record is deferred to claims-need-a-record, whose state gains blocked-by on the three leaves (C dissent kept). The #719 leaf re-records client-voice-spine local from S4 and SAB S2 under its own grant and waits for the operator's approval of that grant.
2. Four standalone issues, one leaf each: `page-sources-follow-the-office` (#710, no blocked-by); `page-briefs-name-their-area` (#709, blocked-by page-sources-follow-the-office: its topic takes the section source that leaf computes); `child-links-from-the-tree` (#711, blocked-by page-plan-carries-identity for `tree_parent`, `name`, `keyword`, and page-sources-follow-the-office for `PageBrief.office`); `area-facts-follow-the-place` (#719, blocked-by page-sources-follow-the-office and page-briefs-name-their-area for `office` and `area` on the brief).

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B, C): client-voice-spine `local/inputs/wireframes/` and `sab-inputs/wireframes/` hold flat stem lists with no page briefs, route facts or page plan, and `capture-local.ts --from` only resumes an interrupted run (C). The #719 leaf rebuilds those wireframe inputs in the current layout by running the wireframe scripts on synthetic inputs (free), then recaptures both cases from S1 under its grant (paid, waits for the operator). D said M10 holds; this correction rests on the B and C file facts.
- 1 (C): when #710 and #709 regenerate Buffalo stage 6 script output, `wireframes/buffalo/first/` regenerates alongside `run/`, or the stage 6 and 9 first-round checks fail.

Correction 2026-11-19 after the second check (A's under autopilot; slots/final-check-2-{B,C,D}.md). These narrow or revert earlier corrections and add no mechanism:
- 1 (C): the #719 fixture rebuild covers `local/inputs` and `local/sab-inputs`. Each gets a tree-form `ia.md`, a stamped `page-plan.yaml`, synthetic sidecars and the wireframe script outputs, and `capture-local.ts` passes `page_plan_path` to both cases. Sidecars are hand-written synthetic inputs, never recordings (B).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the area copy and the topic are mechanical with one right answer (the route-facts field), proven by hand sets with deliberate breaks. Widening the page set of an existing gate rule adds no new gate (signposts 3a), and which sections a stem holds stays the pool-stems model's choice: the gate halts and the model adds the section. Sibling difference in section set or order gets no new machinery (A's reading of "can differ", forks/page-identity.md 3). `kit/contracts.md` §Local Area is stage 6 model-facing prose, so stage 6 becomes formally stale. claims-need-a-record re-records it and is blocked by this leaf (forks/recordings-and-split.md 1). Recorded Buffalo area pages sit on the `location` stem, which holds `local-area` (slots/final-check-2-B.md), so the replays need no new model output. No paid call.

## Held disagreements

- not a decision, the decision stands. Against forks/page-identity.md 3. C: seed #709 asks that siblings can differ in section set or order, and split stems alone force one sidecar per differing sibling (slots/map-rebuttal-C.md K1 Q3). State: settled by A's reading, dissent standing.
- not a decision, the decision stands. Against forks/page-identity.md 4. B, C, D: role-targeted operator topics; a town-only operator topic written later still reaches parent pages. State: Off route, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` (`PageView` area, the area topic on `local-area`, the `PageBrief` literal), `scripts/verify-section-traceability.ts` `AREA_SECTION_MISSING` page set, `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (`PageBrief` and `PAGE_BRIEF` gain optional `area`, `services` and `page_role`), `kit/contracts.md` §Local Area and §Briefs, stage 6 and stage 8 cases in `.claude/hooks/tests/ia-spine.test.ts`, and regenerated briefs under `fixtures/ia-spine/wireframes/<case>/run/` and Buffalo `first/`.

Interfaces: `PageBrief.area?: string`, `PageBrief.services?: string[]` and `PageBrief.page_role?: string`, each equal to its route-facts field and absent when route facts have none. This leaf owns `services` and `page_role` for area-facts-follow-the-place, which reads them (leaf review B, C, D: one leaf regenerates the committed briefs). The area topic is `{topic: "Local facts about <area>, this page's own area", source: <the local-area section's page-computed source>}` in that section's `required_topics`, present only when `area` is set.

Exclusions: `office` and source computation (page-sources-follow-the-office); Step 5b and the allocator (area-facts-follow-the-place); the writer-side town rule and `inputs.sibling_place` (writer-follows-spec #722 leaf); role-targeted operator topics and per-page section order (CHART.md Off route).

State changes and consumers: `_shared/libraries/wireframe/wireframe.ts` `sectionBriefs` carries `required_topics` to `carry-wireframe-briefs.ts`, so the topic reaches the unit spec (Open for the plan: confirm topics sharing a `source.ref` are one writer subject, per slots/map-rebuttal-D.md, and say so in the topic text if needed). The gate's widened rule reads route-facts `area`, which `plan-units.ts` copies only when the plan entry sets it. A project whose landing stem lacks `local-area` now halts at the gate until pool-stems adds it, and the gate message names the rule.
