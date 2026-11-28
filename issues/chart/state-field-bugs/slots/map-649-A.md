# Map A: #649 resume on main f68f938659

## 1. Still reproduces

Yes, by contract. `compute-batch-assignments.md` Step 4.5 writes one unit per page with `path` its page file, and Step 2.2 attaches `schema_facts` inline per unit and lists `schema_unit_ids`. `page-assembly.md` Page File Strategy Gate and `#### Named Template Types` step 2 still require one root rest route `src/pages/[...<param>].astro` per family. `batch-lane.ts` `validatePartition` still refuses `output_path collision`, and `repair`/`fit` still refuse `unit-over-limit`. Nothing since 2026-11-18 changed this mechanism.

## 2. What changed nearby since the parked draft

- Render-gate unit derivation is solved at head. `verify/render-coverage.md` "Page-unit derivation" (closed leaf issues/closed/repair-loop-closure/page-unit-from-page-map) looks a route up in `.page-map.json` and matches the entry's one `src/pages/` source to the manifest unit's `path`, ignoring the page map's member `unit_id`. A family unit whose `path` is the route file therefore owns every member route with no new mapping. `finished-site-review.md` points at that derivation. Review points B F5 and C (render-coverage, finished-site-review ownership) and draft criterion 5 drop.
- Page data is derived by script now (`src/data/<family>/<slug>.json`, page-assembly input `data_files_path`). The route loads member data by `unit_id` at build time, so the worker never reads member JSON.
- The schema-spine worker recording was re-captured 2026-11-25T00:51Z (`recordings/worker/meta.json`, `capture.ts --stage worker`), so the capture path works on this machine.

## 3. Mechanism and smallest class fix

The batch lane assumes one page file per unit, and schema facts ride inside each unit. The class fix: a family is one unit whose `path` is its route file, and schema facts leave the batch lane. The injector already prints `{ "<route>": schema_facts }` for every planned route. Prep writes that output to one data file (`src/data/shared/schema-facts.json`, offer runs `src/offers/<slug>/data/schema-facts.json`). Every page imports it at build time and emits its own route's graph. `generate-status-pages.mjs --schema-facts` already reads this exact shape.

What this removes: `schema_unit_ids`, the `SCHEMA_FACTS_MISSING` check in `create`, the `schema_facts` join and refusal in `repair`, the inline-facts paragraph in `dev-assemble-batch/SKILL.md` Read stage, and the "repair unit carries schema_facts back" sentence in `page-assembly-finalize.md`. What still catches a missing route: the injector halts `SCHEMA_FACTS_MISSING:<route>` at write time, prep halts on a planned route with no page, and the post-build `schema-conformance` gate checks every planned route's graph.

What it could break later: an in-flight manifest written before the change has inline facts and no file, so the build fails on the missing import until prep reruns. A dual reader would keep that case working at the cost of keeping both transports.

## 4. Review points at head

- Family `unit_id` collision (C): reuse the composition lane's id, the family key (`page-planner.md`: "the lowercase template-type name for template units"), so assembly adds no new id scheme. A custom slug equal to a family key already collides in the composition manifest. A's reading.
- `unit_type` (C): keep `page`. `dev-assemble-batch` maps `page` to `phases/page-assembly`, which already branches on membership.
- Custom-page facts (D R2): settled by one transport for every page (section 3).
- Owned consumers (C, D R3): `page-assembly.md` (Named Template Types, CUSTOM Pages schema step) and `page-assembly-finalize.md` (one sentence) are owned. render-coverage and finished-site-review are not touched (section 2).
- Form keys (B F4): `forms-provision.md` Step 1 records a template form's routes as every `pages[]` member route under one key. Siblings share one composition, so their rows are identical. Step 4.4 stamps a family unit with each row whose `routes` meet any member route. `context-build.ts` is untouched. No two-scope case exists for a family.
- Model-written route (D R4) and prose prep (E P3): the route is written by the worker, so proof of rendering needs a recorded worker run. Prep is prose: its script-checkable part is `create`/`fit` over the new manifest shape.

## 5. Recordings and proof

The leaf changes model-facing worker inputs (`schema-graph-rendering.md`, `dev-assemble-batch/SKILL.md`, `page-assembly.md`). Under the README re-record trigger the worker stage (stage 7) is stale and is re-captured with `capture.ts --stage worker`. The fixture's local plan has only four custom routes (`family/facts.json`), so a family with at least two planned members needs new planned routes. Adding them changes the family plan inputs, which re-records `producer-local` too. National and ecommerce producers replay through the reader only and stay valid. Both paid sessions fall under the standing 3b grant (door's reading, signposts Needs). capture.ts takes no budget parameter. The seat runs it through `akrogon run-check`.

Cheapest proofs:
- Size and collision: own test running `create` and `fit` over a synthetic manifest with custom units and one 150-member family unit. Red at head, green after. Free.
- Per-member render and binding: the spine's real astro build over the re-recorded pages, comparing family membership with emitted URLs and bindings by member id. A removed binding fails it.
- One-member fact change: edit one route's entry in the facts file and rebuild over the same recorded pages. Only that page's JSON-LD changes. Free once recorded.

## 6. Forks

- Q1 Facts transport: (a) one file for every page, batch lane carries no facts; (b) file for families only, custom units inline. Pick (a), signpost 3a/4a: one transport, code removed. (b) keeps two transports and every check that guards both.
- Q2 Old manifests: (a) no dual reader, the recovery is a prep rerun; (b) read inline or path. Pick (a). Manifests are per run and prep rewrites them. (b) keeps the code Q1 removes.
- Q3 Family unit shape: unit_id family key, `unit_type: page`, `path` the route file, `spec_path` `templates/<key>.json`, `form_keys` the rows meeting member routes. One option with a stated reason. No real alternative.
- Q4 Proof: recorded worker run (paid, standing) versus a hand-written fixture route. Pick recorded. A hand-written route proves nothing about the changed instructions (D R4).

## 7. Pitfalls

- A 490 KB JSON import in every page: static build only, nothing ships to the client. Build memory is fine at this size.
- An offer run must keep its file under `src/offers/<slug>/data/` (page-assembly "Offer-Scoped Paths").
- Bindings: the route records one binding per member (existing step 8), so `.page-map.json` and render coverage keep working.
- batch-lane-fixtures tests for inline schema_facts in create and repair pin removed behavior. They are deleted with reason, not rewritten.

## 8. Key parts and observations

- Existing capture path: `capture.ts` usage line, free (no `--stage`). Last real run is recorded in `recordings/worker/meta.json` 2026-11-25.
- Existing checkers kept green: `schema-spine.test.ts` and `batch-lane-fixtures.test.ts` baselines at head.
- render-coverage page-unit derivation: prose run by the gate agent, unchanged, not a criterion here.

## 9. Overlaps

No open leaf names these files (grep over issues/open designs and briefs). Open `specs-hold-no-copies` and `h1-from-seo-plan` touched dev-build-astro but not these sections. repair-loop-closure and extraction-lane are handed off and only cite #649.

## 10. Split

One leaf, family-route-unit, sources #649. No blocked-by.
