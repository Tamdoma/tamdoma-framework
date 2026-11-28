# Plan: area-facts-follow-the-place

Slot A, plan.synthesis, 2026-11-24. Base `6efc2e8d47`. Criterion tests committed at `151be859ce`. Worktree `/home/ivan/.akrogon/worktrees/framework/area-facts-follow-the-place`.

## Read first

- `.claude/skills/write-content/scripts/allocate-area-facts.ts` (whole file, 157 lines)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2.6 (read-wireframes), Step 3 spec template (`route`, `area_facts`), Step 5b, Step 7 `AREA FACTS`
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` `PageBrief`, `readWireframes`, `joinRoute` (page brief is `null` when the route has a stem but no brief; `ROUTE_STEM_MISSING` when no stem lists it)
- `.claude/skills/write-research-voc/scripts/check-local-facts.ts` `LocalFacts`, `ScopePlace.location`
- `.claude/hooks/tests/area-facts-allocation.test.ts` (rewritten at planning, synthetic)
- `.claude/hooks/tests/client-voice-spine.test.ts` describes `area_facts allocation (replayed local prep and rewrite)` and `area_facts for SAB service-area pages`
- `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md`, `scripts/capture-local.ts` (`localPrepHandoff`, `sabPrepHandoff`), `scripts/capture-website.ts` `prepHandoff` (base `ia_path`, `meta_mapping_path`, `page_plan_path`)
- `.claude/skills/arch-create-wireframe/subroutines/prep/plan-units.md`, `finalize/pool-stems.md` (script order for the fixture rebuild)
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` (`--phrases` is required by the CLI, `stampPlan` does not read it)
- `learnings/LESSONS.md` 2026-11-12 "changing a function's output can break a sibling test" (grep every allocator caller), 2026-11-20 "prep contract change strands committed capture inputs" (why both cases need their own stamped page plan)

Gap: `akrogon config` names no `grounding.index`, so no grounding index or AREA file was read.

## Notes for review

- N1. No brief/design conflict found. The design's final corrections and the brief agree on every rule.
- N2. Deleting "the location it serves" means an area-using unit with no SAB rule, no landing role, no `area` and no `office` covers no place. Prep does not request it and it gets no `area_facts` key. A single-location PLB `/services/<x>/` page with `page_role: service` and no `office` is such a unit. This follows design decision 1 and is not reopened.
- N3. The ia-spine `[ia-c15]` geo case now allocates only the geo routes that the stage 6 Buffalo wireframes list (the cut `buffalo-ny` scope, 16 routes). The allocator must read each unit's page brief, and the 9 Niagara Falls and Sanborn geo routes have no stem there (probe: `ROUTE_STEM_MISSING: /locations/niagara-falls-ny/grand-island`).
- N4. Setup observation, not a lesson: this worktree had no `node_modules`, so the first `plan-issue` Skill call failed in `pretool-skill.ts` (`Cannot find package 'js-yaml'`). `bun install --frozen-lockfile` fixed it. Cause not traced.

## Decisions

- D1. Request shape: `{"units":[{"unit_id","places"}],"service_entries":{"<entry id>":"<service key>"}}`. `service_entries` is required (`{}` when no entry is about one service). A missing or non-string-valued map exits 1 `REQUEST_INVALID`.
- D2. CLI: `allocate-area-facts.ts <facts_path> <spec_dir> <wireframes_dir>`. `<wireframes_dir>` is prep's `wireframes_path`, the same `W` `read-wireframes.ts --wireframes` takes. The script calls `readWireframes(W)` once. A `WireframeError` exits 1 with its message.
- D3. Each requested spec must hold a text `route` (Step 3 always writes one). A spec without it exits 1 `UNIT_UNKNOWN`. The unit's page brief is `joinRoute(set, route).page_brief`. A `null` brief means no `page_role` and `services: []`.
- D4. Project service keys are the union of `services` over every page brief in `W`, so Rewrite Mode with one requested unit still accepts a key another page holds.
- D5. Checks before any write: a `service_entries` id absent from `facts.entries` exits 1 `ENTRY_UNKNOWN` naming the id. A key absent from D4's set exits 1 `SERVICE_UNKNOWN` naming the key and id.
- D6. Unit kind and quota: `page_role: gbp_landing_page` is a landing, one row per covered place (the per-place guard today's `location-page` rule uses). Otherwise a unit whose request names exactly one distinct place is single-place with no quota. Every other unit takes 2 rows. The `unit_type` read is removed.
- D7. Order: units sorted by `unit_id` (code-unit order). Each round deals single-place units first, then the others, each group in `unit_id` order. Each unit below its quota takes its best eligible entry. Rounds repeat while any unit took one. All stdout lines follow the sorted order.
- D8. Eligibility: not held or already dealt, place in the unit's covered places, landing per-place guard, and the service rule: an entry in `service_entries` fits only a unit whose `services` hold its key or are empty.
- D9. The score (place used, type used, siblings holding the type for the place, index) is unchanged.
- D10. Folder rows are dealt after research rows in D7's order. A unit's candidates are covered places where it holds no research row, capped at quota minus research rows. A place whose folder row a held spec or an earlier unit holds is skipped. Held folder places come from untouched specs' `area_facts` rows with `origin: folder`.
- D11. `EXHAUSTED <unit> <place>` lines: one per folder row (today's line), plus one for a single-place unit that ends with no research row and no folder row. Each such unit prints exactly one line for its place, including a place absent from scope, which also prints `UNRESEARCHED`.
- D12. The allocator echoes the request's `service_entries` first, one `SERVICE_ENTRY <entry id> <service key>` line each, then `ALLOCATED`, `EXHAUSTED`, `UNRESEARCHED`. Step 7 already copies stdout verbatim, so the AREA FACTS block records the list verbatim with no model copy step.
- D13. Step 5b point 2 is rewritten in this order: SAB rules first and unchanged (service-area page covers its `service_areas` area, other SAB area-using units cover every `service_areas` area). Then a PLB landing (`page_role: gbp_landing_page`) covers every row of its office's `locations/<office>/geo-areas.md`. Then a unit whose page brief has `area` covers that area. Then a unit whose page brief has `office` and no `area` covers every `facts/local.md` scope place whose `location` is that office. "The location it serves" is deleted. The "never from facts/local.md" sentence is narrowed to say the office rule reads scope `location`. Point 3 adds `service_entries`: for each requested place, each entry whose subject is one of the business's services, keyed to that service's key from the page briefs' `services`. Point 4 adds `<wireframes_path>`. Step 7's AREA FACTS template gains the `SERVICE_ENTRY` line.
- D14. Local fixture rebuild. `local/inputs/` gets its own `ia.md` (the rewrite tree, same six routes), `page-plan.yaml` and `wireframes/`. The meta mapping and `writer-objective.md` stay reused by path. Page roles: `/` home, `/locations/summit/` `gbp_landing_page` with `office: summit`, the three `/services/<x>/` pages `city_service` with `office: summit` and one service each (TYPE stays `SERVICE`, so unit types, unit ids and output paths do not change), `/contact/` utility. No geo page is added. That keeps the S5 to S7 replay tests on the same pages. The county pages in SAB and the Buffalo geo case cover single-place units.
- D15. SAB fixture rebuild. `sab-inputs/ia.md` becomes a tree with three root rows (no Home: the tree parser accepts several root rows). `sab-inputs/page-plan.yaml` is stamped: `/services/sports-injury/` `page_role: service`, `services: [sports-injury]`. Each `/service-areas/<county>/` is `page_role: geo_area` with `area: <County>`. No `office` (the SAB business has no `locations/`, and Step 5c refuses an unknown office). `sab-inputs/wireframes/` is rebuilt the same way.
- D16. Rebuild means: synthetic competition run (`report.yaml` with no ok reads), the real `build-parse-list.ts`, `build-digests.ts`, `check-evidence.ts`, `plan-units.ts`, `pool-cards.ts`, `count-topics.ts`, `borrow-candidates.ts`, then hand-written synthetic sidecars (no client text, every area page's stem holds `local-area` so `AREA_SECTION_MISSING` passes), then `assemble-wireframes.ts` and `verify-section-traceability.ts`. Outputs are committed. The commands go in `local/README.md` under a Rebuild heading. If a script refuses valid zero-read input, the locked-decision rule in `## Implementation notes` applies.
- D17. `capture-local.ts`: `localPrepHandoff` sets `ia_path` and `page_plan_path` to `local/inputs/`. `sabPrepHandoff` sets `page_plan_path` to `sab-inputs/page-plan.yaml`. Both copy the new inputs into the consumer the way `LOCAL_INPUTS_REL` and `SAB_INPUTS_REL` already do.

## Interfaces

- `bun allocate-area-facts.ts <facts_path> <spec_dir> <wireframes_dir> < request.json`
- `export type AllocationRequest = { units: AreaRequest[]; service_entries: Record<string, string> }`
- `allocateAreaFacts(facts, request, held: { ids; folders }, briefs: Map<unit_id, { landing: boolean; services: string[] }>): Allocation`
- `AllocateCode` gains `ENTRY_UNKNOWN`, `SERVICE_UNKNOWN`
- `replay.ts` `AllocateRequest` gains `service_entries` (done at planning)

## Answers to the design's open questions

- Q1 "which other hook tests pin Step 5b text": `ia-spine.test.ts` `[ia-c15]` (regex on the geo-page sentence, updated at planning to the new `area` rule wording) and `website-writer-context.test.ts:294` (script path only, unaffected). `research-route.test.ts:77` pins the writer's `inputs.area_facts` line, not Step 5b. No other test reads Step 5b.
- Q2 "the SAB expected output for Step 5b": each SERVICE-AREA page requests its own county only and, as a single-place unit, holds every entry of its county the service page did not take. The service page requests both counties and holds 2 rows, one per county while both have entries. No id is on two specs. An `EXHAUSTED` line appears only for a county with no entries. The existing SAB replay tests check the request and exclusivity.

## Waves

Every unit leaves test files alone. Fixture and recording commits carry `Test-Change:` trailers citing the brief line or the capture run.

Wave 1
- U1 allocator and prep text. Owns `.claude/skills/write-content/scripts/allocate-area-facts.ts` and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 5b, Step 7 AREA FACTS). D1 to D13. No shared test resource. No prerequisite.
- U2 fixture rebuild. Owns `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/**`, `local/sab-inputs/**`, `local/README.md` and `scripts/capture-local.ts`. D14 to D17. Free scripts only, no shared test resource. No prerequisite.

Wave 2
- U3 recapture (paid, A runs it, no worker). Owns `local/recording/**` and `local/sab-recording/**`. Uses the `by: standing` grant in readiness.yaml. Needs U1 and U2 landed and committed. Runs `capture-local.ts --case local`, then `--case sab`, one run each, from the committed head.

Not serial-solo: wave 1 holds two units.

## Docs

- `extract-unit-specs.md` Step 5b and Step 7 (agent doc, U1).
- `allocate-area-facts.ts` header comment: usage with the third argument, request shape, stdout lines (U1).
- `local/README.md`: own inputs, Rebuild commands, S4 row naming the landing and office service pages, SAB inputs (human doc, U2).
- `kit/contracts.md` `area_facts` line: not affected.

## Criteria and proof

### Criterion 1: allocator test over synthetic facts and page briefs

- Boundary: the CLI `allocate-area-facts.ts`, spawned with a synthetic `facts/local.md`, a spec dir (requested, held and untouched specs) and a synthetic wireframes folder whose page briefs carry `area`, `office`, `services` and `page_role`.
- Before: the script ignores page briefs and `service_entries`, fixes 2 rows (or one per place for `unit_type: location-page`), deals in request order and shares folder rows. After: D1 to D12.
- Product failure caught: a pest page carrying another pest's fact, a town page drained by a hub, folder text repeated across siblings, a thin town page with no signal.
- Command: `bun test ./.claude/hooks/tests/area-facts-allocation.test.ts` (size: seconds). Rerun trigger: any change to `allocate-area-facts.ts`, `check-local-facts.ts` parsing or `wireframe.ts` readers.
- Red first (base product): `check af-c1-red-final: 1 .../implementation/check-af-c1-red-final-1795550319295-1521737.log`, 9 pass, 8 fail. Green against a temporary draft of D1 to D12 (17 pass), discarded before the test commit.

Conditions, each with its decision, its case, and the case shown red by a temporary edit of that draft that breaks only the decision:

| Condition | Decision | Case | Red log |
|---|---|---|---|
| A tagged entry never reaches another service's unit, in any round | D8 | `an entry tagged for one service reaches only that service's unit or a unit with no service` | `check-af-v1-no-service-filter-1795549797874-1133036.log` |
| A town's only entry reaches its own page before a multi-place unit that sorts first | D7 | `a town's only entry goes to its own page before a multi-place unit` | `check-af-v2-multi-first-1795549798151-1133341.log` |
| A single-place unit keeps drawing past 2 | D6 | `a single-place unit has no quota` | `check-af-v3-single-quota-1795549798419-1133529.log` |
| A landing takes one row per covered place | D6 | `a place's folder row ...` (landing's Madison folder row) | `check-af-v4-landing-two-1795549798693-1133693.log` |
| A folder row reaches at most one unit among requested units | D10 | `a place's folder row reaches at most one unit across requested and held specs` | `check-af-v5-folder-shared-1795549798967-1133859.log` |
| A held spec's folder row is never dealt again | D10 | same case (New Providence stays on massage) | `check-af-v9-held-folder-ignored-1795549800045-1134612.log` |
| A single-place unit with no research row and no folder row prints EXHAUSTED once | D11 | `a single-place unit left without research rows prints EXHAUSTED <unit> <place> exactly once` | `check-af-v6-no-added-exhausted-1795549799230-1134064.log` |
| Rewrite Mode accepts a key only an unrequested page brief holds | D4 | `a key held only by an unrequested unit's page brief is accepted ...` | `check-af-v7-requested-keys-2-1795549811122-1136386.log` |
| A held research id is never reassigned | existing, kept | `never assigns an id another spec holds` | `check-af-v12-held-ids-ignored-1795549820165-1139050.log` |
| Unknown tagged id exits 1, writes nothing (deliberate break) | D5 | `a service_entries id absent from facts/local.md exits 1 and writes no spec` | `check-af-v8-no-entry-check-1795549799787-1134427.log` |
| Unknown service key exits 1, writes nothing (deliberate break) | D5 | `a service_entries key in no page brief exits 1 and writes no spec` | `check-af-v11-no-service-check-1795549819900-1138817.log` |
| The list prints verbatim | D12 | `the request's service_entries print verbatim as SERVICE_ENTRY lines` | `check-af-v10-no-echo-1795549800303-1134810.log` |

All logs are under `implementation/` in this leaf folder. The first V7 attempt (`check-af-v7-requested-keys-1795549799500-1134263.log`) crashed on a temporal dead zone and proves nothing. V7-2 replaced it.

Traced reasons, no case needed:
- Freshness across iterations: `taken` and `folderTaken` are built once per invocation, and every pick adds to them before the next unit's turn. A later round cannot reuse an id or folder place.
- Score state: `picked` is per invocation, and the score reads it live, so earlier rounds' picks steer later ones as they do today.

Sibling callers, edited at planning:
- `ia-spine.test.ts` `[ia-c15]`: specs gain `route`, the call passes the stage 6 Buffalo wireframes folder and `service_entries: {}`, units limited to wireframed geo routes (N3), Step 5b regex updated. Base red: `check ia-c15-red-2: 1 .../check-ia-c15-red-2-1795550291050-1148249.log` (the Step 5b wording only). Against the draft allocator, the allocation part passed and only the wording failed. Command: `bun test ./.claude/hooks/tests/ia-spine.test.ts -t ia-c15` (seconds).
- `client-voice-spine.test.ts` area_facts allocation: passes the recorded request whole (with `service_entries`) and `local/inputs/wireframes`. Green on base (`check cvs-alloc-base: 0 .../check-cvs-alloc-base-1795549826411-1140545.log`). It goes red after U1 (old recordings have no `service_entries`) until U3 recaptures. That is expected and is not a red to judge.
- `website-writer-context.test.ts:294`: unaffected, run in final verification.
- Typecheck of the edits: `check hooks-typecheck-plan-2: 0`.

### Criterion 2: rebuilt inputs, recaptured local and SAB, replayed with the real allocator

- Boundary: two real `capture-local.ts` runs (paid `claude -p` sessions) from the committed head, then the replay suite.
- Before: flat SAB IA, local reusing the website rewrite page plan with no office on service pages, recordings made under the old Step 5b. After: both cases' inputs in the current layout (tree `ia.md`, stamped `page-plan.yaml`, synthetic sidecars, script outputs), recordings made under the new Step 5b and allocator.
- Product failure caught: prep requesting the wrong places, or a recorded spec the real allocator cannot reproduce from the recorded request.
- Free checks before the paid runs (U2 end): `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts --wireframes <W> --evidence <E> --business <B> --json` passes for both cases. `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <W> --route <r>` prints a page brief with the planned `page_role`, `services`, `office`, `area` for every route.
- Paid commands (A, U3), each from a clean committed tree:
  - `akrogon run-check --name cvs-rec-local -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local`
  - `akrogon run-check --name cvs-rec-sab -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case sab`
  - Grant: readiness.yaml `grants[0]`, `by: standing`, operations exactly these two, bounds none. Record the grant reference, results and created recording paths in `implementation/report.md`.
  - Budget: the script takes no session or minute parameter, so none is passed. Size from `issues/timings.jsonl` `capture-local-3`/`-4` check_end rows: local about 26 to 30 minutes, about 17 USD. SAB is 2 sessions, unknown size, est. 15 minutes, about 9 USD.
  - Order: local first. If it goes red, no SAB launch until a free reproduction of the cause passes after repair (lifecycle paid-launch rule). The grant's stop line holds: a failed case stops the leaf with the case and its kept workspace reported.
- Replay command: `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` (minutes). The "area_facts allocation" describe runs the real allocator on the recorded S4 request, S3 facts and `local/inputs/wireframes`, and compares every recorded spec's `area_facts`. The SAB describe checks each service-area unit keeps its own county and the service page both counties.
- Also run: `bun test ./.claude/hooks/tests/local-area-facts.test.ts` (S6 replay on the new recording).
- Script output, never hand-patched: B checks that `local/recording/meta.json` and `sab-recording/meta.json` `source_revision` equals the committed head the capture ran on, and that the recording diff has no commit after capture other than trailers.
- Rerun trigger (model stage): model-facing inputs are Step 5b and Step 7 prose, `write-research-voc` and `write-content` skill text, the rebuilt inputs, and the parent and child pins in `phase-capture.ts`. A change to any of them after the recapture needs a fresh paid run unless the seat records why the change cannot reach S1 to S7. Consumers that replay the recording: `client-voice-spine.test.ts`, `local-area-facts.test.ts`.
- Restart boundaries: (1) U1 and U2 commits, free and rerunnable. (2) Each case's capture is one paid run. `--from S<n>` works only after an interrupted run before cleanup (README). (3) Replay after both recordings land.

### Criterion 3: model choice, read by the reviewing seat

- Model-choice reading: which entry is about which service, and the prose places prep requests, are the prep model's choice. No test, case or break holds an expected value for them.
- Function checks that do run: the allocator refuses an unknown id or key (criterion 1), and `SERVICE_ENTRY` lines are stdout, copied verbatim by Step 7 (D12).
- B reads: `local/recording/04-s4-prep/` (transcript with the allocator Bash call and its `service_entries`, return text with the AREA FACTS block), `local/recording/snapshots/s4/unit-specs/*.yaml`, `snapshots/s3/business/facts/local.md`, `local/inputs/wireframes/wireframes/briefs/**` (each page's `office`, `area`, `services`, `page_role`), and the SAB equivalents `sab-recording/02-s2-prep/`, `snapshots/s2/unit-specs/`.
- Fails the read: a place unit requesting a place the Step 5b rules do not give it, a `service_entries` key not in the page briefs, a missing entry whose subject is plainly one service, an AREA FACTS block that differs from the allocator stdout, or a row about another service on a service page in the S4 specs.
- Unproven: whether the model's tag set is complete. Only the read judges it.

## Final verification (implement end)

1. `bun test ./.claude/hooks/tests/area-facts-allocation.test.ts`
2. `bun test ./.claude/hooks/tests/ia-spine.test.ts -t ia-c15` then the whole `ia-spine.test.ts` (it runs the stage 6 replays against the same wireframes)
3. `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` and `./.claude/hooks/tests/local-area-facts.test.ts` (run alone: the README records ia-spine failing in one process with client-voice-spine on a leftover temp schema root)
4. `bun test ./.claude/hooks/tests/website-writer-context.test.ts ./.claude/skills/_shared/libraries/wireframe/wireframe.test.ts`
5. `bun run hooks:typecheck`
6. `akrogon verify` (configured `cheap` check)

## Risks

- R1. A local S5 to S7 replay test may depend on S4 detail the new Step 5b changes (service pages now get 2 rows from office places plus tags). If one goes red on real recorded output with no product defect, A's one-expectation correction exception applies, with a `Test-Change:` trailer citing the recorded output.
- R2. A wireframe script may refuse zero-read synthetic input. Replace the means under the locked-decision rule and note it below.
- R3. The paid runs cost about 26 USD together and are not retried.

## Implementation notes

2026-11-24 (A, implement):
- Refines D16. Build-only synthetic sources (the zero-read competition run, marks, topic map, the evidence folder E and the business folder the scripts read) live under `local/rebuild/local/` and `local/rebuild/sab/`, not under `local/inputs/` or `local/sab-inputs/`, so the driver's consumer seed copies only what prep reads. Sidecars stay in `W/_section-source-map/` as the wireframe layout requires.
- Refines D14 and D15. The area section the gate requires (`AREA_SECTION_MISSING`: a stem holding a `city_service` page or a page with `area` needs `local-area`) is named `local-area` on the local service stem and the SAB service-area stem. The other section ids of today's stems stay where the scripts allow.
- Model-choice reading, criterion 3: which entries go into `service_entries` and with which key, and the prose places prep writes into the request, are the prep model's choice. No test holds an expected value for them. The function checks are the allocator's exits on an unknown id or key and the verbatim `SERVICE_ENTRY` stdout.

- 2026-11-24 (B, check.repair): Extend the existing client-voice-spine replay to run the real allocator on SAB S2 and local S7, as required by brief criterion 2 and design § Leaf architecture. Check that the captured S4 AREA FACTS record preserves the allocator's lines, as required by brief criterion 3. These are function checks over the existing recordings.
