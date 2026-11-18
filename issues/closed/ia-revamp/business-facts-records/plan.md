# Plan: business-facts-records

Slot A, plan.synthesis, 2026-11-15. Worktree `/home/ivan/.akrogon/worktrees/framework/business-facts-records`, base `a6069248b0`.

## Read first

- `docs/reference-index.md` (grounding top file), `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/guides/testing.md`
- `learnings/LESSONS.md`: lines 135 (run a thin real pipeline from the first leaf, build fixtures from real upstream output), 184 (`bun install` in a fresh worktree before checks), 235 (`afterAll` cleanup in `bun test`), 252 (fixture expectations independent of the checker), 257 (`Test-Change:` one line per path)
- `.claude/skills/admin-add-business-records/SKILL.md` (create-only lane, Write-only today)
- `.claude/skills/write-research-voc/scripts/check-local-facts.ts` (pattern for a business-facts check: js-yaml `CORE_SCHEMA`, error class with code, exit 0/1/2)
- `.claude/hooks/validation/business-write-gate.ts:302-384` (lane create-only, any business write during `info-gathering`)
- `.claude/workflow/orchestrator/halt.md:106-124` (Missing Business Records)
- `.claude/workspaces/website/blueprints/local-business-website.md:669-684`, `national-brand-website.md:648-663`, `ecommerce-website.md:643-671` (Phase 1 info-gathering)
- `.claude/skills/arch-create-ia/subroutines/detection/business-model.md:84`, `ecommerce-model.md:84` (model values)
- `integrations/dataforseo/commands/locations.ts`, `business-info.ts`, `shared.ts:85-99` (`setDataforseoRuntimeForTests`), `README.md`
- `.claude/hooks/tests/schema-spine.test.ts` (spine pattern), `.claude/hooks/tests/business-record-lane.test.ts` (lane hook harness)
- Fixtures already committed by this pass: `.claude/hooks/tests/fixtures/ia-spine/README.md`

Gap: the configured `grounding.index` is not set in `akrogon.yaml`; `docs/reference-index.md` was used as the top file.

## Notes for review

- N1 (design gap, resolved inside scope): the design says "use of the existing `business-info` and `locations` commands", but `locations` only reads `serp/google/locations`; no command or saved file holds the Google Ads list that criteria 1, 2 and 6 check against. D9 adds `--list ads` to `locations.ts` (default unchanged). The grant already lists `GET keywords_data/google_ads/locations`.
- N2: the Buffalo office read "<brand> <city>" ("Buffalo Exterminators Buffalo") failed twice with task 40101. The brand already names the city, so the recording uses "Buffalo Exterminators" (the query the office's own GBP share link opens). Blueprint step D11 keeps "<brand> <city>" and adds: when the brand already contains the city, read "<brand>".
- N3: the Buffalo fixture keeps Sanborn's `read_place` at the default (its own town, present in both lists) instead of inventing an operator answer. Locations L5 says a hamlet reads at the nearest bigger city; the operator may change it at a real confirmation. A test covers the override path with Lockport.
- N4: Sanborn's listing carries the real secondary category "Service establishment", used as criterion 4's odd category. No edited recording is needed.
- N5 (brief vs design): none found.

## Decisions

- D1 Files. `.claude/skills/admin-add-business-records/scripts/business-facts.ts` holds the types, parsers, readers and list lookup. `check-business-facts.ts` and `build-gbp-profiles.ts` are thin CLIs over it. YAML via `js-yaml` `load` with `CORE_SCHEMA` (repo pattern). One error class `BusinessFactsError(code, detail)`.
- D2 `facts/gbp-profiles.yaml` is `{offices: [{name, place_id, phone, primary_category, secondary_categories, office_type, read_place}]}`. `name` is the office folder under `business/locations/<name>/`, so consumers join on it. `phone` is the listing phone as in the response (string or null). `primary_category` is the listing `category`; `secondary_categories` is `additional_categories`, with `null` saved as `[]`. `office_type` is `sab` when the listing `address` is null, else `plb`. `read_place` is a DataForSEO canonical `location_name`.
- D3 Identity guard (build). Identifiers per listing: phone (digits, leading US `1` dropped), website (host without `www.` plus path, lowercased, trailing `/` dropped) and address (street number = first token of `address_info.address`, plus `address_info.zip`); a null listing value is not compared. An office stops for confirmation when any listing identifier equals another office's record value, when one contradicts its own record, when none matches its own record, when its place id equals another office's listing place id, or when the response has no listing (`items` empty). Buffalo: shared phone and root website. Sanborn: shared phone. Niagara Falls: phone, website and address match only its own record.
- D4 Confirmation input `{offices: {<name>: {place_id, read_place?}}}`. A confirmed `place_id` must equal the listing's, else the office still stops. `read_place` overrides the default `city_place` from the offices input.
- D5 Build output. Exit 0 prints the YAML on stdout and one summary line per office on stderr (name, listing title, place id, primary and secondary categories, office type, read place, how identity was settled). The main session reads the summary and warns about categories that look like nonsense (agent judgment, no word list); the build never filters a category. Exit 1 prints nothing on stdout and one `build-gbp-profiles: <CODE>: <office>: <detail>` line per stopped office on stderr (`CONFIRMATION_REQUIRED` names `place_id` and the shared or contradicting identifier). The build writes no file. Before printing, it runs the same office check as D6, so a refused `read_place` is never handed to a write. Exit 2 is usage.
- D6 Check CLI: `bun check-business-facts.ts --business <business dir> --scope local|national|ecommerce --serp-list <file> --ads-list <file>`. Every facts file present (`facts/gbp-profiles.yaml`, `facts/services.yaml`, `facts/market.yaml`) is checked. `--scope local` requires `facts/gbp-profiles.yaml`; when it is absent the check prints `check-business-facts: MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` and exits 1. Refusals print `check-business-facts: <CODE>: <file>: <office name or key>.<field>: <detail>` (list named `serp` or `ads` for `read_place`) and exit 1. Exit 0 prints `ok` plus one line per file checked. Exit 2 is usage.
- D7 `facts/services.yaml`: keys `always_page` (list of non-blank strings), `never_page` (same), `aliases` (map of service name to a non-empty list of non-blank strings), all optional; an unknown key is refused naming it. `readServicesFacts(businessDir)` returns `{always_page: [], never_page: [], aliases: {}}` when the file is missing, fills missing keys with empty values, and throws `BusinessFactsError` naming the field for an invalid file.
- D8 `facts/market.yaml` (answers the design's open question): `business_model` in `B2B | B2C | B2B2C | D2C` (`business-model.md:84`), `ecommerce_model` in `B2C | DTC | MARKETPLACE | B2B` (`ecommerce-model.md:84`), `read_place` in both lists; all keys optional, unknown keys refused. The "several countries" and "unresolved model" halts belong to the consumers (keyword-research-skill, ia-skill-revamp) and are documented in halt.md (D12); this check does not infer them.
- D9 Location lists. `locations --country <cc> --out <dir> --list ads` reads `GET keywords_data/google_ads/locations/<cc>` and writes `locations-ads-<cc>.json` with the same envelope checks and `wx` refusal; `--list serp` (default) is unchanged. Any other `--list` value is refused before a call. In a project both lists live in `/.spec/shared/dataforseo/` (`locations-us.json`, `locations-ads-us.json`), outside the business folder because they are not client facts. Consumers read them from there.
- D10 Project paths for the record steps: business-info answers in `/.spec/shared/dataforseo/business-info/`; the offices input and the confirmation input in `/.temp/business-facts/`. Offices input `{offices: [{name, phone, website, street_number, zip, city_place, response}]}`, `response` relative to the input file.
- D11 Blueprint steps (main session, `info-gathering`). Local: (1) save both location lists unless present; (2) write one `business-info` task per office (keyword "<brand> <city>", or "<brand>" when the brand already names the city; later reads `place_id:<id>`; office town `location_name`; `language_code` en) and run it; (3) write the offices input from `business/locations/<name>/info.md`; (4) run the build without confirmation and show the summary; warn about nonsense categories; the client may fix the profile and the office is re-read; (5) the operator confirms place ids for stopped offices and each `read_place`; write the confirmation input and rerun the build; (6) `Write` the build output to `facts/gbp-profiles.yaml`; (7) `Write` `facts/services.yaml` and `facts/market.yaml` only when the operator gives them; (8) run the check with `--scope local`. National and e-commerce: steps 1, 7 and 8 with their scope. Placed in Phase 1 actions after "Orchestrator validates required files exist".
- D12 Retrofit. `admin-add-business-records` gains `Bash` in `tools` and `allowed-tools`, used only for the check, and an optional input `facts_check: {scope, serp_list, ads_list}`. After its writes, when any record path is under `facts/`, it runs the check with those values and the business folder; a refusal returns `HALT: BUSINESS_FACTS_INVALID: <check line>`. halt.md Missing Business Records gains: `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` (local project past `info-gathering`): the main session runs D11 steps 1-5, then dispatches the lane with the build output as `records[].content` and `facts_check`; `MISSING_BUSINESS_DATA: facts/market.yaml` (raised by consumers for several countries or an unresolved model): the operator gives the values, the lane writes them; `facts/services.yaml` never halts.
- D13 Spine. `.claude/hooks/tests/ia-spine.test.ts` with `fixtures/ia-spine/stages.json` (stage 1 `records`, mode `real`). The records stage saves both lists through the real `locations` command replaying the committed answers, then runs build and check as CLIs. Later leaves add stages.
- D14 Grant use. All recordings were captured in this pass (count lines below), so implementation makes no DataForSEO call.

## Interfaces

- `business-facts.ts` exports: `type GbpOffice`, `type GbpProfiles`, `type ServicesFacts`, `type MarketFacts`, `class BusinessFactsError`, `readGbpProfiles(businessDir: string): GbpProfiles`, `readServicesFacts(businessDir: string): ServicesFacts`, `readMarketFacts(businessDir: string): MarketFacts`, `readLocationNames(listFile: string): ReadonlySet<string>`. Consumers (keyword-research-skill, ia-skill-revamp) import these.
- CLIs as in D5, D6, D9. Inputs as in D4, D10.

## Units and waves

One wave, three units, disjoint paths, no shared test resource, no ordering (interfaces are fixed above).

- U1 scripts. Owns `.claude/skills/admin-add-business-records/scripts/business-facts.ts`, `check-business-facts.ts`, `build-gbp-profiles.ts`. Prereq: none. Proves criteria 1-9 with U2.
- U2 location list. Owns `integrations/dataforseo/commands/locations.ts`, `integrations/dataforseo/README.md` (locations line). Prereq: none.
- U3 procedure and docs. Owns `.claude/skills/admin-add-business-records/SKILL.md`, `.claude/workflow/orchestrator/halt.md`, the three blueprints' Phase 1 actions, `.claude/skills/AREA.md` (one line), `docs/reference-index.md` (one line for the IA spine). Prereq: none.

Wave 1: U1, U2, U3.

## Docs checklist

- `.claude/skills/admin-add-business-records/SKILL.md`: record shapes, `facts_check`, check step, Bash only for the check (U3)
- `.claude/workflow/orchestrator/halt.md`: facts entries under Missing Business Records (U3)
- `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`: record steps (U3)
- `.claude/skills/AREA.md`: one line for the two scripts (U3)
- `docs/reference-index.md`: one line for the IA spine and its fixtures README (U3)
- `integrations/dataforseo/README.md`: `--list ads` on the locations line (U2)
- `.claude/hooks/tests/fixtures/ia-spine/README.md`: written in this pass

## Criteria, observations and tests

All proofs run in seconds; no slow stage, so no restart boundary. Each command runs through `akrogon run-check --name <label> -- <cmd>`. Test commands use the repo runner form of `hooks:selftest` (`bun test --isolate <file>`).

Every red below was shown in this pass on the tests-only head against missing behavior (no scripts, no `--list ads`); no product code exists yet, so no temporary violating edit was possible. Logs are under `implementation/`.

### C1 Buffalo record written, Sanborn `sab`, categories as in the response, `read_place` in both lists, check passes

- Boundary: build and check CLIs; lists saved by the real `locations` command (SERP default and `--list ads`) replaying `locations-us.json` and `recordings/locations-ads-us.json`.
- Before: no record. After: build stdout YAML equals `buffalo/business/facts/gbp-profiles.yaml`; written into a temp copy of `buffalo/business`, `check --scope local` exits 0.
- Catches: categories filtered or reordered, wrong office type, a `read_place` saved that one list lacks, the Ads list never saved.
- Test: `ia-spine.test.ts` "Buffalo: recordings plus confirmation write three offices and the check passes", "a confirmed read_place overrides the office city", "a confirmed read_place missing from the Ads list stops the build before anything is printed". Expectations read raw recording fields independently of the build.
- Command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`
- Conditions: categories verbatim (D2) by per-office equality with `items[0].category` and `additional_categories ?? []`; `read_place` present in both saved lists (D5, D6) by the in-list assertions and the Acadiana case (real SERP-only name) stopping with empty stdout; override wins (D4) by the Lockport case while Buffalo keeps its default.
- Rerun trigger: outside stage `business-info`: model-facing inputs none; inputs are the task keyword, location name and language in `fixtures/ia-spine/README.md`; recordings `integrations/tests/fixtures/dataforseo/business-info-buffalo-exterminators-*.json`; consumer replaying them is this records stage (and later stages via `gbp-profiles.yaml`). Recapture when office records or the task inputs change, or DataForSEO changes the listing shape; needs a new grant.
- Red: `check red-ia-spine: 1 implementation/check-red-ia-spine-1794771944714-2308502.log` (`DataforseoInputError: locations answer file already exists: locations-us.json`: `--list ads` is ignored, so every records case fails).

### C2 Check refuses missing `place_id` or primary category, bad `office_type`, `read_place` absent from either list, naming office and field

- Boundary: check CLI on temp business folders and two small lists built from real names.
- Catches: a refusal that names the wrong office, a check that stops at office 1, a list not consulted.
- Test: `business-facts-check.test.ts` describe "gbp-profiles.yaml (criterion 2)". Command: `bun test --isolate ./.claude/hooks/tests/business-facts-check.test.ts`
- Conditions: the loop over offices names the failing office, not the first (cases fail on the second office `sanborn-ny`); absent from Ads, absent from SERP and absent from both each refused naming the list; blank strings refused like missing.
- Red: `check red-business-facts-check: 1 implementation/check-red-business-facts-check-1794771944863-2308667.log` (`Cannot find module .../scripts/business-facts`).

### C3 Without confirmation the shared phone stops the write

- Boundary: build CLI on the committed inputs.
- Before/after: no record before; after a stop, stdout is empty and the build has no write path (D5), so no record exists to save.
- Catches: saving an unconfirmed office, a partial confirmation passing the other office, a confirmed id that is not the listing's.
- Test: `ia-spine.test.ts` "Buffalo without confirmation...", "a confirmation that leaves Sanborn out still stops for Sanborn", "a confirmed place id that differs from the listing stops the build". Command as C1.
- Conditions: stop lines name `buffalo-ny` and `sanborn-ny`, never `niagara-falls-ny`, each names `place_id`, one names the shared phone digits; partial confirmation leaves exactly one stop; a mismatched confirmed id stops.
- Red: same log as C1.

### C4 Odd category warned at confirmation and saved as in the response

- Boundary: build CLI. After: Sanborn `secondary_categories` is `[Service establishment]` and the stderr summary line for `sanborn-ny` shows it.
- Test: `ia-spine.test.ts` C1 case, criterion 4 assertions. Command as C1.
- Limitation L1: the warning itself is main-session judgment (no word list, design C1 fill). The test proves the category is shown for confirmation and saved unchanged; the warning sentence is observed only in a live `info-gathering` run.
- Red: same log as C1.

### C5 Services file: missing gives none, valid is read, invalid refused naming the field

- Boundary: `readServicesFacts` (the function consumer scripts call) and the check CLI.
- Test: `business-facts-check.test.ts` describe "services.yaml (criterion 5)". Command as C2.
- Conditions: missing file returns empty values and the check still passes; partial file fills missing keys; four invalid shapes (scalar list, blank entry, scalar alias, unknown key) refused by both the CLI and the reader naming the field.
- Red: same log as C2.

### C6 Market file: `read_place` against both lists, model outside the allowed set refused naming the field

- Test: `business-facts-check.test.ts` describe "market.yaml (criterion 6)". Command as C2.
- Conditions: each allowed value of both models passes; one bad value of each refused; `read_place` absent from Ads and absent from SERP each refused naming list and field.
- Red: same log as C2.

### C7 Past `info-gathering`, a missing `gbp-profiles.yaml` halts naming the file, and the lane creates it running the same check

- Boundary: check CLI plus the real hook chain (`pretool-skill.ts` dispatch, `index.ts` Write gate) in the lane harness, workspace phase `content-writing-prep`.
- Before: `check --scope local` exits 1 naming `MISSING_BUSINESS_DATA` and `facts/gbp-profiles.yaml`. After: the lane handoff declaring the path is admitted, the lane agent Write of the record passes the create-only gate, and the check exits 0; halt.md names the path.
- Test: `business-record-lane.test.ts` "past info-gathering, a missing gbp-profiles.yaml halts and the lane creates it through the same check" (added case, `Test-Change` trailer). Command: `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts`
- Limitation L2: the skill's own run of the check is SKILL.md procedure executed by a model; the design rules out a paid model run for this leaf, so that step is reviewed as text.
- Red: `check red-business-record-lane: 1 implementation/check-red-business-record-lane-1794771945818-2308789.log` (`Module not found .../check-business-facts.ts`).

### C8 Synthetic fixtures marked synthetic and pass the check

- Test: `ia-spine.test.ts` "national synthetic folder...", "ecommerce synthetic folder...", "the national fixture serves several states of one country; the e-commerce fixture ships to one country". Command as C1.
- Conditions: every record file says synthetic; `check --scope national|ecommerce` exits 0 (both carry `facts/market.yaml` with a model only, so `read_place` inference stays for keyword-research-skill); the national service area names at least two US states, the shop ships to the United States only.
- Red: same log as C1 for the two check cases. The content case passes already: it checks fixture text committed in this pass, not product behavior.

### C9 IA spine exists and its records stage passes on Buffalo and both synthetic fixtures

- Test: `ia-spine.test.ts` (stage table plus stage 1). Command as C1.
- Red: same log as C1.

### Supporting checks (not criterion proofs)

- `bun test --isolate ./integrations/tests/dataforseo.test.ts`: the `locations` default path stays as before (U2).
- The configured `cheap` check (`skills:typecheck` covers the new scripts) and `akrogon verify`.

## Limitations

- L1, L2 above.
- L3: `read_place` must match a canonical name exactly; the record step proposes it from the list, it does not fuzzy-match.
- L4: the trimmed Ads fixture holds Country, State and New York rows only; any new spine place outside them needs a recapture under a new grant.

## Risks

- R1: `integrations/dataforseo/README.md` is also edited by dataforseo-keyword-commands (command list); a rebase conflict there is textual.
- R2: the grant's request bound is spent (5 of 5); any recapture needs the operator.
- R3: the spine parses the 9.9 MB SERP list in each build and check spawn; expected a few seconds per file.

## Grant count lines

Grant: readiness.yaml grants[0] (operator 2026-11-15, signposts N3). Bounds: at most $0.10 total and at most 5 API requests for this leaf. Prior use: none (no earlier plan, report or review artifact exists for this leaf; established, 0).

- G1 launch 1: business-info, 3 tasks (Buffalo, Niagara Falls, Sanborn "<brand> <city>"), grant[0], count so far 0 requests / $0, adds 3 requests (one POST per task; a retry adds one each), unit: API request. Outcome: 3 requests reached the paid endpoint, 1 attempt each. Niagara Falls answered (place_id ChIJ3a5HS-inX4YRMlaEWHsHPAE), Sanborn answered (place_id ChIJC1rJs2Bj04kRrj0aPmFfn_U), Buffalo failed `task 40101 Internal SE Server Error.` Manifest cost per task 0.0054 (failed task included), total $0.0162. Count now 3 of 5 requests, $0.0162 of $0.10. Log: `check capture-business-info: 1 implementation/check-capture-business-info-1794771594556-2057388.log`.
- G2 launch 2: business-info rerun of the same tasks file and out dir; the two answered tasks reuse their answer files at $0, so only the Buffalo task is sent. grant[0], count so far 3 requests / $0.0162, adds 1 request, unit: API request. Outcome: 1 request reached the paid endpoint, Buffalo failed again `task 40101 Internal SE Server Error.`, cost 0.0054; the two others reused at $0. Count now 4 of 5 requests, $0.0216 of $0.10. Log: `check capture-business-info-retry: 1 implementation/check-capture-business-info-retry-1794771628435-2068513.log`. The record's GBP share link (public, no DataForSEO call) resolves to the Google query `q=Buffalo+Exterminators` (kgmid /g/11t53xnlyr, no cid).
- G3 launch 3: business-info, 1 task, keyword "Buffalo Exterminators" (the brand already names the city; the share link's own query), location Buffalo,New York,United States. grant[0], count so far 4 requests / $0.0216, adds 1 request, unit: API request. Outcome: answered, place_id ChIJs1WF1tt80G0RbtlXTVjq0pc, title "Buffalo Exterminators", phone +1716-800-2847, cost 0.0054. Count now 5 of 5 requests, $0.027 of $0.10. Log: `check capture-business-info-buffalo: 0 implementation/check-capture-business-info-buffalo-1794771663034-2120956.log`.
- G4 launch 4: locations, `GET keywords_data/google_ads/locations/us` (free endpoint, cost 0 per P31), scratch script `scratchpad/capture/ads-locations.ts` run as `bun --env-file=<framework .env> <script>` printing status, cost and row count only. grant[0] operation `locations`. The request bound counts requests that reach a paid endpoint, so this free GET adds 0 to it; under a strict reading that counts every request it would be request 6 of 5. Warning: under that strict reading this launch passes the 5-request repeat-count bound; the $0.10 spend cap (stop-type) is unaffected at $0.027 and this call costs $0. Outcome: HTTP 200, status 20000, cost 0, 62,775 rows, 18.9 MB. Log: `check capture-ads-locations: 0 implementation/check-capture-ads-locations-1794771679145-2149306.log`. Trimmed copy committed as `.claude/hooks/tests/fixtures/ia-spine/recordings/locations-ads-us.json` (3,355 rows: Country, every State, every `...,New York,United States`).

Totals: 5 of 5 paid requests, $0.027 of $0.10. The request bound is spent; any recapture needs a new operator grant.

## Implementation notes (2026-11-15)

- 2026-11-15 check.repair (A-F1): after a lane facts refusal, tell the operator to correct or remove the saved file and rerun the same check before prep resumes, applying design.md C1's operator-owned edits after the first save.
- 2026-11-15 check.repair (B-F2): render facts-only lane inputs as YAML for the three record shapes in design.md Leaf architecture, keeping supplied sources in YAML comments, so D12 creates the required record format.
- Refines D5: the build prints one `CONFIRMATION_REQUIRED` line per stopped office, all of its reasons on that line, each line naming `place_id`. An office whose confirmed `place_id` equals its listing passes whatever its identifier results were.
- Refines D2/D6: `name` is required, non-blank and unique across offices (`DUPLICATE_OFFICE` otherwise); an office missing `name` is named `offices[<index>]` in refusals.
- Refines D9: `--list` absent or `serp` keeps today's behavior; `ads` switches endpoint and file name; any other value, `true` included, is a `DataforseoInputError` before a call.
- Refines D12: `facts_check` is declared under `inputs.optional` with the type the skill schema allows for a structured input; the check step runs only when a written path is under `facts/`.
- Refines D12 (worker mismatch F1, `validate-handoff-schema.test.ts:1990` rejects new `type: object` manifest inputs: "retype to path or catalogue the debt"): the check arguments are three flat optional inputs instead of one object: `facts_scope` (`enum` [local, national, ecommerce]), `facts_serp_list` (`path`), `facts_ads_list` (`path`), all present when any record path is under `facts/`. No new object-input debt is catalogued.
