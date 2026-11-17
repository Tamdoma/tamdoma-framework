# Plan: trust-facts-record

Slot A, plan.synthesis, 2026-11-15. Base `AKROGON_BASE` 8939bc9980 (business-facts-records is on main, so the blocked-by dependency has landed).

## Read first

- `docs/reference-index.md`, then `.claude/skills/AREA.md` (admin-add-business-records line) and the IA spine entry.
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` (types, `refuseUnknownKeys`, `textList`, `readServicesFacts` reader pattern, `BusinessFactsError`).
- `.claude/skills/admin-add-business-records/scripts/check-business-facts.ts` (`CHECKS` table, present-only checks).
- `.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts` (build CLI pattern: stdout record, stderr summary, exit 0/1/2, output run through the shared parser before printing).
- `.claude/skills/admin-add-business-records/SKILL.md` Step 2 record shapes, Step 3 check.
- `.claude/skills/write-content/scripts/map-unit-types.ts` `TYPE_RULES` (the one TYPE table; `arch-create-ia/scripts/check-keyword-duplicates.ts` already imports from this file).
- `.claude/skills/arch-create-ia/kit/contracts.md` "pageType Values" (pageType = `CUSTOM`, `SECONDARY` or the named template TYPE).
- Phase 1 step 4 of `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`.
- `.claude/workflow/orchestrator/halt.md` "Facts records under `facts/`" cases.
- `.claude/hooks/validation/business-write-gate.ts:302-319` `decideRecordLaneWrite` (create-only lane).
- Tests: `.claude/hooks/tests/trust-facts.test.ts` (new), `.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/business-record-lane.test.ts`, fixtures `.claude/hooks/tests/fixtures/ia-spine/`.
- `learnings/LESSONS.md` 2026-10-24 line: `Test-Change:` trailers must be single lines in the final trailer block.

Gaps: none. The page plan's pageType vocabulary (ia-skill-revamp) has not landed; D3 covers it.

## Decisions

- **D1 Record shape** (answers design "Open for the plan: the exact key names"). `facts/trust.yaml` is a mapping with optional keys `licences`, `insurance`, `guarantees` (each a non-empty list of non-blank strings), `pricing_stance` (one non-blank string) and `disclosures` (a non-empty list of `{text, page_types}`, `text` non-blank, `page_types` a non-empty list of known pageTypes). Only disclosures carry page types: binding Q4 reads "licences, insurance, guarantees, pricing stance, disclosures with the page types they must appear on", and the brief's "disclosures each with the page types it must appear on" reads the same way. Other trust facts are placed by evidence (S13), so they carry no page list.
- **D2 No per-item source field** (answers "whether each list item carries a source note"). No reader uses a per-item source. The source of each candidate lives in the confirmation input (D5). Records the lane renders keep sources as YAML comments under the existing SKILL.md Step 2 rule.
- **D3 Known pageTypes come from one place.** `map-unit-types.ts` exports `PAGE_TYPES: readonly string[]` = every type in `TYPE_RULES` (which includes `CUSTOM`) plus `SECONDARY`, matching `arch-create-ia/kit/contracts.md` pageType Values. `business-facts.ts` imports it, as `check-keyword-duplicates.ts` already imports `parseIaRows`. Values are case-sensitive (`service` is refused). A TYPE added to `TYPE_RULES` later becomes a valid disclosure page type with no second edit.
- **D4 Check and reader.** `business-facts.ts` adds `TRUST_FILE = 'facts/trust.yaml'`, types `TrustDisclosure = { text: string; page_types: string[] }` and `TrustFacts = { licences: string[]; insurance: string[]; guarantees: string[]; pricing_stance: string | null; disclosures: TrustDisclosure[] }`, `parseTrustFacts(value: Yaml): TrustFacts` and `readTrustFacts(businessDir: string): TrustFacts`. The parser refuses unknown top-level and disclosure keys (`UNKNOWN_KEY`) and empty or invalid values, null and an empty file included (`FIELD_INVALID`). Every message starts `facts/trust.yaml: <field>` with an indexed field for items (`disclosures[0].page_types`, `licences`). The page type refusal names the bad value. A missing file reads as all-empty with `pricing_stance: null`. `check-business-facts.ts` adds one `CHECKS` row `{ file: TRUST_FILE, run: (dir) => void parseTrustFacts(readFactsYaml(dir, TRUST_FILE)) }`. It runs only when the file exists, for every scope, and prints `checked facts/trust.yaml`.
- **D5 Build script `build-trust-facts.ts`** in `admin-add-business-records/scripts/`. Usage `bun build-trust-facts.ts --confirm <trust-confirmation.yaml> --business <dir>`. Input `{candidates: [{fact: licences|insurance|guarantees|pricing_stance|disclosures, text, page_types?, source, confirmed: true|false}]}` (`page_types` only on disclosures). Behavior:
  - Exit 0: prints the record YAML on stdout with only the `confirmed: true` candidates, and one stderr line per candidate saying saved or left out, with its source. The record goes through `parseTrustFacts` before printing.
  - Exit 1 with nothing on stdout, `build-trust-facts: <CODE>: <detail>` on stderr. `RECORD_EXISTS` when `<dir>/facts/trust.yaml` exists, checked first. `INPUT_INVALID` for a candidate whose `confirmed` is not a boolean, an unknown `fact`, a blank `text` or `source`, or more than one confirmed `pricing_stance`, naming `candidates[<i>].<field>`. `NOTHING_CONFIRMED` when no candidate is confirmed. Any `BusinessFactsError` from the parser.
  - Exit 2 on bad usage. The script writes no file.
- **D6 Create-only on both write paths.** In `info-gathering` the main session may write business files freely (`business-write-gate.ts` reason `info-gathering`), so D5's `RECORD_EXISTS` is what keeps an existing record on the record-step path. Past `info-gathering`, the lane's existing create-only gate (`decideRecordLaneWrite`) keeps it. No new hook code.
- **D7 Record steps.** Each blueprint's Phase 1 step 4 gains trust steps before the check step:
  1. List trust candidates (licences, insurance, guarantees, pricing stance, disclosures with the pageTypes they must appear on) from the raw business files the operator supplied, old-website claims included, each with where it was found.
  2. Show them. The operator confirms, corrects or rejects each.
  3. Write `/.temp/business-facts/trust-confirmation.yaml`. Skip the rest when nothing is confirmed.
  4. Run `bun .claude/skills/admin-add-business-records/scripts/build-trust-facts.ts --confirm .temp/business-facts/trust-confirmation.yaml --business .spec/shared/business`.
  5. `Write` its stdout to `/.spec/shared/business/facts/trust.yaml`. `RECORD_EXISTS` means keep the saved record.

  The existing check step then covers the file. The local blueprint's "Record shapes" list gains the `facts/trust.yaml` line. National and e-commerce already point to the shapes in admin-add-business-records.
- **D8 Lane past info-gathering.** SKILL.md Step 2 adds `facts/trust.yaml` to the YAML-rendered records and its shape line (optional, D1). halt.md adds a case: `facts/trust.yaml` is optional and never halts. To add it later, the main session runs D7's trust steps and dispatches the lane with the build stdout as `records[].content` and the usual `facts_scope`, `facts_serp_list` and `facts_ads_list`. The lane's Bash stays limited to `check-business-facts.ts`.
- **D9 Fixtures.** Written at planning:
  - `buffalo/trust-confirmation.yaml` is hand-written from public old-site claims in the Buffalo project's business files (`business/usp.md`, `media/credentials.md`). It has four confirmed candidates (licence, insurance, "100% service commitment", free-estimate pricing stance) and two unconfirmed ones ("Written service warranty", "Bed bug services guaranteed 100%").
  - `buffalo/business/facts/trust.yaml` is the record the build must print.
  - `national/` and `ecommerce/` trust records are synthetic, carry a `# Synthetic fixture` comment and include a disclosure with page types.
  - `stages.json` provenance and the fixtures README are updated.

## Waves

| Wave | Unit | Owns | Shared test resource | Needs first |
|---|---|---|---|---|
| 1 | U1 code | `.claude/skills/admin-add-business-records/scripts/business-facts.ts`, `.../check-business-facts.ts`, `.../build-trust-facts.ts` (new), `.claude/skills/write-content/scripts/map-unit-types.ts` (the `PAGE_TYPES` export only) | none (temp dirs, committed fixtures read-only) | none |
| 1 | U2 docs | `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` (Phase 1 step 4), `.claude/skills/admin-add-business-records/SKILL.md`, `.claude/workflow/orchestrator/halt.md`, `.claude/skills/AREA.md` | none | none (interfaces fixed in D1-D8) |

Two units with disjoint paths share wave 1, so this is not serial-solo. Tests and fixtures are already committed (see Test commit). No implementation unit edits a test or fixture file.

Docs affected, one line each:
- `.claude/workspaces/website/blueprints/local-business-website.md`: trust steps in Phase 1 step 4 plus the shape line.
- `.claude/workspaces/website/blueprints/national-brand-website.md`: trust steps in Phase 1 step 4.
- `.claude/workspaces/website/blueprints/ecommerce-website.md`: trust steps in Phase 1 step 4.
- `.claude/skills/admin-add-business-records/SKILL.md`: `facts/trust.yaml` rendering and shape.
- `.claude/workflow/orchestrator/halt.md`: the optional trust record case.
- `.claude/skills/AREA.md`: `build-trust-facts.ts` on the admin-add-business-records line.
- `.claude/hooks/tests/fixtures/ia-spine/README.md`: done at planning.

## Interfaces

- `PAGE_TYPES: readonly string[]` from `.claude/skills/write-content/scripts/map-unit-types.ts`.
- `TRUST_FILE`, `TrustFacts`, `TrustDisclosure`, `parseTrustFacts(value: Yaml): TrustFacts` and `readTrustFacts(businessDir: string): TrustFacts` from `business-facts.ts`. Readers in later leaves (wireframe-skill-revamp) call `readTrustFacts`.
- CLI `build-trust-facts.ts --confirm <file> --business <dir>` (D5). The check CLI is unchanged.

## Criteria, observations and tests

All proofs run at the script CLI boundary on real files, take seconds and have no model or paid stage. Rerun trigger for every criterion: any change to `business-facts.ts`, `check-business-facts.ts`, `build-trust-facts.ts`, `map-unit-types.ts` `TYPE_RULES`, or the ia-spine fixtures.

### C1: valid record passes; out-of-schema key, empty value, unknown pageType refused naming file and field

- Boundary: `check-business-facts.ts` CLI on temp business folders.
- Before: the check ignores `facts/trust.yaml` and exits 0 on any content. After: a valid record exits 0 with `checked facts/trust.yaml`, and every bad case exits 1 naming `facts/trust.yaml` and the field.
- Catches: a malformed or invented-looking record (an unknown key, a blank fact, a disclosure aimed at a page type no page has) reaching wireframing.
- Test: `.claude/hooks/tests/trust-facts.test.ts` describe "facts/trust.yaml check (criterion 1)". It has 2 passing cases (all keys; `CUSTOM`/`SECONDARY`/template types) and 14 refusal cases: unknown top key `licenses`, unknown disclosure key `source`, licence as mapping, blank licence, empty `guarantees`, null `insurance`, blank `pricing_stance`, blank disclosure text, missing and empty `page_types`, `HOMEPAGE`, lowercase `service`, empty file, plus the disclosure/page_types naming case.
- Command: `akrogon run-check --name c1 -- bun test --isolate ./.claude/hooks/tests/trust-facts.test.ts -t "criterion 1"`.
- Conditions:
  - Each refusal must happen. Decision D4's parser is the only gate, and the case for each refusal is listed above. Red at planning: `check red-trust-facts: 1 .../implementation/check-red-trust-facts-1794776454571-4014879.log`. All 14 refusal cases and the valid-record listing case fail with `Expected: 1 / Received: 0` (stderr label `ok`). The base check accepts every bad file, which is the violation itself.
  - Page types must come from the one TYPE table (D3). Traced reason it cannot drift: `business-facts.ts` imports `PAGE_TYPES` rather than holding a list. The `HOMEPAGE` and `service` cases fail if any list accepts them.

### C2: without `facts/trust.yaml`, readers get no trust facts and the check passes

- Boundary: `readTrustFacts` called in-process, and the check CLI on a folder holding only `facts/market.yaml`.
- Before: no reader exists. After: the reader returns all-empty with `pricing_stance: null`, and the check exits 0 without naming the file.
- Catches: a later phase halting or inventing facts when a project has no trust record.
- Test: trust-facts.test.ts describe "missing facts/trust.yaml (criterion 2)". It has 2 cases: missing, and present-is-read.
- Command: `akrogon run-check --name c2 -- bun test --isolate ./.claude/hooks/tests/trust-facts.test.ts -t "criterion 2"`.
- Conditions:
  - Readers must not throw or halt on a missing file. Decision D4, case "readers get no trust facts ...". Red by a temporary reader that throws `MISSING_BUSINESS_DATA` when the file is absent (discarded): `check red-c2-reader-violation: 1 .../implementation/check-red-c2-reader-violation-1794776492969-4017093.log` (`error: MISSING_BUSINESS_DATA: facts/trust.yaml`).
  - The check must not require the file. Decision D4 (present-only `CHECKS` row), same case. Red by a temporary correct reader plus a check that requires the file (discarded): `check red-c2-check-violation: 1 .../implementation/check-red-c2-check-violation-1794776493169-4017189.log` (`check-business-facts: MISSING_BUSINESS_DATA: facts/trust.yaml`).
- Red for missing behavior: both cases fail in `check-red-trust-facts` (`readTrustFacts` is not a function).

### C3: from a confirmation input with confirmed and unconfirmed candidates, the record steps write only confirmed facts; an existing `facts/trust.yaml` is kept

- Boundary: `build-trust-facts.ts` CLI (the record step that produces what the session writes), plus the lane hook for writes past `info-gathering`.
- Before: no build exists. After: stdout holds exactly the confirmed facts, and an existing record makes the build exit 1 `RECORD_EXISTS` with empty stdout and the file unchanged.
- Catches: an old-website claim the operator never confirmed being published, or a re-run overwriting a confirmed record.
- Tests:
  - trust-facts.test.ts describe "build-trust-facts.ts (criterion 3)", 8 cases: only confirmed written; built record passes the check; no confirmed mark refused; `confirmed: yes` refused; existing record kept; nothing confirmed writes no record; two confirmed stances refused; confirmed disclosure with an unknown pageType refused before printing.
  - ia-spine.test.ts "Buffalo trust: the hand-written confirmation builds ... only the confirmed facts" and "Buffalo trust: a second build keeps the saved facts/trust.yaml".
- Commands:
  - `akrogon run-check --name c3 -- bun test --isolate ./.claude/hooks/tests/trust-facts.test.ts -t "criterion 3"`
  - `akrogon run-check --name c3-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "Buffalo trust"`
- Conditions (kept state is one build invocation; each case runs one invocation):
  - An unconfirmed candidate must never be written. Decision D5's filter, case "only confirmed candidates are written" plus the Buffalo build case.
  - A candidate without an explicit boolean mark must be refused, never saved by default. D5, cases "no confirmed mark" and "marked yes".
  - An existing record must be kept. D5 `RECORD_EXISTS` checked first, on the info-gathering path where the gate allows free writes (D6). Cases "an existing facts/trust.yaml is kept" (temp) and "a second build keeps the saved facts/trust.yaml" (committed Buffalo record, bytes compared before and after).
  - Nothing confirmed must leave no record. D5 `NOTHING_CONFIRMED`, case "no confirmed candidate writes no record".
  - The single pricing stance must not be silently replaced. D5, case "two confirmed pricing stances are refused".
  - Red by a temporary build stub that saves every candidate, ignores `confirmed` and an existing record, and lets the last stance win (discarded before the test commit):
    - `check red-c3-conditions: 1 .../implementation/check-red-c3-conditions-1794776478134-4016366.log`: all 8 cases fail. Only-confirmed fails on a record mismatch. The refusal cases fail with `Expected: 1 / Received: 0`.
    - `check red-c3-buffalo-conditions: 1 .../implementation/check-red-c3-buffalo-conditions-1794776478373-4016528.log`: both Buffalo trust cases fail.
  - Lane half, existing test, no new case: `business-record-lane.test.ts` "create-only lane: missing-file Writes pass, existing files and Edits refuse" denies a Write to a declared business record that already exists. Traced reason it covers `facts/trust.yaml`: `classifyDeclaredBusinessPath` declares any business file path outside `from-client/`, and `decideRecordLaneWrite` (`business-write-gate.ts:305-319`) refuses any existing path whatever its name. The criterion 7 case of business-facts-records already writes a `facts/` record through the same lane. Green at planning: `check lane-create-only: 0 .../implementation/check-lane-create-only-1794776503617-4017517.log`.
- Red for missing behavior: all criterion 3 cases fail in `check-red-trust-facts` (`Module not found .../build-trust-facts.ts`). The two Buffalo trust cases fail in `check red-ia-spine: 1 .../implementation/check-red-ia-spine-1794776464051-4015588.log`.

### C4: Buffalo (from a hand-written confirmation, public facts only) and both synthetic fixtures hold a `facts/trust.yaml` that passes the check; the synthetic ones are marked synthetic

- Boundary: the check CLI on the committed fixture folders, and the build on the committed Buffalo confirmation.
- Before: no fixture has a trust record. After: all three exist and pass. The Buffalo record equals what the build prints from `buffalo/trust-confirmation.yaml`. The synthetic records contain "synthetic".
- Catches: a fixture record hand-edited apart from its confirmation, or a synthetic record passing as real.
- Tests:
  - ia-spine.test.ts "Buffalo trust: the hand-written confirmation builds ..." (built equals committed).
  - The three "records stage checks facts/trust.yaml on the <fixture> fixture" cases.
  - The existing "<fixture> synthetic folder is marked synthetic" loop, which now also reads each new synthetic trust record.
- Command: `akrogon run-check --name c4-c5 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`.
- Red: the three fixture cases fail in `check-red-ia-spine` (no `checked facts/trust.yaml` line).

### C5: the records stage of the IA spine checks `facts/trust.yaml` and passes on Buffalo and both synthetic fixtures

- Boundary: the spine command `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`, records stage.
- Before: the stage checks gbp, services and market only. After: on each fixture the check's stdout lists `checked facts/trust.yaml` and exits 0.
- Catches: the trust record dropping out of the chain later stages (wireframes) read.
- Tests: same three fixture cases as C4. `stages.json` provenance names the trust step.
- Command: same as C4.
- Red: `check-red-ia-spine` (5 fail, 11 pass; the 11 are the existing records cases).

Whole-file runs required at implement end: `bun test --isolate ./.claude/hooks/tests/trust-facts.test.ts`, `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`, `bun test --isolate ./.claude/hooks/tests/business-facts-check.test.ts` (shares `business-facts.ts`) and the configured `cheap` check (typecheck covers the namespace import of `readTrustFacts`).

## Test commit

Commit df8d178fb6 on branch `trust-facts-record` holds the tests and fixtures, before any product code:
- New: `.claude/hooks/tests/trust-facts.test.ts`, `fixtures/ia-spine/buffalo/trust-confirmation.yaml`, `fixtures/ia-spine/{buffalo,national,ecommerce}/business/facts/trust.yaml`.
- Changed: `ia-spine.test.ts`, `fixtures/ia-spine/stages.json`, `fixtures/ia-spine/README.md`, each with a `Test-Change:` trailer.

## Notes for review

- Brief vs design: no real conflict. The design's literal "`disclosures[]` each `{text, page_types[]}`" and Q4 agree that only disclosures carry page types (D1). The design wins where wording differs.
- Open limitation: `CUSTOM` covers home, about, contact and pricing alike. A disclosure cannot target only the homepage, because the locked interface keys on pageType. wireframe-skill-revamp owns placement and can narrow it.
- Open limitation: the page plan from ia-skill-revamp has not landed. If it introduces pageType values outside `TYPE_RULES`, they become valid disclosure page types only when added to `TYPE_RULES` (D3).
- No credentials (`akrogon status` shows no `Missing:` lines), no grants, no paid or model launches. No count lines.
- No lesson written. Nothing in this pass met a new failure cause.
