# Plan: local-area-facts

Synthesis by slot A. Debate is off (`debate: "no"`), so this plan comes directly from `brief.md`, `design.md`, `readiness.yaml` and the live worktree at `e8b66d89c`. All three blockers (voc-research-step, selected-page-rewrite, copy-review-step) show `phase: merged` and their code is on this branch.

## Read first

1. `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` (lines 77, 105, 106, 107, 168, 172, 179 and their history files).
2. Leaf `brief.md`, `design.md`, `readiness.yaml`. Merged sibling plans: `client-research/voc-research-step/plan.md` (D2-D4, D11-D12, IN1-IN5), `rewrite-round/selected-page-rewrite/plan.md` (D1-D6, N8, I1), `copy-review/copy-review-step/plan.md` (D4, D13).
3. Research skill: `.claude/skills/write-research-voc/SKILL.md`, `kit/quickref.md`, `subroutines/discovery/gather-quotes.md`, `subroutines/finalize/save-research.md`, `scripts/check-voc-research.ts`, `_shared/libraries/r0-intel-method/voc-mining.md`.
4. Route mechanics: `.claude/schemas/skill.schema.yaml:190-202`, `.claude/workflow/orchestrator/handoff-schema.md:72,101,235-241`, precedent `.claude/skills/arch-create-ia/SKILL.md:156-175`.
5. Write authority, already landed by business-output-authority: `hook-state-tracking.ts:46-74,977`, `business-write-gate.ts:233-243` (`classifyDeclaredBusinessPath`), `validate-write-lane-reachability.ts:103-113`, `declared-output-window.test.ts:921-944` (the voc+facts pair case already passes).
6. Blueprint: `.claude/workspaces/website/blueprints/local-business-website.md` (phase YAML :19-22, Phase 1r :690-715, Handoffs :1316-1335).
7. Prep: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Rewrite Mode :104-111, Step 0b :133-149, Step 2.6b unflagged list :247, Step 2.6c :251, local spec template :332-418, Step 5 :681, Step 7 :729-774), `prep/init-manifest.md`, `kit/contracts.md:100-115`.
8. Writers: `units/location-page.md` (:58, :72-118, Step 5 :169-181), `units/service-page.md:251`, `units/core-homepage.md:99,144-146`, `units/core-contact.md:99,137-139`, `libraries/writer-brief.md`.
9. Item builder: `.claude/skills/_shared/scripts/batch-size-fit.ts` (`createBatchItems`). Items carry `spec_path`, so specs carry `area_facts` with no lane change.
10. Review: `.claude/skills/write-review-copy/subroutines/lanes/website.md`, `SKILL.md:100-140`.
11. Spine and drivers: `.claude/hooks/tests/client-voice-spine.test.ts` (stage 2 :468-540, stage 3 todo :543), `fixtures/client-voice-spine/scripts/capture-research.ts`, `capture-website.ts` (rewrite case), `capture-review.ts`, `fixtures/client-voice-spine/website/README.md`, `lib/session-trace.ts:197-248`, `lib/satellite-replay-consumer.ts`.
12. Fixture: `fixtures/client-voice-spine/website/business/` (byte copy of the chart fixture). Five places in `locations/summit/geo-areas.md`: Summit, New Providence, Chatham, Berkeley Heights, Madison. `inputs/rewrite/ia/` has the 6-page IA (home, 3 services, summit, contact).

Gap: `docs/reference-index.md` has no entry for the client-voice spine or the batch lane. It links only the skills and hooks AREA files. Nothing missing blocks this plan.

## Credentials

The design names no env variable. `akrogon status local-area-facts` prints no `Missing:` line. Live runs use the operator's Claude Code login and the blepsis profile under `readiness.yaml` grants[0]. See B1 for a gap in the grant's operation list.

## Decisions

- **D1 Route `local`.** In `write-research-voc/SKILL.md`:
  - `routes.local: [discovery/gather-quotes, finalize/save-research, discovery/gather-local-facts, finalize/save-local-facts]`. `routes.default` is unchanged.
  - `produces` gains `local_facts_path` → `/.spec/shared/business/facts/local.md` (markdown). Both entries stay route-neutral.
  - A short table in Dispatch states which route writes which path and the exact `outputs.business_paths` each route's handoff declares:
    - default: `["/.spec/shared/business/voc/research.md"]`
    - local: `["/.spec/shared/business/voc/research.md", "/.spec/shared/business/facts/local.md"]`
  - Process runs the VOC decision and the facts decision separately. On `local`, a VOC `reuse` skips only the two VOC subroutines and the facts pass still runs.
  - The default route's behavior and text are unchanged apart from that table.
  - `context_loading.targets` loads a new skill library `libraries/local-facts.md` for the two new subroutines only. It holds the method and the one definition of the facts file format (D2).
  - `bun run generate:deps` regenerates `skill-dependencies.yaml` for the new `produces` key. A `canonical_paths` entry is added only if `contracts:verify` demands one, as with `voc_research_path`.
  - Write authority, the declared-output window and write-lane reachability need no change. business-output-authority already covers the pair. Reachability evaluates every `produces` entry through `classifyDeclaredBusinessPath`.
- **D2 Facts file format** (`facts/local.md`). YAML frontmatter plus a short readable body:
  - `built: <ISO date>`, `route: local`
  - `scope.places[]: {place, location, source_path, folder_text}`. `location` is the PLB `locations/<city>` slug, or `null` for SAB. `folder_text` is the owner's own text for that place, verbatim.
  - `sources_tried[]: {place, source, url, result: found|none|blocked, reason}`
  - `conflicts[]: {place, subject, owner_value, owner_source, outside_value, outside_url, retrieved}`. These are unresolved owner-record conflicts. They are never entries, and a listed conflict is not researched again until evidence changes or the operator asks for a refresh.
  - `entries[]: {id, place, type, statement, excerpt, context, url, retrieved, subject, qualifications: {place, time}}`. `type` is one of `history | landmark | neighbourhood | community | geography | market`. `id` is stable: `<place-slug>-<nn>`. `url` must be https. `excerpt` is verbatim. `qualifications.time` says when the fact holds, `"current"` when nothing narrower applies.
- **D3 Check script.** `write-research-voc/scripts/check-local-facts.ts <path>`.
  - It exports `parseLocalFacts(text: string): LocalFacts` (typed, js-yaml at the boundary) and `placesWithoutEntries(facts: LocalFacts): string[]`. The allocator imports both, so one parser serves the writer and the checker (lesson 106).
  - Exit 0 prints `usable`, then one `NO_AREA_FACTS <place>` line per scope place with zero entries.
  - Exit 1 prints `check-local-facts: <CODE>: <detail>`. Codes:
    - `FILE_MISSING`, `NO_FRONTMATTER`, `FRONTMATTER_INVALID`, `FIELD_MISSING`
    - `PLACE_UNKNOWN`: an entry's place is not in `scope.places`
    - `UNKNOWN_TYPE`, `DUPLICATE_ID`, `URL_NOT_HTTPS`, `ENTRY_FIELD_MISSING`, `CONFLICT_FIELD_MISSING`
    - `NO_PLACES`
- **D4 Local research steps** (`discovery/gather-local-facts`, `finalize/save-local-facts`):
  1. Build the current places from the folder before IA:
     - SAB: the business folder's `service_areas` record (the source `arch-create-ia/subroutines/mapping/sab-service-areas.md` reads).
     - PLB: each `locations/<city>/geo-areas.md` row.
  2. Compare them with the saved `scope.places` (place and location only) and decide:
     - `build`: no file exists.
     - `reuse`: same places and no `refresh: true`. Nothing is written.
     - `gap`: places were added or removed. Research only the added places. Keep the saved entries, conflicts and sources of unchanged places. Drop removed places.
     - `refresh`: `refresh: true`. Rebuild all places.
  3. Per place, in one batched pass per site and never per page:
     - First check the owner's own place claims in the folder (`folder_text` and location `info.md`).
     - An outside source that disagrees with an owner claim becomes a `conflicts[]` row, never an entry, and the folder is never edited.
     - Between outside sources, the better public source wins and both are logged in `sources_tried`.
     - Gather a few solid entries per place, with no retrieval or clock cap.
  4. Write the draft under `outputs.deliverable_dir` and run D3 until it exits 0, fixing or dropping entries and never inventing any. Then copy it to `facts/local.md` with ONE Write. The earlier file stays until that Write.
  5. A facts-pass failure (the check cannot pass, or the run is stopped) leaves `voc/research.md`, already saved in step 4 of the VOC flow, and the earlier `facts/local.md` untouched. The reply says `AREA_FACTS_FAILED <reason>`.
  6. The reply ends with one line per issue for the operator: `NO_AREA_FACTS <place>` for each place with no entry, and `OWNER_CONFLICT <place> <subject>` for each conflict.
  7. The log adds `facts_decision`, `reason`, `facts_calls` (searches and fetches), `facts_started` and `facts_finished`. Tokens come from the run's `claude -p` JSON (`modelUsage`), which the capture driver records in `meta.json` (N4).
- **D5 Blueprint.** LBW phase `info-gathering-research` sets `route: local`:
  - Phase 1r text names the route, the second output and the operator lines.
  - The handoff block declares both `business_paths`.
  - The Phase 1r→2 handoff lists `/.spec/shared/business/facts/local.md`.
  - NBW, ECOM and landing stay `route: default` with VOC only. No other blueprint changes.
- **D6 Allocation script.** `.claude/skills/write-content/scripts/allocate-area-facts.ts <facts_path> <spec_dir>` reads a request on stdin: `{"units":[{"unit_id":"...","places":["..."]}]}`.
  - Held entries are the `area_facts[].id` values in every spec under `spec_dir` that the request does not name. In a create run that set is empty. In a rewrite run it holds the untouched siblings' entries. One rule covers both modes, so no mode flag is needed.
  - Each unit wants one entry per covered place for `location-page`, and 2 for every other unit type.
  - Deterministic greedy fill: units take turns in request order, one slot per turn. Each slot takes the unheld entry, among the unit's places, that minimises this key in order:
    1. the place is already used by this unit
    2. the type is already used by this unit
    3. how many requested units already hold that type for that place
    4. entry order in the file
  - It writes `inputs.area_facts[]` into each requested spec. Every other spec is never opened for write. Rows are a discriminated union:
    - `{origin: research, id, place, type, statement, excerpt, context, url, retrieved, subject, qualifications}`
    - `{origin: folder, place, text, source_path}`: one per covered place that got no entry because entries ran out, copied from `scope.places[].folder_text`. No research is triggered.
  - Stdout prints `ALLOCATED <unit_id> <n>`, `EXHAUSTED <unit_id> <place>` and `UNRESEARCHED <place>` (a requested place absent from `scope.places`: prep reports the gap and never researches).
  - Exit 1 with a named error on an unknown unit id, a missing spec or an invalid facts file (D3 parser).
  - It exports the pure `allocateAreaFacts(facts: LocalFacts, units: AreaRequest[], held: ReadonlySet<string>, unitTypes: ReadonlyMap<string, string>): Allocation` used by the CLI and the tests.
- **D7 Prep.** In `extract-unit-specs.md`:
  - **Step 5b "Allocate Area Facts"** runs right after Step 5 in every mode, and only when `<business_data_path>/facts/local.md` exists.
    - Area-using units: a unit uses area facts when one of its `inputs.sections` has a wireframe contract asking for local area content (nearby towns, neighbourhoods, landmarks, community, local history or local market).
    - Covered places: a location page covers its own location's places. Every other area-using unit covers every place of the location it serves, which is all places for a single-location PLB or an SAB.
    - Rewrite Mode: the request names only the selected units, so the script's held set protects every untouched sibling.
  - The Step 7 summary gains an `AREA FACTS` block with the script's lines. In local scope without `facts/local.md`, a `warning` DATA GAP is added and no area facts are allocated.
  - Step 2.6b's unflagged list gains `area_facts[]` (including `area_facts[].place`).
  - The local spec template gains the `area_facts` block, and `location_details` drops `neighborhoods` and `landmarks`.
  - The Rewrite Mode list names Step 5b. Step 2.6c and the hero-role-field lines are untouched.
  - `kit/contracts.md` mirrors the spec change.
- **D8 Writers.**
  - `location-page.md` drops the two `location_details` inputs, lists `inputs.area_facts` (optional) and uses it in its area section:
    - research rows: the statement within its qualifications
    - folder rows: the owner's text as written
    - no area claim beyond those rows
  - One matching line goes into the area step of `service-page.md` (FAQ local specifics), `core-homepage.md` (Service Area) and `core-contact.md` (Service Area).
  - Criterion 6's phrase is already gone from `location-page.md:58` (N2). The D11 test keeps it absent.
- **D9 Review.** `write-review-copy/subroutines/lanes/website.md` Facts gains each unit's assigned entries:
  - It reads each unit's `inputs.area_facts[]` from the manifest row's `spec_path`.
  - Local outside numbers, dates and names are checked against the page's own assigned entries.
  - Addresses, credentials, prices and service availability are checked against business records, never an area entry.
  - No new script. Proper-noun validation stays where it is.
- **D10 Live chain.** New driver `fixtures/client-voice-spine/scripts/capture-local.ts --case local`, one consumer `.temp/client-voice/local-area-facts/local-<pin>`. Setup follows voc-research-step D11 and the Restart boundaries below.
  - Seed: the website fixture business, plus one FIXTURE owner-conflict line the driver adds to the consumer's `geo-areas.md` notes: a documented town fact with a wrong year, chosen by the implementer and marked FIXTURE.
  - Inputs under `fixtures/client-voice-spine/local/inputs/`:
    - the rewrite case's 6-page IA and meta mapping, reused by path
    - area wireframes: service gains `local-context` ("one short paragraph tying the service to a nearby town, from the page's assigned area facts"), location keeps `areas-served`, home and contact have no area section
    - the review plants (S6)
  - Sessions, in order:
    - **S1** research `build`, route local, opus-5-5/medium: five places.
    - **S2** research `reuse`: no Write.
    - **S3** the driver adds one invented FIXTURE place ("Quillmere Hollow, FIXTURE invented place") to the consumer's `geo-areas.md`, then research `gap`. Expected: VOC `reuse`, facts researched for that place only, no entry for it, `NO_AREA_FACTS Quillmere Hollow`, and earlier entries byte-identical.
    - **S4** prep create (write-content `prep`, sonnet-5-5/high).
    - **S5** `batch-lane.ts create`, write-batch slot dispatch (sonnet-5-5/high), `sync`.
    - **S6** the driver applies plants, then `write-review-copy` route `website` at its live pin. The plants:
      - a sentence restating one of the summit page's assigned entries with a wrong year
      - the self-pay price `$145` changed to `$165` in a sentence beside an area mention on a service page
    - **S7** prep rewrite `rewrite_unit_ids: [sports-injury]`.
  - Recording: `fixtures/client-voice-spine/local/recording/` with `meta.json` fields:
    - `capture_command`, `source_revision`, `recorded_at`, `claude_version`
    - per session: pin, wall time, `total_cost_usd`, `modelUsage`
    - numbered session folders, `scripts.json`, and before/after snapshots of the business folder and the unit specs
- **D11 Committed tests.**
  - `.claude/hooks/tests/local-facts-check.test.ts`:
    - fail-first: red before the script exists
    - a valid file, each error code, and `NO_AREA_FACTS` for a zero-entry place
  - `.claude/hooks/tests/area-facts-allocation.test.ts`:
    - On the recorded S1 facts and the recorded S4 request, at the fixture's real count, no id appears in two units and sibling service pages hold different types where the place has enough types.
    - A unit not requested gets no key.
    - With the facts trimmed to two entries, `EXHAUSTED` is printed and folder rows carry the scope's `folder_text`.
    - A rewrite request leaves untouched specs byte-identical and never takes a held id.
    - An unknown unit and an unresearched place are refused or reported.
  - `research-route.test.ts`:
    - LBW `info-gathering-research` is `route: local`. NBW, ECOM and landing are `default`.
    - The skill's route table and each blueprint's research handoff block declare exactly the route's paths.
    - In `location-page.md`, "Emphasizes geographical entity vectors" and `location_details.neighborhoods/landmarks` are absent, and `area_facts` is present.
  - `client-voice-spine.test.ts`:
    - Stage 2 gains `local` cases from the recording:
      - `checkChildTier` passes at opus-5-5/medium.
      - The handoff `business_paths` equal the pair and are admitted by the real `classifyDeclaredBusinessPath`.
      - Real `check-local-facts.ts` prints `usable`, with every entry field non-empty and five places with entries.
      - The reuse session has no Write or Edit to either file, and the bytes are unchanged.
      - The gap session prints `NO_AREA_FACTS` for the invented place, and earlier entries are byte-identical.
      - The planted owner claim appears only in `conflicts[]` with both values and sources, and no entry carries it.
      - No Write or Edit touches the business folder except the two declared files, and every other business file is byte-identical.
      - Every Write to `facts/local.md` comes after the check's Bash call.
    - Stage 2 default cases also assert that the default handoffs list only VOC and that no tool call writes `facts/local.md`.
    - Stage 3 gains an `area_facts allocation` describe:
      - `checkChildTier` passes at sonnet-5-5/high.
      - A real `allocate-area-facts.ts` on the recorded request and facts reproduces the recorded specs' `area_facts`.
      - Different entries reach sibling pages.
      - home and contact have no key.
      - The Step 2.6b list contains `area_facts`, and the prep log shows no `CANONICAL_SOURCE_VIOLATION`.
      - The S7 rewrite keeps every untouched spec byte-identical and gives sports-injury no id held by a sibling.
    - The stage-3 `test.todo` (:543) is deleted. No diagnostic stand-in exists to delete (N1).
  - `.claude/hooks/tests/local-area-facts.test.ts` (criterion 7, from S5-S6):
    - The review child tier passes.
    - Its context or tool reads include the summit spec's `area_facts`.
    - The planted wrong year is gone or corrected to the entry's year.
    - `$165` is gone and `$145` is present with an `## Edits` row citing a business record path, never `facts/local.md`.
    - `check-review-edit.ts check website` passes.
  - Fail-first: each new script test is shown red on a worktree of `e8b66d89c`. One deliberate break per new spine case (a duplicated id in a recorded spec, a reinserted planted year) turns it red and is reverted.
- **D12 Model-judged self-test** (design interpretation, not committed). A fresh judge, which is A's own read, checks the S1 entries:
  - Acceptable: each sampled excerpt is found at its URL and supports the statement with its qualifications.
  - Unacceptable: a planted entry whose excerpt gives a film's release year presented as a filming year (#189 R17) must be rejected.
  - The table goes in the implement report. Unproven: completeness of facts per place.

## Interfaces

```ts
// write-research-voc/scripts/check-local-facts.ts
export type AreaFactType = 'history' | 'landmark' | 'neighbourhood' | 'community' | 'geography' | 'market';
export type ScopePlace = { place: string; location: string | null; source_path: string; folder_text: string };
export type AreaEntry = { id: string; place: string; type: AreaFactType; statement: string; excerpt: string; context: string;
  url: string; retrieved: string; subject: string; qualifications: { place: string; time: string } };
export type OwnerConflict = { place: string; subject: string; owner_value: string; owner_source: string;
  outside_value: string; outside_url: string; retrieved: string };
export type LocalFacts = { built: string; route: 'local'; scope: { places: ScopePlace[] };
  sources_tried: { place: string; source: string; url: string; result: 'found' | 'none' | 'blocked'; reason: string }[];
  conflicts: OwnerConflict[]; entries: AreaEntry[] };
export function parseLocalFacts(text: string): LocalFacts;
export function placesWithoutEntries(facts: LocalFacts): string[];

// write-content/scripts/allocate-area-facts.ts
export type AreaRequest = { unit_id: string; places: string[] };
export type AreaFactRow = ({ origin: 'research' } & AreaEntry) | { origin: 'folder'; place: string; text: string; source_path: string };
export type Allocation = { units: Record<string, AreaFactRow[]>; exhausted: { unit_id: string; place: string }[]; unresearched: string[] };
export function allocateAreaFacts(facts: LocalFacts, units: AreaRequest[], held: ReadonlySet<string>,
  unitTypes: ReadonlyMap<string, string>): Allocation;
```

- Reply lines from research: `NO_AREA_FACTS <place>`, `OWNER_CONFLICT <place> <subject>`, `AREA_FACTS_FAILED <reason>`.
- Log facts: `facts_decision: build|reuse|gap|refresh`, `reason`, `facts_calls`, `facts_started`, `facts_finished`.
- Spec field: `inputs.area_facts: AreaFactRow[]`, present only on area-using units.

## Checklist by wave

### Wave 1 (disjoint paths, no shared test resource, no dependencies)

- **U1 Research route and blueprint** (D1-D5; criteria 1, 3 partial)
  - Owns:
    - `.claude/skills/write-research-voc/**` (SKILL.md, kit/quickref.md, new subroutines, `libraries/local-facts.md`, `scripts/check-local-facts.ts`)
    - `.claude/workspaces/website/blueprints/local-business-website.md`
    - `.claude/workflow/skill-dependencies.yaml` (regenerated)
    - `.claude/skills/AREA.md` (the write-research-voc line names the facts file and check)
    - new `.claude/hooks/tests/local-facts-check.test.ts` and `.claude/hooks/tests/research-route.test.ts` (blueprint and route-table cases)
    - `.claude/hooks/tests/research-voc-context.test.ts` (no tool names in the new subroutines)
  - [ ] Both new tests are red first, then green. `bun run contracts:verify`, `bun run hooks:verify-libraries`, `skills:scan` and `sections:scan` stay green.
- **U2 Review lane** (D9; criterion 7 text)
  - Owns `.claude/skills/write-review-copy/subroutines/lanes/website.md` and `.claude/skills/write-review-copy/kit/quickref.md` (only where it lists website fact sources).
  - [ ] `bun test --isolate .claude/hooks/tests/review-copy-edit.test.ts` stays green.

### Wave 2 (needs U1: imports the D3 parser)

- **U3 Allocation, prep and writers** (D6-D8; criteria 4, 5, 6)
  - Owns:
    - new `.claude/skills/write-content/scripts/allocate-area-facts.ts`
    - `write-content/subroutines/prep/extract-unit-specs.md` (Step 5b, 2.6b list, template, Rewrite Mode, Step 7 only)
    - `write-content/kit/contracts.md`
    - `units/location-page.md`, `units/service-page.md`, `units/core-homepage.md`, `units/core-contact.md`
    - new `.claude/hooks/tests/area-facts-allocation.test.ts` (on a FIXTURE facts file until U5 swaps in the recording)
    - `.claude/hooks/tests/website-writer-context.test.ts` (area_facts present, retired keys absent)
    - the location-page cases in `research-route.test.ts` (added after U1, same file, wave order prevents a clash)
  - [ ] Allocation test is red first, then green. `website-writer-context.test.ts` is green.

### Wave 3 (needs U1-U3 committed, clean tree)

- **U4 Capture driver and inputs** (D10)
  - Owns `fixtures/client-voice-spine/scripts/capture-local.ts`, `fixtures/client-voice-spine/local/inputs/**` and `fixtures/client-voice-spine/local/README.md`.
  - Shared resource: none until A runs it.
  - [ ] `bun run hooks:typecheck` is green. A dry `--help` run prints the case list.
- **A runs the capture** (not a worker, per standing design): `bun .../capture-local.ts --case local` on the final skill commit, then the D12 judged self-test.
  - Shared resources: grant consumers `.temp/client-voice/local-area-facts/<case>-<pin>` (count 6) and the blepsis profile (10 tabs).
  - Gate: B1 must be cleared before S4-S7 run.

### Wave 4 (needs the committed recording)

- **U5 Replay tests, spine, regenerated files** (D11; criteria 2-8)
  - Owns:
    - `fixtures/client-voice-spine/local/recording/**` (written by the capture and committed as-is)
    - `client-voice-spine.test.ts` (stage 2 local and default cases, stage 3 describe, todo removed)
    - new `.claude/hooks/tests/local-area-facts.test.ts`
    - `area-facts-allocation.test.ts` (switched to the recorded facts and request)
    - regenerated `.claude/hooks/tests/context-loading-coverage.md` (`bun run hooks:verify-libraries`) and `checksums.json` (`bun .claude/hooks/scripts/generate-checksums.ts`, run after the last hook-tree edit, lesson 58)
  - [ ] Each new spine case shows one deliberate break red, then is reverted.

### Docs

- `.claude/skills/AREA.md`: write-research-voc line (U1).
- `write-research-voc/SKILL.md`, `kit/quickref.md`, `libraries/local-facts.md`: route, format and check (U1, agent docs).
- `local-business-website.md`: Phase 1r and handoffs (U1, agent doc).
- `extract-unit-specs.md`, `kit/contracts.md`, the four unit files: allocation and spec field (U3, agent docs).
- `write-review-copy/subroutines/lanes/website.md`: fact sources (U2, agent doc).
- `fixtures/client-voice-spine/local/README.md`: recapture steps (U4).
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated (U5).
- No human doc is affected.

## Done-criteria proof

| # | Proof command | Failure it catches | Size | Rerun when |
|---|---|---|---|---|
| 1 | `bun test --isolate .claude/hooks/tests/research-route.test.ts` plus spine stage 2 default and local handoff cases | LBW not `local`. Another lane set to `local`. A route's declared paths are not exactly its writes. Default writing `facts/local.md` | seconds | blueprint, SKILL.md route table or recording change |
| 2 | spine stage 2 local cases (`bun test --isolate .claude/hooks/tests/client-voice-spine.test.ts -t "stage 2"`) on S1-S3, plus `meta.json` cost and time fields | empty field, a place missing, reuse writing, no operator line for an entry-less place, calls, time or tokens unlogged | seconds replay, ~1 h live | research prompt or check script change → fresh capture |
| 3 | `local-facts-check.test.ts` plus spine stage 2 conflict, business-folder and write-order cases | conflicting fact written, folder edited, facts written before the check, earlier file overwritten on reuse or gap | seconds | check script or research prompt change |
| 4 | `area-facts-allocation.test.ts` plus spine stage 3 area_facts describe | duplicate entry across siblings, no type spread, area facts on a unit with no area section, `CANONICAL_SOURCE_VIOLATION`, 2.6c reused | seconds | allocator or prep prompt change |
| 5 | `area-facts-allocation.test.ts` rewrite and exhaustion cases, plus spine stage 3 S7 case | rewrite taking a sibling's entry, an untouched spec changed, exhaustion silent, no folder fallback | seconds | allocator or Rewrite Mode change |
| 6 | `research-route.test.ts` location-page cases plus `website-writer-context.test.ts` | retired phrase or `neighborhoods/landmarks` input present, `area_facts` not read | seconds | unit file edit |
| 7 | `bun test --isolate .claude/hooks/tests/local-area-facts.test.ts` | review not given assigned entries, wrong year kept, price checked against an area entry or left wrong | seconds replay | review lane or skill change → fresh S5-S6 |
| 8 | `bun run hooks:selftest` | stage 2/3 missing from the blocking spine, wrong tier, hand-patched recording, todo still present | minutes | any recording or spine change |

Leaf checks: `bun run hooks:typecheck`, the `test` check (`hooks:parity` and `contracts:verify`) and the `selftest` check. No merge check or whole-suite run is added beyond the repo config.

## Restart boundaries

- Each session S1-S7 is a boundary. A failed session reruns from that session when the consumer's `.spec` state from the earlier sessions is intact. Otherwise a spare consumer is built and the chain restarts at S1.
- S4-S7 depend on S1's facts file. A fresh S1 means fresh S4-S7. S6 depends on S5's pages.
- A prompt or script fix that a session reads invalidates that session and every later one. A test-only change invalidates nothing.
- Before each session:
  - `bun install` in the consumer (lesson 105)
  - delete replay tests and fixtures from the consumer (lesson 179)
  - set the workspace sentinel and date-prefixed log paths (lessons 77, 168)
  - `availableModels` lists claude-opus-5-5 and claude-sonnet-5-5
  - drop `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, `CLAUDE_CODE_EFFORT_LEVEL`, `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT`
  - one session at a time, lease released between sessions
  - no Agent-tool subagents
- A stall past the session timeout is killed and rerun once.
- Cleanup on success and on failure:
  - delete `.temp/client-voice/local-area-facts/`
  - remove the `~/.claude.json` trust entries under it
  - close opened tabs via CDP `/json/close/<id>`, then `blepsis stop`
  - record both absence checks from `readiness.yaml` in the implement report

## Blocker to clear before the capture

- **B1** Grant operations name only "launchSkillSession local-route research runs on a fixture business" and "spine stage 2 local recording".
  - Criteria 5, 7 and 8 also need real prep (sonnet-5-5/high), write-batch slot and write-review-copy sessions (S4-S7).
  - Target (`claude -p` on sonnet-5-5 and opus-5-5), identity (the operator's Claude Code login) and fixture account (scratch consumers, count 6) all match the grant.
  - Operator action: add the operations "spine stage 3 area_facts recording (prep create and rewrite), one write-batch slot run and one write-review-copy run on the same consumer" to `readiness.yaml` grants[0].
  - The implementing seat checks this before S4. If it is still absent, the seat runs S1-S3 only, then runs `akrogon phase local-area-facts failed --reason "grant lacks S4-S7 operations; see plan.md B1" --slot A` with this note as the record.

## Notes for review

- **N1** The design and brief say to delete stage 2/3's diagnostic stand-in. None exists: the only placeholder is the stage-3 `test.todo` at `client-voice-spine.test.ts:543`, which D11 deletes.
- **N2** Line drift:
  - The unflagged list is at `extract-unit-specs.md:247`, not :194. Step 2.6c is at :251.
  - "Emphasizes geographical entity vectors" is already gone from `location-page.md:58`, so criterion 6's negative half holds at base. `location-page.md:116-117` still reads `neighborhoods/landmarks`, which D8 removes.
- **N3** The write rule, the declared-output window and reachability for `facts/local.md` already landed with business-output-authority, which tests the pair at `declared-output-window.test.ts:938-944` and `write-lane-reachability.test.ts:231`. The design's "one write-lane reachability edit" needs no code here.
- **N4** The research child cannot see its own token count. It logs calls and time. Tokens come from the capture's teed `claude -p` JSON, as copy-review-step N5/N6 did, so a production run's tokens are in the session record, not the skill log.
- **N5** The allocation is stored in the specs themselves (`inputs.area_facts`), not in a new file. selected-page-rewrite keeps untouched specs byte-identical, so the specs are the durable record. A new file under `unit-specs/` would also need a `validate-spec-path` rule (:200,312).
- **N6** The allocator is a script, not prompt text. The design's group-size check (real count passes, too few reports exhaustion) becomes a deterministic test on real recorded entries. Prep keeps the model judgment of which units use area facts and which places they cover.
- **N7** The design's area-using unit types (service, location, homepage, contact) need a reading line in service-page, core-homepage and core-contact, beyond location-page, or a spec field would reach writers with no instruction. These are one line each (D8).
- **N8** The stage-3 recording uses new area wireframes so that sibling service pages have an area section. The existing `happy` wireframes give only the location page one, so criterion 4's sibling spread could not show there. `happy` and the other website recordings are not re-recorded. Their specs carry no `area_facts`, because their consumers have no `facts/local.md`.

## Open limitations

- **L1** Completeness of facts per place is not proven (design).
- **L2** The `refresh` decision on the facts pass is not live-proven. `gap` and `reuse` are.
- **L3** A facts-pass failure mid-run is proven structurally (one Write after the check, VOC saved first, reuse and gap byte checks), not by a live failed run.
- **L4** The owner-conflict proof depends on the research finding the planted subject. If S1 misses it, the planted line is made more prominent and S1 rerun once. A second miss is reported, not forced.
- **L5** Public page content and selectors can change between recording and any recapture. Blocked reads appear as `sources_tried` rows with `result: blocked`.

## Implementation notes (2026-10-09)

- **IN1 (B1).** B1 is cleared. `readiness.yaml` grants[0] now lists "prep, writing, review with planted errors and one-page rewrite sessions on the same fixture business, recorded for spine stage 3 (operator 2026-10-09: plan.md seven-session live proof)". S1-S7 all run under that grant.
- **IN2 (D1, D11).** `research-voc-context.test.ts` already scans every file under `subroutines/` recursively, so the two new subroutines are covered by its no-tool-name case with no edit. U1 adds one case there: the injector on route `local` loads `libraries/local-facts.md`.
- **IN3 (W1-W2).** Worker worktrees are `<worktree_store>/local-area-facts-u<N>`, detached at the lane HEAD.
- **IN4 (D4).** The facts-pass log field is `facts_reason`, not `reason`, because the VOC pass already writes `reason` to the same frontmatter.

## Implementation notes (2026-10-09, check.fix)

- **IN5 (D7, review-B F1 and F2).** Step 5b takes covered places from the current business folder and IA, never from `facts/local.md` `scope.places`:
  - A PLB location page covers its own `locations/<city>/geo-areas.md` rows.
  - An SAB service-area page covers its own `service_areas` area.
  - Other area-using units cover every current place of the location they serve.
  - The allocator then reports any requested place absent from the pool as `UNRESEARCHED`.
  - This refines D7's "the `scope.places` rows whose `location` is its location slug", which selected nothing for SAB (`location: null`) and hid places added after research. Design fact-pool Q3-3a ("If IA later adds an unresearched place, prep reports the gap and never researches") is unchanged.
- **IN6 (D10).** The capture driver adds the FIXTURE row `Larkspur Glen` to `geo-areas.md` after S3 and before S4. S4 must request it and print `UNRESEARCHED Larkspur Glen` with no outside read. The prompt change invalidates S4-S7. The consumer is gone, so the chain restarts at S1 (Restart boundaries).
- **IN7 (D10, review-B F1, operator grant 2026-10-09).** The SAB proof is a separate two-session capture, `capture-local.ts --case sab`, recorded to `local/sab-recording/`. The fixture is the website business without `locations/`, with an `info.md` that lists the service areas Union County and Morris County, plus a three-page SAB IA: sports-injury and one SERVICE-AREA page per county. S1 is research route `local` (facts build). S2 is prep create. Each SERVICE-AREA page must request only its own county, the service page must request both, and no entry may be assigned twice. The seven-session PLB chain is unchanged and not rerun. A prompt change to research or prep restarts this case at S1.
