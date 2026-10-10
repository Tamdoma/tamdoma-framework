# Brief 3: U3 area-fact allocation, prep Step 5b and writers

## 1. Goal

Prep gives each area-using unit its own `inputs.area_facts[]`, chosen by a deterministic script so siblings never share an entry and spread across types. A rewrite never takes an entry an untouched sibling holds. A unit with no entry left gets the owner's own area text. The writers read the field. Plan decisions D6, D7, D8. Criteria 4, 5 and 6 (static side; the live proof comes later from A).

## 2. Acceptance criteria

1. New `.claude/skills/write-content/scripts/allocate-area-facts.ts <facts_path> <spec_dir>`:
   - Reads the request on stdin: `{"units":[{"unit_id":"...","places":["..."]}]}`.
   - Behaves per section 4 and exports the pure `allocateAreaFacts`.
2. New `.claude/hooks/tests/area-facts-allocation.test.ts`, run on a FIXTURE facts file written to a temp dir. It has 5 places and several types per place, plus specs (yaml) for a location page, 3 service pages, home and contact. Cases:
   - No entry id appears in two units. Sibling service pages of one place hold different types when the place has enough types.
   - A spec not in the request stays byte-identical and gets no `area_facts` key.
   - With the facts trimmed to two entries, `EXHAUSTED <unit> <place>` lines print and the folder rows carry the scope's `folder_text` and `source_path`.
   - Rewrite: a second run naming one unit leaves every other spec byte-identical and never assigns an id held by another spec.
   - An unknown unit id exits 1 with a named error. A requested place absent from `scope.places` prints `UNRESEARCHED <place>`.
   - Red before the script exists, then green. Use the CLI through `Bun.spawnSync` for the byte and stdout cases, and the pure function where that is simpler.
3. `extract-unit-specs.md`:
   - New `### Step 5b: Allocate Area Facts` right after Step 5, per section 4.
   - The Rewrite Mode list item 2 names Step 5b ("Steps 0-3, 5 and 5b run for the selected units only").
   - The Step 2.6b unflagged list gains `area_facts[]` (including `area_facts[].place`).
   - The local spec template gains an `area_facts` block (both row forms, a comment saying it is present only on area-using units), and `location_details` drops `neighborhoods` and `landmarks`.
   - The Step 7 summary gains an `AREA FACTS` block holding the script's stdout lines, and a DATA GAPS example `warning` line for local scope without `facts/local.md`.
   - Step 2.6c and every hero-role-field line are untouched.
4. `kit/contracts.md:100-115` mirrors the spec change: `location_details` drops `neighborhoods`/`landmarks`, and an `area_facts` entry is added.
5. Writers (D8):
   - `units/location-page.md`:
     - The Input list drops `inputs.location_details.neighborhoods` and `.landmarks` and lists `inputs.area_facts` (optional).
     - The Forbidden Reads business-files row also names `inputs.area_facts`.
     - Step 5 (location intro / area section) uses the rows. A `research` row's statement is used within its `qualifications`. A `folder` row's owner text is used as written. No area claim beyond those rows.
     - The Step 11 neighborhood check refers to the area rows.
   - One matching line each in the area step of `units/service-page.md` (FAQ local specifics, ~:251), `units/core-homepage.md` (Step 5 Service Area, ~:144) and `units/core-contact.md` (Step 5 Service Area, ~:137): when the spec carries `inputs.area_facts`, local area content comes only from those rows, under the same rule.
6. `.claude/hooks/tests/research-route.test.ts` (created by U1) gains a location-page describe. In `location-page.md`, the phrase "Emphasizes geographical entity vectors", `location_details.neighborhoods` and `location_details.landmarks` are absent, and `inputs.area_facts` is present.
7. `.claude/hooks/tests/website-writer-context.test.ts` gains a `website prep area facts` describe, copying the existing `website prep customer words` describe (:285-335):
   - Step 5b runs `allocate-area-facts.ts`.
   - The local spec template carries `area_facts` and no `neighborhoods`/`landmarks`.
   - Step 2.6b lists `area_facts`.
   - `kit/contracts.md` carries no `neighborhoods`/`landmarks` under `location_details`.
   - The existing injector cases stay green.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/write-research-voc/scripts/check-local-facts.ts` (landed by U1: `parseLocalFacts`, `placesWithoutEntries`, the types below) and `libraries/local-facts.md` (format)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Rewrite Mode :104-111, Step 0b :133-149 as a pattern for a script-run step, Step 2.6b :241-249, Step 2.6c :251 do not touch, local spec template :332-418, Step 5 :681, Step 7 :729-774)
- `.claude/skills/write-content/kit/contracts.md:95-118`
- `units/location-page.md`, `units/service-page.md:240-256`, `units/core-homepage.md:135-150`, `units/core-contact.md:128-142`
- `.claude/hooks/tests/website-writer-context.test.ts:285-335`, `.claude/hooks/tests/research-route.test.ts`
- `.claude/skills/write-research-voc/scripts/check-voc-research.ts` (script style)

## 4. Change list and interfaces

Owned paths:
- new `.claude/skills/write-content/scripts/allocate-area-facts.ts`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (only Rewrite Mode item 2, Step 2.6b list, local spec template, new Step 5b, Step 7)
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-content/subroutines/units/{location-page,service-page,core-homepage,core-contact}.md`
- new `.claude/hooks/tests/area-facts-allocation.test.ts`
- `.claude/hooks/tests/website-writer-context.test.ts` (added describe)
- `.claude/hooks/tests/research-route.test.ts` (added describe)

Prerequisites: U1 landed (your worktree has it). No shared test resource.

Imported from `check-local-facts.ts`: `parseLocalFacts`, `LocalFactsError` (carries `code`, `detail`), and the types `AreaFactType`, `ScopePlace {place, location, source_path, folder_text}`, `AreaEntry {id, place, type, statement, excerpt, context, url, retrieved, subject, qualifications: {place, time}}`, `LocalFacts {built, route, scope: {places}, sources_tried, conflicts, entries}`.

```ts
export type AreaRequest = { unit_id: string; places: string[] };
export type AreaFactRow = ({ origin: 'research' } & AreaEntry) | { origin: 'folder'; place: string; text: string; source_path: string };
export type Allocation = { units: Record<string, AreaFactRow[]>; exhausted: { unit_id: string; place: string }[]; unresearched: string[] };
export function allocateAreaFacts(facts: LocalFacts, units: AreaRequest[], held: ReadonlySet<string>,
  unitTypes: ReadonlyMap<string, string>): Allocation;
```

Allocator rules (D6):
- **Held set:** the `area_facts[].id` values (research rows) in every `*.yaml` spec under `spec_dir` whose `unit_id` is not in the request. One rule covers create (empty set) and rewrite (the siblings' entries). No mode flag.
- **Wanted count:** a `location-page` (`unit_type` read from the requested spec) wants one entry per covered place. Every other unit type wants 2.
- **Requested places:** a requested place absent from `scope.places` goes to `unresearched` (printed once) and is dropped from that unit's covered places. Nothing is researched.
- **Greedy fill:** units take turns in request order, one slot per turn, until every unit is full or has no candidate. A candidate is an entry that is unheld, not yet assigned, and for one of the unit's covered places. Take the candidate that minimises, in order:
  1. its place is already used by this unit (0/1)
  2. its type is already used by this unit (0/1)
  3. how many requested units already hold that type for that place
  4. its index in `entries`
- **Exhaustion:** when a unit ends with fewer entries than wanted, it gets one `folder` row per covered place with no entry from this unit, in `scope.places` order, up to the shortfall. Each row copies `folder_text` and `source_path` from `scope.places` and adds `{unit_id, place}` to `exhausted`.
- **Writing:** every requested spec gets `inputs.area_facts` (research rows in assignment order, then folder rows). Other specs are never opened for write. Load and dump with js-yaml (`CORE_SCHEMA`, `lineWidth: -1`).
  - ponytail: dumping drops comments in requested specs. Prep has just written those specs, so nothing reads the comments. The upgrade is a comment-preserving YAML library.
- **Stdout:** `ALLOCATED <unit_id> <n research rows>` per unit, `EXHAUSTED <unit_id> <place>`, `UNRESEARCHED <place>`.
- **Exit 1** with `allocate-area-facts: <CODE>: <detail>` on stderr for an unknown unit id or missing spec (`UNIT_UNKNOWN`), invalid request JSON (`REQUEST_INVALID`), or an invalid facts file (the check script's code passed through).

Step 5b prep text (D7):
- Runs right after Step 5 in every mode, only when `<business_data_path>/facts/local.md` exists.
- Area-using unit: one of its `inputs.sections` has a wireframe contract asking for local area content (nearby towns, neighbourhoods, landmarks, community, local history or local market). Other units are not requested and get no key.
- Covered places: a location page covers its own location's places (`scope.places` rows whose `location` is its location slug). Every other area-using unit covers every place of the location it serves, which is all places for a single-location PLB or an SAB.
- Rewrite Mode: the request names only the selected units.
- Run: `printf '%s' '<request json>' | bun "$(git rev-parse --show-toplevel)/.claude/skills/write-content/scripts/allocate-area-facts.ts" <business_data_path>/facts/local.md <spec_output_path>`. Exit 1 → HALT with the script's error text.
- Copy its stdout into the Step 7 `AREA FACTS` block. In local scope without `facts/local.md`, add a `warning` DATA GAP (`area_facts: facts/local.md missing, no area facts allocated`) and skip the script.
- Prep never researches. An `UNRESEARCHED` place is reported, not researched.

## 5. Do-not, reasons and exceptions

- Don't touch Step 2.6c, the hero-role-field lines, Step 0/0b, or Step 8 in `extract-unit-specs.md`. Reason: criterion 4 says 2.6c is not reused, and other leaves own those steps. Exception: none.
- Don't change the batch lane, `batch-size-fit.ts` or `init-manifest.md`. Reason: items carry `spec_path`, so writers already read specs. Exception: none.
- Don't add a mode flag or a new file under `unit-specs/`. Reason: the held set covers both modes (D6), and a new spec-dir file would need a `validate-spec-path` rule (N5). Exception: none.
- Don't edit write-research-voc, write-review-copy, the spine test or fixtures. Reason: other units own them. Exception: none.
- Don't change existing assertions in `website-writer-context.test.ts` or `research-route.test.ts`. Only add describes. Reason: test-change rules. Exception: none.
- On a mismatch (for example, a validator rejects `area_facts`, or `contracts:verify` fails on the spec shape), stop and return it with evidence. Exception: a revised brief from A.

Restated: 2.6c, hero lines, Steps 0/0b/8 untouched (criterion 4, other owners). No batch-lane or manifest change (spec_path suffices). No mode flag or new spec-dir file (D6, N5). Other units' files untouched. Only add test cases. Mismatches go back to A unless A revises this brief.

## 6. Ordered steps

1. Write `area-facts-allocation.test.ts` (criterion 2). Run it and record red.
2. Write `allocate-area-facts.ts` (criterion 1). Run the test green.
3. Add the describes to `research-route.test.ts` and `website-writer-context.test.ts` (criteria 6, 7). Record red.
4. Edit `extract-unit-specs.md`, `kit/contracts.md` and the four unit files (criteria 3-5). Run the tests green.
5. Run the commands in section 7 and `bun run hooks:typecheck`. Commit.

Advisory size: about 9 files, under 40 turns.

## 7. Commands

Run `bun install --frozen-lockfile` in your worktree first. Then:

```bash
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'
bun test --isolate ./.claude/hooks/tests/area-facts-allocation.test.ts ./.claude/hooks/tests/research-route.test.ts ./.claude/hooks/tests/website-writer-context.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold and the commands are green. Make one commit with message `feat(writing): prep allocates distinct area facts to area-using units`. The message ends with:

`Test-Change: .claude/hooks/tests/website-writer-context.test.ts added a website prep area facts describe; no existing expectation changed`

Add no co-author line. `research-route.test.ts` is new in this lane but already committed, so it also needs `Test-Change: .claude/hooks/tests/research-route.test.ts added a location-page describe; no existing expectation changed`. Return the SHA, the red outputs and the green outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
