# Design: area-facts-follow-the-place

## Binding decisions, verbatim

Copied from the chart `issues/chart/place-pages/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #719 (issues/chart/place-pages/forks/seed-decision-719.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

Place pages are clearly different and about their own area, using that area's own facts, none shared with siblings.

seed decision from Tamdoma/tamdoma-framework#719, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Area facts per place page (#719) (issues/chart/place-pages/forks/area-facts.md, Taken)

A's picks under full autopilot, 2026-11-19, not operator words.

1. Step 5b point 2 keys on named fields: a PLB location page covers every row of its own `geo-areas.md` (unchanged); a unit whose page brief has `area` covers that area; a unit whose page brief has `office` and no `area` covers its office's city, named as the office's location record writes it; an SAB service-area page covers its service area, and other SAB area-using units cover every `service_areas` area (unchanged). "The location it serves" is deleted.
2. The allocator drops the fixed quota: a single-place unit keeps drawing from its place by the existing one-at-a-time round-robin until no eligible entry is left; a multi-place unit takes one per place (today's `location-page` rule, now for every multi-place unit). Units are processed in `unit_id` order. A single-place unit whose place is not a `facts/local.md` scope place exits 1 naming the unit and place.
3. The prep model, per area-using place, names in the request each entry that is about one of the business's services (`service_entries: {<entry id>: <service>}`), recorded verbatim in the Step 7 AREA FACTS block; the allocator gives such an entry only to a unit holding that service or to a unit with no single service (geo page, landing). Reason: which fact fits which service is a model's choice (standing-design); decided once per entry before dealing; no `facts/local.md` format change. Rejected 3b research tags (B dissent kept: research knows the source, and U6 would reuse it), 3c word match (D dissent kept).
4. A place's folder row goes to at most one unit across requested and held specs; units without it get fewer rows and the existing EXHAUSTED line (C, D; B dissent kept). No script trivia or sentiment filter; negative facts stay; the writer chooses among own rows.

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B, C, D): a unit whose page brief has `office` and no `area` covers every `facts/local.md` scope place whose `location` is that office (multi-place, one row per place). Reason: an office slug is not a place name, and the office city is a scope place only when `geo-areas.md` lists it (`write-research-voc/libraries/local-facts.md` Method 1), so the city branch needed a join no record holds.
- 2 (C, B): the exit 1 on an unknown single place is dropped; the existing `UNRESEARCHED <place>` report stays (Step 5b: prep never researches). Within each round-robin round, single-place units draw before multi-place units, so a town's only entry goes to its own page while a hub still gets one row per place in round 1 wherever a place holds more entries than it has own pages (C, D).
- 3 (B, C, D): the allocation request names each unit's `services` keys, read from the page brief (forks/page-identity.md correction 1). An entry in `service_entries` goes only to a unit whose `services` holds that key or is empty (C). The allocator exits 1 on a `service_entries` id absent from `facts/local.md` or a key held by no requested unit.
- 4 (B): `EXHAUSTED <unit> <place>` is printed for each covered place from which a unit holds no row, research or folder, and Step 7's AREA FACTS block copies it. With no quota this is the only shortfall signal.

Correction 2026-11-19 after the second check (A's under autopilot; slots/final-check-2-{B,C,D}.md). These narrow or revert earlier corrections and add no mechanism:
- 1 (C, B): reverted for office-level units. A unit whose page brief has `office`, no `area`, and is not the landing keeps today's rule: two rows from its office's scope places (scope `location` is the office). The landing keeps one row per place. Reason: one row per place for about 12 office service pages wanted about 200 rows from about 160 entries on Buffalo and drained the town pools, which reproduces #719.
- 3 (B, C, D): a `service_entries` key must be a service key in some page brief of the project (the allocator reads every page brief, as it already reads every spec for held ids), not of a requested unit. Reason: Rewrite Mode requests only selected units, and the exit fired on correct input.
- 4 (B, C): the existing `EXHAUSTED` lines stay as they are (folder fallback). One line is added in the same form: `EXHAUSTED <unit> <place>` for a single-place unit that ends with no research row. Reason: a line per hub place would bury the town pages #719 reported, and narrowing to "no row at all" hid zero-research places.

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

### Charting proofs (issues/chart/place-pages/forks/charting-proofs.md, Taken)

Observations only, recorded by A 2026-11-19.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: which entry is about which service is a model's choice (standing-design model-choice line). The prep model decides it once per entry in the request, and the record is the Step 7 AREA FACTS block. No script word match stands in (signposts 3a). Dealing, exclusivity and place are mechanical with one right answer, proven by the allocator's own test with deliberate breaks. Step 5b prose is a model-facing input of the recorded client-voice-spine S4, S7 and SAB S2 prep, and the S4 and S7 replay runs the real allocator on recorded requests (`client-voice-spine.test.ts` "area_facts allocation"). So this leaf recaptures both cases under its own grant (signposts 4a). The rebuilt fixture inputs are synthetic and hold no client text. Paid: two `capture-local.ts` invocations, operator approval pending (CHART.md Autopilot wait).

## Held disagreements

- not a decision, the decision stands. Against forks/area-facts.md 3. B: research should tag `services` once per fact, since research knows the source and #722 U6 would reuse it. D: a closed-set word match is a fact about the entry's text, and prep enumeration can omit an id (slots/map-rebuttal-B.md, map-rebuttal-D.md K4 Q3). State: settled by A's pick, dissents standing.
- not a decision, the decision stands. Against forks/area-facts.md 4. B: folder text is a provenance note, so single-place units should get no folder row (slots/map-rebuttal-B.md K4 Q5). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 5b and Step 7 AREA FACTS block; `write-content/scripts/allocate-area-facts.ts` (third argument the wireframes folder, `service_entries`, dealing order, quotas by `page_role`, folder rule, the added `EXHAUSTED` line, exits) and `.claude/hooks/tests/area-facts-allocation.test.ts`; every allocator caller: the Step 5b command, the `client-voice-spine.test.ts` "area_facts allocation" harness (passes the recorded `service_entries` and the wireframes folder) and the Buffalo geo-page allocation case in `ia-spine.test.ts`; `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/` and `sab-inputs/` (rebuilt), `capture-local.ts` (`page_plan_path` for both cases), and the recaptured `local/recording` and `sab-recording`.

Interfaces: `bun allocate-area-facts.ts <facts_path> <spec_dir> <wireframes_dir>`, request `{units: [{unit_id, places}], service_entries: Record<entry id, service key>}`. Page briefs are read through `_shared/libraries/wireframe/wireframe.ts`, joined by the spec's `route`. A unit with no page brief has no services. Stdout keeps `ALLOCATED`, `EXHAUSTED` and `UNRESEARCHED`. The added `EXHAUSTED <unit> <place>` line covers a single-place unit with no research row.

Exclusions: research format (`facts/local.md` unchanged); writer town rules (writer-follows-spec #722 leaf); `office`, `area`, `services` and `page_role` on the brief and the committed ia-spine briefs (the two prerequisite leaves); the page-plan stamp (page-plan-carries-identity).

State changes and consumers: `heldIds` keeps untouched specs' rows. Rewrite Mode requests only selected units, so the service-key check reads every page brief. `client-voice-spine.test.ts` S4 and S7 replays compare allocator output with recorded specs and are recaptured. `research-route.test.ts` pins location-page's `inputs.area_facts` input line. Open for the plan: which other hook tests pin Step 5b text. Open for the plan: the SAB expected output for Step 5b (slots/map-rebuttal-D.md, SAB). SAB rules apply before the office rule, since an SAB page brief also holds `office` and SAB scope places have `location: null` (leaf review B). The grant entry (two `capture-local.ts` invocations, bound and stop line) is written into readiness.yaml when the operator approves it. Until then the leaf stays a chart draft (CHART.md Autopilot wait).
