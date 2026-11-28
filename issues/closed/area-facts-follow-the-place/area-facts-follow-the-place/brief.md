# Brief: area-facts-follow-the-place

## What

write-content prep Step 5b point 2 keys each area-using unit's places on named page-brief fields. SAB rules apply first and stay as they are. Then:
- a PLB landing (`page_role: gbp_landing_page`) covers its `geo-areas.md` rows;
- a unit with `area` covers that area;
- another unit with `office` and no `area` covers its office's scope places (scope `location` is the office).

"The location it serves" is deleted.

The prep model names `service_entries: {<entry id>: <service key>}` per place for entries about one service. Step 7 AREA FACTS records that list verbatim.

`allocate-area-facts.ts` takes the wireframes folder as a third argument and reads each requested unit's page brief by the spec's `route` (`page_role`, `services`) and every page brief's `services`. It:
- deals one row per place to a landing, keeps two rows for any other multi-place unit, and drops the quota for single-place units, dealing by the existing round-robin in `unit_id` order, single-place units first within each round;
- gives a tagged entry only to a unit whose `services` hold the key or are empty;
- exits 1 on a tagged id absent from `facts/local.md` or a key in no page brief;
- gives a place's folder row to at most one unit across requested and held specs;
- keeps `UNRESEARCHED` and today's `EXHAUSTED` lines, and adds `EXHAUSTED <unit> <place>` for a single-place unit that ends with no research row.

The client-voice-spine local and SAB inputs are rebuilt in the current wireframe layout (tree-form `ia.md`, stamped `page-plan.yaml`, synthetic sidecars, script outputs), and `capture-local.ts` passes `page_plan_path`. Both cases are then recaptured from S1 under this leaf's grant. This leaf consumes `PageBrief.office` from page-sources-follow-the-office, `PageBrief.area`, `services` and `page_role` from page-briefs-name-their-area, and the page-plan stamp (tree-form `ia.md`, stamped `page-plan.yaml`) from page-plan-carries-identity.

## Why

Every service-in-town page gets the whole office's places, and the allocator fixes two rows, ignores the unit's service and shares one place's pool across siblings. As a result, pest pages carry other pests' facts and town pages run thin (Tamdoma/tamdoma-framework#719).

## Done-criteria

The door's criteria under full autopilot (seed decision #719 has no Done when), each covering the lock "place pages ... using that area's own facts, none shared with siblings".

1. In the allocator's own test over a synthetic facts file and page briefs with `area`, `office`, `services` and `page_role`:
   - every single-place unit's research rows are from its own area only, and no id appears on two specs;
   - an entry tagged for one service reaches only that service's unit or a unit with no service;
   - a town's only entry goes to its own page before a multi-place unit;
   - a landing gets one row per place and an office service page two;
   - the folder row reaches at most one unit;
   - a single-place unit left without research rows prints `EXHAUSTED <unit> <place>`.
   Deliberate breaks: an unknown tagged id and an unknown service key each exit 1. Proof: `bun test ./.claude/hooks/tests/area-facts-allocation.test.ts`, red first.
2. The rebuilt client-voice-spine local and SAB cases (SAB: every service-area unit keeps its SAB places) are recaptured from S1 by one real `capture-local.ts` run each under this leaf's grant, from the leaf's committed tree. The client-voice-spine suite replays them with the real allocator (`bun test ./.claude/hooks/tests/client-voice-spine.test.ts`). The recordings are script output, never hand-patched.
3. Model choice, read by the reviewing seat on the recaptured S4 prep: each place unit covers only its own place by the Step 5b rules, the `service_entries` list names, with a service key from the page briefs, the entries whose subject is one service, and the AREA FACTS block shows it verbatim. A row about another service on a service page in the recaptured S4 specs fails the read.
