# Brief 1: business facts scripts (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/business-facts-records-u1` (detached at the leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

Three Bun TypeScript scripts under `.claude/skills/admin-add-business-records/scripts/` that read, check and build the business facts records (plan D1-D8): `business-facts.ts` (types, parsers, readers), `check-business-facts.ts` (check CLI), `build-gbp-profiles.ts` (build CLI with identity guard).

## 2. Acceptance criteria

Planned tests (already committed; you run them, never edit them):

- `.claude/hooks/tests/business-facts-check.test.ts`: criteria 2, 5, 6. Must go fully green from this unit alone.
- `.claude/hooks/tests/ia-spine.test.ts`: criteria 1, 3, 4, 8, 9. Every records case also needs U2 (`locations --list ads`, a sibling worker). In your worktree those cases stay red with `locations answer file already exists: locations-us.json`. That is expected. To check your build/check logic against the real fixtures, run the scripts by hand (section 7).
- `.claude/hooks/tests/business-record-lane.test.ts` case "past info-gathering, a missing gbp-profiles.yaml halts...": its final `halt.md` assertion needs U3. Every assertion before it must pass from your scripts.

Read those three test files fully before coding: they are the exact contract (stderr needles, exit codes, stdout empty on stops).

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- Pattern to copy: `.claude/skills/write-research-voc/scripts/check-local-facts.ts` (js-yaml `load` with `CORE_SCHEMA`, `YAMLException`, an error class with `code`, `isRecord`/`isText` helpers, CLI exit 0/1/2)
- Fixtures: `.claude/hooks/tests/fixtures/ia-spine/README.md`, `buffalo/offices.yaml`, `buffalo/confirmation.yaml`, `buffalo/business/facts/gbp-profiles.yaml` (the exact record the build must produce), `integrations/tests/fixtures/dataforseo/business-info-buffalo-exterminators-*.json`
- List file shape: `integrations/tests/fixtures/dataforseo/locations-us.json` is `{tasks: [{result: [{location_code, location_name, location_code_parent, country_iso_code, location_type}]}]}` (10 MB, do not print it)
- Repo code rules: `/home/ivan/.akrogon/worktrees/framework/business-facts-records-u1/CLAUDE.md`; strict types, no `any`, no broad try/catch, pure functions.

## 4. Change list and interfaces

Owned paths (only these): `.claude/skills/admin-add-business-records/scripts/business-facts.ts`, `check-business-facts.ts`, `build-gbp-profiles.ts`. No prerequisite. No shared test resource.

`business-facts.ts` exports (consumers in later leaves import these names):

- `type GbpOffice = { name: string; place_id: string; phone: string | null; primary_category: string; secondary_categories: string[]; office_type: 'plb' | 'sab'; read_place: string }`, `type GbpProfiles = { offices: GbpOffice[] }`
- `type ServicesFacts = { always_page: string[]; never_page: string[]; aliases: Record<string, string[]> }`
- `type MarketFacts = { read_place?: string; business_model?: 'B2B' | 'B2C' | 'B2B2C' | 'D2C'; ecommerce_model?: 'B2C' | 'DTC' | 'MARKETPLACE' | 'B2B' }`
- `class BusinessFactsError extends Error { code; detail }` (message `<CODE>: <detail>`)
- `readGbpProfiles(businessDir: string): GbpProfiles` (throws `MISSING_BUSINESS_DATA` naming `facts/gbp-profiles.yaml` when absent)
- `readServicesFacts(businessDir: string): ServicesFacts` (missing file -> all empty; missing keys -> empty)
- `readMarketFacts(businessDir: string): MarketFacts` (missing file -> `{}`)
- `readLocationNames(listFile: string): ReadonlySet<string>` (the `location_name` of `tasks[0].result[]`)
- plus whatever shared check function build and check both call for `read_place` and office fields (one function, used by both: DRY).

Record rules:

- gbp-profiles: `offices` is a list; each office needs non-blank `name` (unique), `place_id`, `primary_category`; `secondary_categories` a list of non-blank strings; `phone` string or null; `office_type` exactly `plb` or `sab`; `read_place` non-blank and present in BOTH lists. Refusal text names the file (`facts/gbp-profiles.yaml`), the office `name` (or `offices[<index>]` when name missing), the field, and for `read_place` the missing list as `serp` or `ads`. Check every office, naming the failing one (tests break the second office).
- services: keys `always_page`, `never_page` (lists of non-blank strings), `aliases` (map: service -> non-empty list of non-blank strings); unknown key refused naming it. Refusal names `services.yaml` and the field; the reader throws with the field in the message.
- market: `read_place` (both lists), `business_model` in B2B|B2C|B2B2C|D2C, `ecommerce_model` in B2C|DTC|MARKETPLACE|B2B (from `arch-create-ia/subroutines/detection/business-model.md:84`, `ecommerce-model.md:84`); unknown key refused. Refusal names `market.yaml`, the field, and for `read_place` the list.

`check-business-facts.ts --business <dir> --scope local|national|ecommerce --serp-list <file> --ads-list <file>`:
- checks each present file under `<dir>/facts/`; `--scope local` requires `facts/gbp-profiles.yaml`, else stderr `check-business-facts: MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml`, exit 1
- refusal: stderr `check-business-facts: <CODE>: <file>: <office or key>.<field>: <detail>`, exit 1; success: stdout `ok` plus one line per file checked, exit 0; bad usage exit 2.

`build-gbp-profiles.ts --offices <offices.yaml> --serp-list <file> --ads-list <file> [--confirm <confirmation.yaml>]`:
- offices input `{offices: [{name, phone, website, street_number, zip, city_place, response}]}`, `response` resolved relative to the offices file; listing = `tasks[0].result[0].items[0]` of that response (none -> `LISTING_NOT_FOUND` stop).
- confirmation input `{offices: {<name>: {place_id, read_place?}}}`.
- built office: `name` from input; `place_id`, `phone` as in the listing; `primary_category` = listing `category`; `secondary_categories` = `additional_categories ?? []` (never filtered or reordered); `office_type` = `sab` when listing `address` is null else `plb`; `read_place` = confirmed `read_place` else `city_place`.
- identity guard (D3): identifiers compared only when the listing value is non-null: phone (digits only, leading `1` dropped when 11 digits), website (host without `www.` + path, lowercased, trailing `/` dropped), address (first token of `address_info.address` as street number, plus `address_info.zip`, compared with `street_number` + `zip`). An office stops when any listing identifier equals ANOTHER office's record value, or contradicts its own record, or no identifier matches its own record, or its listing place id equals another office's listing place id. A confirmation whose `place_id` equals the listing's clears the stop; one that differs keeps it (stop line says so). Expected on the fixtures: Buffalo stops (phone shared with Sanborn's record; listing website is the site root, contradicting its location page), Sanborn stops (shared phone), Niagara Falls passes.
- stops: exit 1, NOTHING on stdout, stderr one line per stopped office `build-gbp-profiles: CONFIRMATION_REQUIRED: <name>: confirm place_id <listing id>: <reasons, naming the identifier and value, e.g. phone 716-800-2847 shared with sanborn-ny>`. Then also run the shared office check (read_place in both lists, fields) and stop with exit 1, empty stdout, naming office and field if it fails.
- success: exit 0, stdout = YAML `{offices: [...]}` in input order (js-yaml `dump`), deep-equal to `buffalo/business/facts/gbp-profiles.yaml` for the committed inputs; stderr one summary line per office with name, listing title, place id, primary and secondary categories, office type, read place, and how identity was settled. The build writes no file.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture: planned tests are A's contract. Exception: none; a test you believe wrong is a mismatch you return with evidence.
- Do not touch paths outside the three owned scripts (U2 and U3 own `locations.ts`, SKILL.md, halt.md, blueprints, docs), so the wave cherry-picks cleanly. Exception: a revised brief from A.
- Do not filter, rename or reorder categories, and do not add a nonsense-category word list: the warning is main-session judgment (design C1). Exception: none.
- Do not change an interface name above: later leaves import it. Exception: return a mismatch with evidence; A revises the brief.
- Do not read or print any `.env`, and make no network call.

Reasons and exceptions restated: tests and fixtures are A's (mismatch, never edit); owned paths only (revised brief); categories verbatim, no word list (none); interfaces fixed (mismatch); no `.env`, no network.

## 6. Ordered steps

1. Read the three test files and the pattern script.
2. Write `business-facts.ts` (criteria 2, 5, 6 logic).
3. Write `check-business-facts.ts`; run `business-facts-check.test.ts` until green (red before, green after).
4. Write `build-gbp-profiles.ts`; run it by hand on the fixtures (section 7) for: confirmed run (deep-equal to the committed record, exit 0), no confirmation (exit 1, Buffalo and Sanborn lines, not Niagara Falls), Buffalo-only confirmation (one Sanborn line).
5. Run the lane test case and `bun run skills:typecheck`.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u1-facts-check -- bun test --isolate ./.claude/hooks/tests/business-facts-check.test.ts` (must be green)
- `akrogon run-check --name u1-lane -- bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` (only the new case may fail, and only at its final `halt.md` assertion)
- `akrogon run-check --name u1-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` (records cases red on `locations answer file already exists` until U2 lands; report what you see)
- By hand, from the worktree root: `bun .claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts --offices .claude/hooks/tests/fixtures/ia-spine/buffalo/offices.yaml --serp-list integrations/tests/fixtures/dataforseo/locations-us.json --ads-list .claude/hooks/tests/fixtures/ia-spine/recordings/locations-ads-us.json --confirm .claude/hooks/tests/fixtures/ia-spine/buffalo/confirmation.yaml` (and without `--confirm`)
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when `business-facts-check.test.ts` is green, the lane case passes up to its `halt.md` assertion, the by-hand build runs match section 4, and `skills:typecheck` is clean. Commit only the three scripts in one commit (no co-author line) and return its id. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
