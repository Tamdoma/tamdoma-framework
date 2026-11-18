# Brief U6: competition reads scripts for the read-scope cut

## 1. Goal

Change the `arch-extract-competition-data` scripts to the cut read scope. Each office gets one home read plus up to 10 services, in office order, with no town reads. Page loads use 4 page scripts and save titles. The pause uses an office boundary. The report reads only current reads, carries `built`, and refuses unknown keys naming competition reads. Plan decisions D5, D6, D7, D9, D10, D17, D18, D19, D20 (`plan.md` in the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/`).

## 2. Acceptance criteria

The planned tests are committed by A in `.claude/hooks/tests/ia-spine.test.ts`, `describe('stage 3: reads')`. You never edit them. These must pass in your worktree:
1. `Buffalo read plan: per office one home read, then up to read_services_per_office services ... (criterion 2)`
2. `pause before a load: ... (criterion 4)`
3. `a CAPTCHA keeps saved reads, ... (criterion 5)`
4. `a city read whose footer names another place is saved failed ... (criterion 6)`
5. `a superseded read file is ignored ... (criterion 10)`
6. Stage 2 `settings: read_services_per_office 10 with a source; no live file names the four retired keys [kig-c9]`. It is red only because `competition-reads.ts` still names `service_search_limit_per_office` and `town_search_limit_per_office`.
7. `bun run skills:typecheck` and `bun run hooks:typecheck` exit 0.

These stay red in your worktree, because they need recordings A makes later. They are not yours to fix: criterion 3 (Buffalo recorded run), criterion 7 (national and e-commerce), and criterion 9 replay (`each recorded case: ...`).

## 3. Read first

- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` (whole library), `serp-js.ts`, `save-page.ts`, `wait-next.ts`, `report-reads.ts`, `plan-reads.ts`, `next-read.ts`
- `.claude/hooks/tests/ia-spine.test.ts` from `const CR_SKILL` (line 1564) to the end. The helpers `rawPage`, `BLOCKED`, `placeFooter` and `supersede` show the exact inputs.
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts:60-135`: `openObject` (extra keys pass), strict `object`, `fieldInvalid`, `SETTINGS_SHAPE`. Also `readPhrases`, and `PHRASES_SHAPE` at about line 693.
- `.claude/skills/arch-research-keywords/data/settings.yaml`
- `.claude/hooks/tests/fixtures/ia-spine/phrases/{buffalo,national}/run/phrases.yaml`, for the input shape
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths:
- `.claude/skills/arch-extract-competition-data/scripts/**`
- `.claude/skills/arch-research-keywords/data/settings.yaml`
- `SETTINGS_SHAPE` in `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`

No prerequisite unit. No shared test resource.

1. Settings (D5). Add `office_pause_seconds: {value: 240, source: "read-scope F5, operator round 3 '5 mins, tops'; the pause before the first load of a new office"}` to `settings.yaml` and `SETTINGS_SHAPE`. Rewrite the `google_load_pause_seconds` source with no two-hour-sitting sentence: `approvals/n13.md (operator "O1, slow down"), set by operator "retry now, let's do 30 second between searches".`
2. Plan (D6, D7). Replace the bucket and volume planner. Per office in `phrases.offices` order, take needs in this order:
   1. City kind: `home` (main office = `offices[0]` only, query `homepage.term` at its `read_place`), then the page `city/<slug(cityOf(read_place))>`. Area kind: `home`.
   2. Then the pages of the office's first `read_services_per_office` services, in `office.services` order. A service's page is `city/<citySlug>/<service.service>` for city kind and `offering/<service.service>` for area kind.

   Each page's `queries` give one need per query, at the office's `read_place`. Dedupe by `readId(place, query)` in that order. A need joining an earlier read adds its page to it. Pages of services past the cap go to `unread` with reason `service_limit`. A `service/<slug>` hub page (city kind, place = main office `read_place`) joins the planned read with the same id, else it goes to `unread` with reason `hub_term`. Unread entries are grouped by (id, reason) with their pages. So `service/flies` is `hub_term`, though its query equals Buffalo's flies read, which is past the cap. A page that fits none of these exits `PAGE_UNPLACED`.

   Plan reads carry `{id, query, place, uule?, office, pages, urls}` with no `bucket`. Remove `Spot.rank`, `priority`, `volumeOf`, `volumeOrder`, buckets, the town code in `needsOf` and `checkRoute`, and every use of `phrases.towns`, which no longer exists. Keep `countryCode`, `urlsOf`, `ROUTE_MISMATCH` (offices only) and `PAGE_UNPLACED`.

   Expected counts: Buffalo 33 reads (3 offices x (1 + 10)), 6 `service_limit` entries, 2 `hub_term` entries (`service/flies`, `service/ticks`). National 5 reads. E-commerce 6 reads.
3. Page scripts and raw output (D9).
   - `serp-js.ts`: keep the one shared selection (`#rso a h3`, google hosts dropped, dedupe on full host+path, first 10). Build 4 one-line scripts per kind, for results 1-3, 4-6, 7-9 and 10.
   - Each script returns `{"b":1}` on a CAPTCHA, else `{"r":[["<host><path cut at 200>","<h3 text cut at 90>"], ...]}`. The city script for results 1-3 also returns `"f"`, the footer line, as `CITY_JS` does now. Export them as arrays, for example `CITY_JS: string[]` and `AREA_JS: string[]`.
   - Replace the 80-character `ponytail:` comment: the extension cuts tool output near 1,000-1,300 characters, so each script returns at most 3 results.
   - `nextStep` prints `js1 ...` to `js4 ...` lines in place of `js ...`. Its `do:` line says: one `browser_batch` with the `navigate` item, then 4 `javascript_tool` items (`javascript_exec`) in order, then the save command with the 4 outputs pasted one per line in order.
   - `parseRaw` takes the pasted text. It must be exactly 4 non-empty lines. Each line may be JSON-quoted once, so unwrap one string level as now. Any line `{"b":1}` means `blocked`.
   - Line shape: `RAW_SHAPE = openObject({ r: list(<[link, string] pair>), f: optional(str) })`. Extra keys pass.
   - `f` only on line 1 for city. `f` on an area page is `RAW_INVALID`, as now. Wrong line count or a bad line is `invalid`, which saves `RAW_INVALID`.
   - The page's links are the 4 lines' `r` joined in order, plus titles in the same order. The footer check and `EMPTY` stay.
4. Saved read (D10). `READ_SHAPE` gains `titles: optional(list(str))`, one per result, aligned with `results` (page 1 then page 2). `buildRead` writes it on ok reads. A read without `titles` (the fbb9743a0c fixture) must still parse.
5. Pause (D17). New signature: `export function pauseLeftMs(run: string, pauses: { load: number; office: number }, now: number): number`.
   - Take the newest file by mtime in `reads/` and `pending/`. Its read id is the file name without `.yaml` or `.json`.
   - Its office is the `office` of the current plan entry with that id. No entry means unknown.
   - The next office is the office of the plan's first read with no saved file.
   - Wait = newest mtime + (`office` s if the offices differ or the newest office is unknown, else `load` s) − now, at least 0. No file means 0.
   - `wait-next.ts` passes `{load: google_load_pause_seconds, office: office_pause_seconds}` from `readSettings()`.
6. Current reads and report (D18).
   - `savedReads(run, plan)` reads only `reads/<id>.yaml` for plan ids that exist. It never scans the folder.
   - `ReadsReport` gains `built: string` (ISO time when built). `buildReport` takes it as an argument, so it stays pure.
   - Add a strict `REPORT_SHAPE` and `export const readReport = (run: string): ReadsReport`, which parses `<run>/report.yaml`.
   - `report-reads.ts` builds with `new Date().toISOString()`.
7. Strict keys (D19). `PLAN_SHAPE`, `READ_SHAPE`, `STOP_SHAPE` and `REPORT_SHAPE` (and their nested shapes) use strict `object`. Every refusal throws `CompetitionReadsError` with detail `<file>: <where>: <detail>; rerun competition reads`.
   - Read files keep code `READ_INVALID`.
   - Plan, stop and report files use a code from the union. Add one, for example `PLAN_INVALID`, `STOP_INVALID` or `REPORT_INVALID`, if needed.
   - Stop using `fieldInvalid` for these files. `next-read.ts` on a plan with an unknown key must exit 1 with stderr containing `competition reads`, so it needs `runReadsCli`'s catch.
8. Head-term change (D20). No new code. A changed query gives a new id, which plans as `to-read`. The old file is outside the plan and is never read.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture or recording. Tests are locked after planning. A planned test you think is wrong is a mismatch you return to A with the failing output.
- Do not edit `SKILL.md`, `subroutines/`, `agent.md`, `capture-reads.ts`, the fixture README or `stages.json`. U7 and U8 own them, and they run in parallel.
- Do not touch keyword-research logic beyond `SETTINGS_SHAPE`. Other skills read that library.
- No fallback, broad try/catch or silent default. The only catch stays `parseRaw`'s narrow `SyntaxError` and shape-error catch, which turns bad page output into a saved `RAW_INVALID`.
- Do not read browser profile files, run Google, or launch a skill session. This unit makes no live call.
- Reasons and exceptions, restated: tests and other units' files are locked or owned elsewhere, and the exception is a revised brief from A. Keyword logic is shared, with no exception. Error handling follows the repo rules: only the existing raw-page catch. No live action: the grants cover A's recordings only.

## 6. Ordered steps

1. Install: `bun install --frozen-lockfile --backend=copyfile`.
2. Settings (criterion 6 and 7). Edit `settings.yaml` and `SETTINGS_SHAPE`.
3. Planner (criteria 1, 3, 6). Run `-t "criterion 2"` red, then green.
4. Raw parse, page scripts, titles and `nextStep` (criteria 3, 4, 5).
5. Pause (criterion 2, `-t "criterion 4"`).
6. Current reads, report, `readReport`, `built`, strict keys (criterion 5).
7. Full targeted run and typecheck.

Advisory size: about 8 files, under 40 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:
- `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "criterion (2|4|5|6|10)\)|kig-c9"`
- `bun run skills:typecheck`
- `bun run hooks:typecheck`
- `bun run lint`

## 8. Done-when, evidence and report

All criteria in section 2 hold, with each `check <label>: <exit> <path>` line cited. Commit only your owned paths in one commit, for example `feat: cut competition reads to office home plus capped services`. `settings.yaml` and `keyword-research.ts` are not test files, so no `Test-Change` trailer is needed. Add no co-author line. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
