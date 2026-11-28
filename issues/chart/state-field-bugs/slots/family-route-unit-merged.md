# Merged notes: family-route-unit (#649 resume), maps A and C at head f68f938659

Sources: slots/map-649-A.md, slots/map-649-C.md.

## Agreed facts

- #649 still reproduces (A,C). C's scratch run: member units on one route file give `output_path collision` (`validatePartition`), and one 150-member family unit with inline facts gives `unit-over-limit ... size=617281` (`batch-size-fit.ts`). A: Step 2.2 and Step 4.5 of `compute-batch-assignments.md` are unchanged since 2026-11-18.
- Render-gate unit derivation is already on main (A,C). `verify/render-coverage.md` "Page-unit derivation" matches the `.page-map.json` entry's one `src/pages/` source to the manifest unit's `path` (closed leaf repair-loop-closure/page-unit-from-page-map). A family unit whose `path` is the route file owns every member route unchanged. Draft criterion 5 and the render-coverage and finished-site-review ownership points drop.
- Page data is derived per member by script (A,C): `derive-page-data.ts` writes `src/data/<family>/<unit_id>.json`, and the route loads it at build time.
- The batch lane and worker already run the family-unit shape (C): composition-spine `recordings/stage-10` (2026-11-24) is a real `dev-assemble-batch` run on unit `service-template`, `path: src/pages/[...service].astro`, with two members. Only the prep prose produces the wrong shape.
- Recordings (A,C): the schema-spine worker stage is stale and is re-captured with `capture.ts --stage worker`. One paid session, under the standing 3b grant (door's reading). National and ecommerce producers stay valid.
- A free observation (A): `capture.ts` run without `--stage` falls through to `buildConsumer`, which refused `dirty-worktree` before any session. The capture must run from a committed, clean tree.
- `unit_type` stays `page` (A,C). `dev-assemble-batch` maps `page` to `phases/page-assembly`, which already branches on membership.
- One leaf, sources #649, no blocked-by (A,C). The `batch-lane.ts` overlap with open `specs-hold-no-copies` is merge order only (C).
- Prep is prose (A,C). Its script-checkable part is `create`/`fit` over the new manifest shape. A 150-member family must be in that fixture, or the size half of the seed stays unproven (C P6).

## Options

### Q1 Facts transport

- (a) One data file for every page, and the batch lane carries no facts (A). Prep writes the injector's `{ "<route>": schema_facts }` output to `src/data/shared/schema-facts.json` (offer runs: `src/offers/<slug>/data/schema-facts.json`). Every page imports it and emits its route's graph. This deletes `schema_unit_ids`, the `create` `SCHEMA_FACTS_MISSING` check, the `repair` facts join and its refusal, the worker's inline-facts paragraph, and finalize's "repair unit carries schema_facts back" sentence. Already caught elsewhere: the injector halts on a planned route with no facts entry, prep halts on a planned route with no page, and the post-build `schema-conformance` gate checks every planned graph. Cost: an in-flight manifest written before the change fails the build at the missing import until prep reruns.
- (b) Every page uses the path form `schema_facts_path`, and `loadDeclaredBatches`/`repair` read either inline or path (C, per the 2026-11-18 final shape r3). The repair guard learns the path form. A per-unit file-existence check stays in the lane (C F6a). Cost: two transports kept for old manifests.
- (c) Families use the file and custom pages stay inline (rejected by A,C): two transports forever.

### Q2 Family `unit_id`

- (a) Bare family key, the composition lane's template id (A). Cost (C): `validatePartition`'s `byId` map silently overwrites a duplicate id, so a custom slug equal to the key drops a unit with no error.
- (b) `family:<key>`, disjoint from every route-derived slug by construction (C). Precedent for a colon id: render-coverage's `site-review:<cause>` operator entries. A found no file-name use of `unit_id` in the lane scripts.
- (c) `<key>-template`, the composition-spine stage-10 fixture's id (seen by C). Still collides with a slug of that name.

### Q3 Form keys on a family unit

- (a) Stamp the family unit with every `form-keys.yaml` row whose `routes` meet any member route, with `routes` stripped as today (A). `forms-provision.md` Step 1 gives a template form one key whose routes are all `pages[]` members. Siblings share one composition, and a stem split makes a separate family, so the rows are identical for every member.
- (b) Keep `routes` on family rows, and the member page selects the rows whose routes contain its own route (C). The proof shows two members with different forms. Cost: selection logic in the model-written route for a case A finds cannot arise.

### Q4 Proof

- Agreed (A,C): own test for `create`/`fit` over custom units plus a 150-member family unit, red at head and green after. The re-recorded schema-spine worker session is the proof of the model-written facts import. A hand-written route alone would leave the instruction change unproven (D R4).
- Differ: A would add a family with at least two planned members, which needs new planned routes and so a `producer-local` re-record (a second paid session). C keeps the producers as recorded and uses one session. The local plan binds only `/`, `/services/drain-cleaning/`, `/contact/`, `/thank-you/` (`family/facts.json`).
- C proposes budget `env AKROGON_SESSIONS=2 AKROGON_SESSION_MINUTES=30`. A notes `capture.ts` reads neither variable, so its budget is the run-check timeout the seat sizes.

## Pitfalls and what removes each

- Silent duplicate id (C P1): Q2 (b), and the test asserts manifest ids, not only exit codes.
- Step 3 and 4.5 examples still show one unit per page (C P2): the leaf rewrites those examples.
- The facts file is a prep-time snapshot (C P4): the subroutine names prep rerun as the refresh path, with no repair-lane re-injection.
- The offer lane skips derive-page-data (C P5): the offer facts location is checked against "Offer-Scoped Paths", not assumed.
- Member `unit_id` in `.page-map.json` is not the batch unit (C P7): the join stays unchanged.
- A 490 KB JSON import per page (A): static build only, nothing ships to the client.
- batch-lane-fixtures tests for inline facts in `create` and `repair` (A): under Q1 (a) they pin removed behavior and are deleted with reason.

## Points where the slots differ

Q1 (a vs b), Q2 (a vs b), Q3 (a vs b), Q4 (second producer session or not, and the budget form).
