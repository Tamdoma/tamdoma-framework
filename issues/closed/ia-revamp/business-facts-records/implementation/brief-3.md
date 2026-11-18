# Brief 3: record steps, retrofit lane and docs (U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/business-facts-records-u3` (detached at the leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

The main session can write the business facts records during `info-gathering` by following blueprint steps, and a project past `info-gathering` gets them through `admin-add-business-records`, which runs the same check (plan D9-D12).

## 2. Acceptance criteria

1. The three website blueprints' Phase 1 (info-gathering) actions carry the record steps below (D11).
2. `admin-add-business-records/SKILL.md` allows `Bash` for the check only, declares the optional `facts_scope`, `facts_serp_list` and `facts_ads_list` inputs, runs the check after writing any `facts/` path, and documents the three record shapes (D12).
3. `halt.md` Missing Business Records names `facts/gbp-profiles.yaml` and `facts/market.yaml` with their recovery, and says `facts/services.yaml` never halts. The planned test `.claude/hooks/tests/business-record-lane.test.ts` (case "past info-gathering, a missing gbp-profiles.yaml halts...") asserts `halt.md` contains `facts/gbp-profiles.yaml`; its earlier assertions need U1's scripts (a sibling worker), so in your worktree that case stays red on a missing `check-business-facts.ts`. Every other test in that file must stay green.
4. `.claude/skills/AREA.md` and `docs/reference-index.md` each gain one line.
5. Existing tests that read these files stay green and `bun run contracts:verify` passes.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/admin-add-business-records/SKILL.md`, `.claude/schemas/skill.schema.yaml` (how `tools`, `allowed-tools` and `inputs.optional` entries are typed; pick the type the schema allows for a structured input)
- `.claude/workflow/orchestrator/halt.md:100-130`
- `.claude/workspaces/website/blueprints/local-business-website.md:669-684`, `national-brand-website.md:648-663`, `ecommerce-website.md:643-671`
- `.claude/skills/AREA.md:25` (the `check-local-facts.ts` line is the pattern), `docs/reference-index.md` ("Satellite fixture spine" line is the pattern), `.claude/hooks/tests/fixtures/ia-spine/README.md`
- Script names and flags (U1 builds them; reference them exactly):
  - `bun .claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts --offices <offices.yaml> --serp-list <file> --ads-list <file> [--confirm <confirmation.yaml>]`: prints the record YAML on stdout and one summary line per office on stderr; exit 1 with one `CONFIRMATION_REQUIRED` line per office that needs the operator to confirm its place id; writes no file.
  - `bun .claude/skills/admin-add-business-records/scripts/check-business-facts.ts --business <business dir> --scope local|national|ecommerce --serp-list <file> --ads-list <file>`: exit 0 `ok`; exit 1 with a `MISSING_BUSINESS_DATA` or refusal line naming file, office or key, and field.
  - `bun run integration dataforseo locations --country us --out .spec/shared/dataforseo` and the same with `--list ads` (U2): `locations-us.json`, `locations-ads-us.json`.
  - `bun run integration dataforseo business-info --input <tasks.json> --out .spec/shared/dataforseo/business-info --max-cost <usd>`.

## 4. Change list and interfaces

Owned paths (only these): `.claude/skills/admin-add-business-records/SKILL.md`, `.claude/workflow/orchestrator/halt.md`, the three blueprint files above (Phase 1 actions only), `.claude/skills/AREA.md`, `docs/reference-index.md`. No prerequisite. No shared test resource.

Record shapes (copy into SKILL.md and the local blueprint):
- `facts/gbp-profiles.yaml` `{offices: [{name, place_id, phone, primary_category, secondary_categories: [..], office_type: plb|sab, read_place}]}`; `name` is the office folder under `business/locations/<name>/`; categories as in the `business-info` response; `office_type` `sab` when the listing hides its address; `read_place` is a DataForSEO canonical location name, default the office city.
- `facts/services.yaml`, optional: `{always_page: [..], never_page: [..], aliases: {<service>: [..]}}`; missing means no exceptions and no aliases.
- `facts/market.yaml`, optional: `{read_place, business_model: B2B|B2C|B2B2C|D2C, ecommerce_model: B2C|DTC|MARKETPLACE|B2B}`, every key optional.

Blueprint record steps (D11), main session, added to Phase 1 actions after "Orchestrator validates required files exist":
- Local, in order: (1) save both DataForSEO location lists into `/.spec/shared/dataforseo/` unless already there; (2) write one `business-info` task per office (keyword "<brand> <city>", or "<brand>" when the brand already names the city; later re-reads `place_id:<id>`; `location_name` = office town canonical name; `language_code` en) and run it into `/.spec/shared/dataforseo/business-info/`; (3) write the offices input `/.temp/business-facts/offices.yaml` `{offices: [{name, phone, website, street_number, zip, city_place, response}]}` from `business/locations/<name>/info.md` (`response` relative to the input file); (4) run the build without `--confirm` and show the summary; warn about any category that looks like nonsense for this business (agent judgment, no word list; the warning never blocks the save; if the client fixes the profile, re-read that office); (5) the operator confirms the place id of each office the build stopped on (against the GBP dashboard) and each office's `read_place`; write `/.temp/business-facts/confirmation.yaml` `{offices: {<name>: {place_id, read_place?}}}` and rerun the build; (6) `Write` the build stdout to `facts/gbp-profiles.yaml`; (7) `Write` `facts/services.yaml` and `facts/market.yaml` only when the operator gives them; (8) run the check with `--scope local`; fix and rerun until it passes. Needs both DataForSEO names in the project `.env` (`doctor` first).
- National (`--scope national`) and e-commerce (`--scope ecommerce`): steps 1, 7 and 8 only.

Retrofit lane (D12) in SKILL.md:
- `tools` and `allowed-tools` add `Bash`; Constraints say Bash runs only the check script, and writes stay `Write` only (Bash writes bypass the business-write gate).
- `inputs.optional` gains three flat inputs (no `type: object`: `validate-handoff-schema.test.ts:1990` rejects new object inputs): `facts_scope` `type: enum` `values: [local, national, ecommerce]`, `facts_serp_list` `type: path`, `facts_ads_list` `type: path`; all present when any record path is under `facts/`.
- New step after Step 2: when any written path is under `facts/`, run the check with `facts_scope`, `facts_serp_list`, `facts_ads_list` and the business folder; a refusal returns `HALT: BUSINESS_FACTS_INVALID: <check line>`.
- Update the description/Purpose only as far as needed to stay true.

halt.md Missing Business Records (D12), keep the existing STEP 1-5 lane procedure and add:
- `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` (a local project past `info-gathering`): the main session runs the local record steps 1-5 above, then dispatches the lane with the build stdout as `records[].content` and the three `facts_*` inputs.
- `MISSING_BUSINESS_DATA: facts/market.yaml` (raised by later phases when records name several countries or the business or e-commerce model is unresolved): the operator gives the values; the lane writes the file with the three `facts_*` inputs.
- `facts/services.yaml` is optional and never halts.

AREA.md: one line for `admin-add-business-records/scripts/build-gbp-profiles.ts` and `check-business-facts.ts`. reference-index.md: one line for the IA spine (`.claude/hooks/tests/ia-spine.test.ts`, fixtures README `.claude/hooks/tests/fixtures/ia-spine/README.md`).

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture (planned tests are A's). Exception: none; a wrong test is a mismatch returned with evidence.
- Do not touch scripts, `locations.ts` or files outside the owned list (U1, U2 own them; cherry-picks must not conflict). Exception: a revised brief from A.
- Do not add a phase, change phase order or touch the blueprints' other phases: keyword research and later phases belong to other leaves. Exception: none.
- Do not invent flags or file names beyond those listed: they are the scripts' contract. Exception: a mismatch returned to A.
- Keep the docs plain and short; no history notes.

Reasons and exceptions restated: tests are A's (mismatch); owned files only (revised brief); no phase changes (none); exact flags (mismatch); plain current-state docs.

## 6. Ordered steps

1. SKILL.md (criterion 2), then `bun run contracts:verify`.
2. halt.md (criterion 3).
3. Three blueprints (criterion 1).
4. AREA.md and reference-index.md (criterion 4); keep AREA.md's existing section layout.
5. Run section 7.

Advisory size: 7 files, under 28 turns.

## 7. Commands

- `akrogon run-check --name u3-contracts -- bun run contracts:verify`
- `akrogon run-check --name u3-lane -- bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts ./.claude/hooks/tests/business-record-lane-resume.test.ts ./.claude/hooks/tests/business-record-lane-delivery.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/repair-rule-text.test.ts ./.claude/hooks/tests/inject-context.test.ts` (only the criterion 7 case in `business-record-lane.test.ts` may fail, on the missing U1 script)
- `akrogon run-check --name u3-blueprints -- bun test --isolate ./.claude/hooks/tests/blueprint-team-record.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/analytics-record-update.test.ts ./.claude/hooks/tests/batch-scripts.test.ts`

## 8. Done-when, evidence and report

Done when the edits above exist, `contracts:verify` passes, and the named tests are green apart from the one expected case. Commit only the owned files in one commit (no co-author line) and return its id. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
