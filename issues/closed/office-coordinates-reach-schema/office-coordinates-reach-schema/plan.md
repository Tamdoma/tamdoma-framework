# Plan: office-coordinates-reach-schema

Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`. Two waves: wave 1 holds U1 and U2, wave 2 holds U3 (the re-records). Not serial-solo.

Kept logs below live in `implementation/` of this leaf folder. Read each with `akrogon log <path>`.

## Read first

- `docs/reference-index.md` → `.claude/skills/AREA.md:26` (business-records scripts line).
- `.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts:112-189,217-236` (listing parse, `buildGbpProfiles`, the CLI's stop lines and list check), `business-facts.ts:37-128,228-265`, `check-business-facts.ts` (whole file).
- `.claude/hooks/tests/fixtures/ia-spine/README.md` §Stage 7 (inputs, capture command, restart triggers). `.claude/hooks/tests/fixtures/schema-spine/recordings/README.md` (layout, re-record trigger).
- `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md` (version 1.0.3, machine plan section near `:420`), `kit/schema-recommendations-template.md` (`### SERVICE-AREA Template (SAB only)` `:233`, Machine Plan, Implementation note 6).
- `.claude/skills/_shared/scripts/inject-schema-facts.ts:100-117` (merge order globals, route facts, plan route tokens) and `_shared/libraries/schema-plan/index.js:129-154` (any declared template name, string token maps).
- `.claude/hooks/tests/schema-spine.test.ts:515` ("every built page @graph equals its injected schema_facts.graph"), the reason the worker re-records.
- `learnings/LESSONS.md:63` and `:161`: `bun test` paths need the `./` prefix or zero tests run green.
- Gap: none. Every named resource exists.

## Notes for review

- N1. "Stages before 7 never read the file" (design 7). Stage 1 is a real-mode script stage, and design 5 makes `check-business-facts.ts --scope local` read the file there. The design wins: the claim is read as "the recorded model stages 2 to 6 never read it". Stage 1's cases are updated to carry the file (D8).
- N2. Brief criterion 4 says "the SAB route". Buffalo has no route bound to the SAB office `sanborn-ny`. Its 16 `SERVICE-AREA` routes bind the SAB-only template, which loses `geo` by design 6. The test reads "SAB route" as a route bound to `SERVICE-AREA` or `SERVICE-AREA-COMBO`.

## Decisions

- D1. Record. `facts/office-coordinates.yaml` is `offices: [{name, coordinates: {latitude, longitude} | null}]`, one row per `gbp-profiles.yaml` office in the same order. No other key.
- D2. Builder export. `build-gbp-profiles.ts` exports `BuildError`, `Built` and a new `buildCheckedProfiles(officesFile, confirmFile, lists): { built: Built[]; stops: string[] }`. It runs `buildGbpProfiles`, makes the `CONFIRMATION_REQUIRED: <office>: ...` stop lines with no prefix, and runs `checkGbpProfiles` on the built offices. Both CLIs call it, so the list check cannot be skipped by the new script. `Listing` gains `latitude: number | null; longitude: number | null` read from `items[0]`. `GbpOffice` output is unchanged, so builder stdout is byte-identical. Builder stderr keeps its lines with the `build-gbp-profiles: ` prefix.
- D3. Writer. New `admin-add-business-records/scripts/build-office-coordinates.ts`, same options as the builder. On any stop it prints the stop lines on stderr with its own prefix, prints nothing on stdout and exits 1. A `BusinessFactsError` or `BuildError` also exits 1 with nothing on stdout. Otherwise it prints `dump({ offices })` and writes no file.
- D4. Row rule. `coordinates` is null when `office_type` is `sab` or the listing lacks latitude or longitude. Otherwise it is the listing's numbers.
- D5. Parser. `business-facts.ts` adds `COORDINATES_FILE = 'facts/office-coordinates.yaml'`, `COORDINATES_REBUILD` (text naming `admin-add-business-records/scripts/build-office-coordinates.ts`), types `Coordinates` and `OfficeCoordinates`, and `parseOfficeCoordinates(value, profiles)`. It refuses unknown keys, names not equal to the `gbp-profiles.yaml` names in order (`FIELD_INVALID` naming the file and the rebuild), non-null coordinates on a `sab` office, and any latitude or longitude that is not a number, not finite or outside -90..90 or -180..180 (edges allowed). Field errors name `<office>.coordinates.<field>`.
- D6. Check wiring. Each `CHECKS` entry in `check-business-facts.ts` gets `localMissing: string | null`, the `MISSING_BUSINESS_DATA` detail when `--scope local` lacks the file. gbp keeps `GBP_FILE`. The coordinates entry is last, with detail `facts/office-coordinates.yaml: <rebuild text>`, and parses against `readGbpProfiles`. Last place keeps every gbp, services, market and trust refusal ahead of it, so existing refusal cases need no coordinates file. The header comment states the new requirement.
- D7. Fixtures. `ia-spine/buffalo/office-coordinates.yaml` sits beside `offices.yaml`, outside `buffalo/business/` and `wireframes/buffalo/inputs/`. It was produced at planning by running the prototype script on the three Buffalo responses (Implementation notes), and the C1 case asserts it equals the script output. `schema-spine/family/plan/local/business/facts/office-coordinates.yaml` is hand-written with `harrison` null (the family has no `gbp-profiles.yaml`; harrison is `sab` in `page-plan.yaml`). `capture-seo-planning.ts` stages the Buffalo file to `facts/office-coordinates.yaml`. `capture.ts` already copies the whole family `business/`. All committed with the tests.
- D8. Existing tests. ia-spine stage 1 Buffalo check, Buffalo trust build and the Buffalo trust-check loop run on a temp copy with the coordinates file (`withCoordinates`). The trust-check loop no longer checks the committed Buffalo folder in place. business-facts-check local pass cases add a matching coordinates file. business-record-lane declares both records, sees the halt for the second, writes it, then passes, and requires `halt.md` to name it. `trust-facts.test.ts` runs national scope only and is unchanged. `replaySet` is unchanged, because no stage 6 to 9 script reads the file.
- D9. Planner (`schema-recommendation.md`, version 1.0.4). Inputs add `facts/office-coordinates.yaml` from `business_data_path`. Each route's geo office is its view's office for `LOCATION`, and the office whose address the organization entity carries for `HOME` and every template with the compact organization. When that office has coordinates, the route binds the base template and its `routes[].tokens` stamp `lat` and `long` as strings of the record numbers. When they are null, the route binds `<TEMPLATE>-NO-GEO`, the base graph with every `geo` key removed. `SERVICE-AREA` and `SERVICE-AREA-COMBO` carry no `geo`. A plan with no geo-bearing route declares no `lat`/`long` token.
- D10. Kit. `kit/schema-recommendations-template.md` removes `geo` from the `SERVICE-AREA` example (the COMBO note inherits it), defines the `-NO-GEO` suffix and rule once beside the Machine Plan text, and Implementation note 6 says geo comes from the plan's route tokens and is absent on SAB and no-geo templates. The schema-spine recordings README trigger already names the kit, so it needs no edit.
- D11. Rendering doc. `dev-build-astro/libraries/schema-graph-rendering.md:43`: `[LAT]`/`[LONG]` come from the plan's route tokens, not Step 0.5 business-data discovery. Build prep adds no coordinates row (design 6).
- D12. Blueprint and lane docs. `local-business-website.md` records step runs `build-office-coordinates.ts` with the same arguments right after a successful builder run and Writes its stdout to `facts/office-coordinates.yaml` under the Write gate. A stopped builder run writes neither. `halt.md` `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` text becomes both records, adding `MISSING_BUSINESS_DATA: facts/office-coordinates.yaml` with the same recovery and the script's stdout as `records[].content`. `admin-add-business-records/SKILL.md` adds the record shape and the render route: from supplied facts, null coordinates when none. `.claude/skills/AREA.md:26` names the new script.
- D13. Open question answered: yes, the worker stage's inputs change. The worker handoff's `work.items` carry `schema_facts` injected from the producer-local plan, and `schema-spine.test.ts:515` compares the worker's recorded pages with that injection. The producer-local re-record drops `geo`, so the injected graphs change and the worker re-records under the grant's conditional operation.
- D14. Re-record order and restart boundaries. Commit U1 and U2 first (drivers archive committed HEAD and refuse a dirty tree). Then: producer-local, commit; worker, commit; Buffalo seo-planning, commit. Each recording is one restart boundary. A red run follows lifecycle-rules: no second launch of that operation before a free reproduction of the cause passes after repair.
- D15. Recordings not re-recorded. `seo-planning/national`, `seo-planning/ecommerce`, `producer-national` and `producer-ecommerce` share the kit and subroutine but plan no office. The edit changes only office routes, the SAB template and the no-geo rule. Their proven properties (check-seo-plan passing, the reader parsing) cannot be reached by it. No fresh run under the fresh-call rule, and the grant names none of them.
- D16. Concurrent leaf `seo-targets-ia-keyword` (design). If it merges first, this leaf re-records Buffalo seo-planning and producer-local and worker on the merged inputs. If this leaf merges first, that leaf re-records. Never hand-merged.

## Interfaces

- `facts/office-coordinates.yaml`: `offices: [{name: string, coordinates: {latitude: number, longitude: number} | null}]`.
- `build-gbp-profiles.ts`: `export class BuildError`, `export type Built`, `export type CheckedBuild = { built: Built[]; stops: string[] }`, `export function buildCheckedProfiles(officesFile: string, confirmFile: string | null, lists: LocationLists): CheckedBuild`.
- `build-office-coordinates.ts --offices <file> --serp-list <file> --ads-list <file> [--confirm <file>]`: exit 0 YAML on stdout, exit 1 nothing on stdout, exit 2 usage.
- `business-facts.ts`: `COORDINATES_FILE`, `COORDINATES_REBUILD`, `Coordinates`, `OfficeCoordinates`, `parseOfficeCoordinates(value: Yaml, profiles: GbpProfiles): OfficeCoordinates`.
- Schema plan v1: route tokens `lat`, `long` (strings). Template name `<TEMPLATE>-NO-GEO`.

## Waves

Wave 1 (U1 and U2 share no path and no test resource):

- U1 records. Owns `admin-add-business-records/scripts/{build-gbp-profiles,build-office-coordinates,business-facts,check-business-facts}.ts`, `admin-add-business-records/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workflow/orchestrator/halt.md`, `.claude/skills/AREA.md`. Tests: business-facts-check, business-record-lane, trust-facts, ia-spine stage 1. Prerequisites: none.
- U2 planner. Owns `test-audit-technical-seo/subroutines/planning/schema-recommendation.md`, `test-audit-technical-seo/kit/schema-recommendations-template.md`, `dev-build-astro/libraries/schema-graph-rendering.md`. Test: schema-spine criterion 3 case. Prerequisites: none.

Wave 2:

- U3 re-records. Owns `schema-spine/recordings/producer-local/`, `schema-spine/recordings/worker/`, `ia-spine/seo-planning/buffalo/`. Shared resource: the capture consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` and seeded consumers, the grant. Prerequisites: U1, U2 committed.

Affected docs, one line each:

- `admin-add-business-records/SKILL.md`: record shape and render route (D12).
- `.claude/workspaces/website/blueprints/local-business-website.md`: records step runs and Writes the new record (D12).
- `.claude/workflow/orchestrator/halt.md`: `MISSING_BUSINESS_DATA` recovery names both records (D12).
- `.claude/skills/AREA.md:26`: names the new script (D12).
- `test-audit-technical-seo/subroutines/planning/schema-recommendation.md`: planner rule (D9).
- `test-audit-technical-seo/kit/schema-recommendations-template.md`: SAB template without geo, no-geo variant, note 6 (D10).
- `dev-build-astro/libraries/schema-graph-rendering.md:43`: token source (D11).
- `.claude/hooks/tests/fixtures/ia-spine/README.md` §Stage 7: Buffalo input and trigger (done at planning, D7).
- `schema-spine/recordings/README.md`: no edit, its trigger already names the kit and family inputs.

## Observations per criterion

### C1. The script gives Buffalo storefronts their coordinates and Sanborn null; builder stdout byte-identical

- Boundary: CLI `build-office-coordinates.ts` and `build-gbp-profiles.ts` on the three committed Buffalo responses, `offices.yaml`, `confirmation.yaml` and the replayed location lists.
- Before: no script. Coordinates are dropped. After: rows `buffalo-ny` 42.8754464, -78.8559144; `niagara-falls-ny` 43.088544, -78.9658773; `sanborn-ny` null (its listing carries 42.8962391, -78.864442, so the SAB rule is exercised). Builder stdout equals `dump(load(gbp-profiles.yaml))`.
- Failure caught: a dropped or wrong coordinate, coordinates on the SAB office, a builder output shape change, a committed fixture drifting from the script.
- Tests: ia-spine stage 1 "Buffalo office coordinates: both storefronts ..." and "Buffalo: build-gbp-profiles.ts stdout stays byte-identical ...".
- Command: `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'stage 1: records'`. Size: seconds (about 10 s). Rerun trigger: any change to the four record scripts, the Buffalo responses, `offices.yaml`, `confirmation.yaml` or the fixture.
- Red at base: `check occ-c1-red: 1 implementation/check-occ-c1-red-1795538785993-2391575.log`. `error: Module not found ".../build-office-coordinates.ts"` → `(fail) stage 1: records > Buffalo office coordinates ...`. The byte-identity case passes at base (it guards the unchanged stdout). Its red is the break below.
- Conditions:
  - SAB always null (D4). Break: script drops the `office_type === 'sab'` clause. `check occ-break-sab-null: 1 implementation/check-occ-break-sab-null-1795538830631-2396786.log`: `error: sanborn-ny` → `(fail) ... Buffalo office coordinates ...`.
  - Builder stdout unchanged (D2). Break: `buildOffice` adds `latitude` to the office. `check occ-break-gbp-stdout: 1 implementation/check-occ-break-gbp-stdout-1795538830988-2396995.log`: `(fail) ... stdout stays byte-identical ...`.
  - "No operator input": the script takes only the builder's existing inputs, with no stdin and no prompt. The case spawns it with none. No break needed, since there is no decision to violate beyond the inputs list.
- Stages 2 to 6 never read the file (N1, design 7): `akrogon run-check --name occ-stages-2-6-grep -- sh -c "! git grep -n 'office-coordinates' -- .claude/skills/arch-research-keywords .claude/skills/arch-extract-competition-data .claude/skills/arch-create-ia .claude/skills/arch-create-wireframe .claude/skills/_shared/libraries/wireframe .claude/hooks/tests/fixtures/ia-spine/scripts ':!.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts'"`. At planning: `check occ-stages-2-6-grep: 0 implementation/check-occ-stages-2-6-grep-1795538906622-2411299.log`. Rerun at implement end, plus the full ia-spine run (stages 2 to 6 replays unchanged, `buffalo/business/` byte-identical). Stated limit (design 7): in a real project the IA model sees one more file name in its listing, and no recording covers that.

### C2. The script stops with the build; the check refuses bad records

- Boundary: CLIs `build-office-coordinates.ts` and `check-business-facts.ts --scope local` on temp folders and small location lists from real names.
- Before: no script, and the check ignores the file. After: stops give exit 1 with empty stdout and the stop reason on stderr. The check refuses a missing file (`MISSING_BUSINESS_DATA` naming the file and rebuild), name, order or count mismatch (naming the file and rebuild), non-null SAB, out-of-range, NaN, infinite or text values. It passes a matching record, a null storefront and the range edges.
- Failure caught: a record pairing an office with a refused listing, an old project silently missing the record, the SAB placeholder published, a NaN or out-of-range `geo`.
- Tests: `business-facts-check.test.ts` describes "office-coordinates.yaml ..." (15 cases) and "build-office-coordinates.ts stops with the profiles build ..." (4 cases). `business-record-lane.test.ts` "past info-gathering, ..." (halt for the second record, lane writes it, `halt.md` names it).
- Command: `bun test ./.claude/hooks/tests/business-facts-check.test.ts ./.claude/hooks/tests/business-record-lane.test.ts ./.claude/hooks/tests/trust-facts.test.ts`. Size: seconds (about 5 s). Rerun trigger: the four record scripts, `halt.md`, the lane hooks.
- Red at base: `check occ-c2-red: 1 implementation/check-occ-c2-red-1795538792360-2392870.log`, 45 pass, 18 fail: all new coordinates cases, the four script cases (`Module not found`, stderr lacks `CONFIRMATION_REQUIRED` / `read_place`) and business-record-lane (`check halts without the coordinates record: ok`).
- Conditions (each a temporary edit of the prototype, discarded):
  - Nothing printed when any office stops (D3). Break: print rows of the unstopped offices before exit 1. `check occ-break-partial-print: 1 implementation/check-occ-break-partial-print-1795538831141-2397141.log`: `(fail) ... without the confirmation ...` (Niagara has no stop, so a partial print shows).
  - The list check is part of the stop (D2). Break: `buildCheckedProfiles` skips `checkGbpProfiles`. `check occ-break-list-check: 1 implementation/check-occ-break-list-check-1795538831302-2397322.log`: `(fail) ... read_place outside the Ads list ...`.
  - Storefront without coordinates is null (D4). Break: null only for `sab`. `check occ-break-storefront-null: 1 implementation/check-occ-break-storefront-null-1795538840171-2398414.log`: `(fail) ... a storefront listing without coordinates gives null`.
  - Same order (D5). Break: compare sorted names. `check occ-break-order: 1 implementation/check-occ-break-order-1795538839531-2397929.log`: `(fail) ... offices out of gbp-profiles.yaml order ...`.
  - SAB null (D5). Break: drop the `sab` refusal. `check occ-break-sab-parse: 1 implementation/check-occ-break-sab-parse-1795538839667-2398036.log`: `(fail) ... coordinates on a SAB office ...`.
  - Edges allowed (D5). Break: `>=` for `>`. `check occ-break-range-edge: 1 implementation/check-occ-break-range-edge-1795538839788-2398133.log`: `(fail) ... coordinates on the range edges pass`.
  - Finite (D5). Break: drop `Number.isFinite`. `check occ-break-finite: 1 implementation/check-occ-break-finite-1795538839910-2398231.log`: `(fail) ... a NaN latitude ...`.
  - Required on local (D6). Break: `localMissing: null`. `check occ-break-required: 1 implementation/check-occ-break-required-1795538840033-2398322.log`: `(fail) ... a missing file on the local route ...`.
- Green on the prototype: `check occ-records-proto-green: 1 implementation/check-occ-records-proto-green-1795538868925-2400853.log`, 177 pass. The one fail is the C4 Buffalo recorded-plan case, which needs the re-record.

### C3. Hand plans through the injector and the gate

- Boundary: `inject-schema-facts.ts` CLI and the configured schema-conformance gate (`schemaGate`, script and args from `verification-gates.json`) on a hand project. The hand plan takes its HOME, LOCATION and SERVICE-AREA graphs from the kit's examples. `LOCATION-NO-GEO` is the LOCATION graph with `geo` removed (D9). Route tokens stamp `lat`/`long` from a hand record (buffalo-ny with coordinates, niagara-falls-ny null, sanborn-ny SAB). The facts file carries no coordinates (D11).
- Before: the kit's SERVICE-AREA carries `geo`, leaving `[LAT]`/`[LONG]`. After: no residual `[LAT]`/`[LONG]`, injected `geo` on `/` and `/locations/buffalo-ny/` equals buffalo-ny's numbers, no `geo` on the null storefront or SAB route, gate exit 0 `schema-conformance: ok`.
- Failure caught: a residual coordinate token shipped, a SAB template carrying a placeholder `geo`, a stamped value not reaching the page.
- Test: `schema-spine.test.ts` "office coordinates reach the plan ... > storefront routes carry their office coordinates, ...".
- Command: `bun test ./.claude/hooks/tests/schema-spine.test.ts -t 'office coordinates'`. Size: seconds. Rerun trigger: the kit, the injector, the verifier, the schema-plan reader.
- Red at base: `check occ-c3-red: 1 implementation/check-occ-c3-red-1795538792522-2393711.log`: `error: residual geo tokens on /service-areas/erie-county/` (`[LAT]`, `[LONG]`).
- Green with the planned kit edit (temporary): `check occ-c3-proto-green: 0 implementation/check-occ-c3-proto-green-1795538848917-2399055.log`.
- Conditions:
  - SAB template carries no geo (D10). Red at base above.
  - A null storefront binds the no-geo variant (D9). Break: bind niagara-falls-ny to base `LOCATION`. `check occ-break-no-geo-variant: 1 implementation/check-occ-break-no-geo-variant-1795538849099-2399206.log`: `error: residual geo tokens on /locations/niagara-falls-ny/`.
  - Stamped tokens reach the page (D9, injector merge order). Break: injector drops `...binding.tokens`. `check occ-break-plan-tokens: 1 implementation/check-occ-break-plan-tokens-1795538849268-2399350.log`: `error: residual geo tokens on /`.

### C4. The re-recorded plans carry the planner's reading

Model stage. The planner text (D9, D10) is a model-facing input of `seo-planning/buffalo` (ia-spine stage 7), `producer-local` (schema-spine stage 1) and, through the injected handoff, `worker` (schema-spine stage 7).

- Recordings: one real run each under `readiness.yaml` `grants[0]` (`by: standing`, 2026-11-23, bounds none). Commands, from a clean committed worktree, in this order:
  1. `akrogon run-check --name occ-rec-producer-local -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-local`, then commit.
  2. `akrogon run-check --name occ-rec-worker -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage worker`, then commit.
  3. `akrogon run-check --name occ-rec-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case buffalo`, then commit.
- Model-facing inputs: the subroutine, kit, SKILL.md planning text, the case page plan, wireframes and business folder plus the coordinates record. For the worker: the injected `schema_facts` handoff.
- Budget: the drivers take no session or minute parameter, so none is passed. Size from `issues/timings.jsonl`: `seo-rec-buffalo` green 433 s (claims-need-a-record, 2026-11-24), recorded wall 384 s and 2.43 USD. No history for the schema-spine stages: unknown, guessed under 15 min each.
- Consumers that replay them, with the one-right-answer checks:
  - ia-spine stage 7 "office coordinates in the recorded Buffalo plan ...": injected with no facts coordinates, no route keeps `[LAT]`/`[LONG]`, `SERVICE-AREA`/`-COMBO` routes carry no `geo`, `HOME` and `LOCATION` carry `geo`, `LOCATION` geo equals its own office's record numbers, every other `geo` equals a storefront's record numbers. Source: the record (one right answer). Which storefront HOME takes is read, not tested.
  - ia-spine stage 7 `[seo-c1]` and the rest of stage 7, stage 8, and the stage 9 joined-run cases on the re-recorded Buffalo plan.
  - schema-spine "the recorded producer-local plan binds no geo on any route": the family record is all null (SAB), so no bound template and no injected graph carries `geo`.
  - schema-spine stages 1 to 10 on producer-local and worker, including `:515` page graph equals injection.
- Commands: `bun test ./.claude/hooks/tests/ia-spine.test.ts` and `bun test ./.claude/hooks/tests/schema-spine.test.ts`. Size: minutes (both suites, schema-spine includes a real astro build). Rerun trigger: a re-record, or any trigger in the two READMEs.
- Red at base: `occ-c1-red` above, `error: residual coordinates token on /` (stage 7 Buffalo case), and `occ-c3-red` above, `error: / template carries no geo` (producer-local case).
- Unproven: which office's coordinates a multi-storefront HOME takes, and the planner's prose. The reviewing seat reads `seo-planning/buffalo/output/schema-recommendations.md` (plan `routes["/"].tokens`) and `log.md`.

## Criterion tests

Committed on the leaf branch before product code as `49a2113267`, one commit with `Test-Change` trailers for the four existing test files, `capture-seo-planning.ts` and `ia-spine/README.md`. New: `fixtures/ia-spine/buffalo/office-coordinates.yaml`, `fixtures/schema-spine/family/plan/local/business/facts/office-coordinates.yaml`.

## Credentials

The design names no variable. `akrogon status office-coordinates-reach-schema` prints no `Missing:` line (`env_names: []`). Paid launches use the host's claude CLI login under the grant.

## Risks

- R1. The planner may stamp `lat`/`long` under other token spellings. The injector canonicalizes names (`[LAT]` → `lat`), and the C4 case checks the injected graph, not the spelling.
- R2. The concurrent leaf may land first (D16). Then this leaf re-records on the merged inputs.
- R3. The Buffalo plan has 42 routes, so a planner miss on one route turns the C4 case red. That is a product red: fix the planner text and re-record, never edit the test.

## Implementation notes

### 2026-11-24 (A, plan.synthesis)

- A prototype of D2 to D6 made the C1 and C2 cases green and served the deliberate breaks. It was removed before the test commit and kept as `/var/tmp/akr-1000/6855/4aa152ea/claude-1000/-home-ivan--akrogon-worktrees-framework-office-coordinates-reach-schema/7ba42cfa-ca0c-417d-9d0c-75e217d06096/scratchpad/prototype-records.patch` (scratch space, may be cleared). The decisions above are authoritative.
- `ia-spine/buffalo/office-coordinates.yaml` came from that prototype: `bun .claude/skills/admin-add-business-records/scripts/build-office-coordinates.ts --offices .claude/hooks/tests/fixtures/ia-spine/buffalo/offices.yaml --confirm .claude/hooks/tests/fixtures/ia-spine/buffalo/confirmation.yaml --serp-list integrations/tests/fixtures/dataforseo/locations-us.json --ads-list .claude/hooks/tests/fixtures/ia-spine/recordings/locations-ads-us.json`, exit 0. The C1 case rechecks it against the final script.

### 2026-11-24 (A, implement)

- The prototype patch is copied to `implementation/prototype-records.patch` so the U1 worker can read it. It refines D2 to D6 only as an aid. Where it differs from a decision, the decision wins.
- Kit headings keep their `### HOME Template`, `### LOCATION Template` and `### SERVICE-AREA Template` prefixes, because the C3 case finds kit blocks by those prefixes (D10).
- The subroutine's own Base Template B serves SERVICE, SERVICE-LOCATION and SERVICE-AREA. Under D9 the SERVICE-AREA and SERVICE-AREA-COMBO plan graphs drop `geo` from that example, while SERVICE and SERVICE-LOCATION keep it (D9, D10).
- Model-choice reading (design 6, "HOME takes the coordinates of the office whose address it carries"): which storefront's address and coordinates a multi-storefront HOME carries is the planner's choice. The C4 case checks only that HOME's `geo` equals some storefront's record numbers (one right answer from the record). The reviewing seat reads `routes["/"].tokens` in the re-recorded Buffalo plan.
- Worker worktrees: `/home/ivan/.akrogon/worktrees/framework/office-coordinates-reach-schema-u1` (U1), `-u2` (U2), `-u3` (U3).

### 2026-11-24 (B, check.repair)

- For a coordinates-only halt, reuse the prior successful profiles build's saved inputs before gathering new data. This applies the #716 no-operator-step lock and design decision 3's same-inputs rule to halt recovery (F3).
