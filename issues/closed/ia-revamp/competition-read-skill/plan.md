# Plan: competition-read-skill

Slot A, plan.synthesis, 2026-11-16, second synthesis after the read-scope cut (brief and design revised 2026-11-16).

- Base: `AKROGON_BASE` d35f2003ad (keyword-intent-geo merged). The branch was rebased onto it in this pass (K20). The new head before the test commit is 30508b2f5f.
- The first synthesis (base 69d408c764, tests in 505b2016ae and 692ce4f77c) and its implementation (U1-U5, national and e-commerce recordings, attempts 1-10) are in the branch history and `implementation/report.md`. The decisions below replace that plan. Decisions kept from it keep their numbers.

## Read first

- `brief.md`, `design.md` (this leaf), mainly design "Changes from the read-scope cut" and "Rebase"
- `issues/chart/ia-revamp/forks/read-scope.md` (F1-F13, HP2, HP5), `forks/data-format.md` (FS3, G7)
- `implementation/report.md` (attempts 1-10, the N13 pause, grant counts) and `implementation/cleared-9eaebaae-839f-4da3-a02a-4661dd6e536c.md`
- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` (the planner, step, raw parse, footer, saved read and report), `serp-js.ts`, `save-page.ts`, `wait-next.ts`, `plan-reads.ts`, `report-reads.ts`, `clear-stop.ts`
- `.claude/skills/arch-extract-competition-data/SKILL.md`, `subroutines/{prep/city-reads,prep/area-reads,search/read-google,output/write-report,targeted/resume-reads}.md`
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts:76-96` (`openObject`, strict `object`, `fieldInvalid`), `SETTINGS_SHAPE`, `readPhrases`; `data/settings.yaml` (`read_services_per_office`, `google_load_pause_seconds`)
- `.claude/hooks/tests/fixtures/ia-spine/phrases/{buffalo,national,ecommerce}/run/phrases.yaml` (input shape: `offices[].services` in grouped-volume order, `geo_areas`, `pages`)
- `.claude/hooks/tests/ia-spine.test.ts` stage 3 (from `const CR_SKILL`), `fixtures/ia-spine/README.md` stage 3, `stages.json`, `scripts/capture-reads.ts`
- `.claude/hooks/pretool/pretool-personal-browser.ts`, `.claude/hooks/tests/pretool-personal-browser.test.ts`
- `learnings/LESSONS.md` lines 195 (recorded consumer seed contract) and 206 (capture child reads the replay test)

## Gaps

- G1 (kept): no source names a stable selector for Google's organic results or footer line. The scripts keep the measured `#rso a h3` selection and the `#footcnt` line (HP2, HP5, attempts 3-10).
- G2: HP5 ran 2 chunks of 5. The 4 chunks of 3 with a 200-character path cut were never run live. The worst case is about 900 characters per chunk, under the 1,000-1,300 ceiling. A cut chunk fails `RAW_INVALID` and shows in the report, so it cannot pass silently.

## Notes for review

- N1 (kept from the first plan): `agent.schema.yaml` and `contracts-verify.ts` carry the `claude-haiku-5-5` pin. Already landed.
- N2: `service/flies` has the same query as Buffalo's flies read, but that read is past the cap (`service_limit`). The design rule plans a hub only when its read id equals a planned office read, so `service/flies` is unread `hub_term`, like `service/ticks`, whose query differs. The brief's "otherwise ... `hub_term`" reads the same. The flies read id then appears in two unread entries (`service_limit` with `city/buffalo/flies`, `hub_term` with `service/flies`). Unread entries are keyed by read id and reason.
- N3: the stage 2 test `[kig-c9]` is red on the rebased head because `competition-reads.ts:199-200` still names the two retired search-limit keys. D7 removes them, so U6 turns it green.
- N4 (kept, N7 of the first plan): a failed city read stores no footer text, but the raw page output stays in the committed child transcript. Before committing a recording, A greps it for failed city reads and lists them in `implementation/report.md`.
- N5: the brief says the targeted rerun "is started by the operator". The A seat asks no questions. A CAPTCHA therefore ends the pass `failed` with the action "solve the CAPTCHA in Chrome, then re-prompt implement". The re-prompted pass runs the resume capture (D15). The re-prompt is the operator's start.

## Decisions

D1-D4, D8, D11-D14 and D16 of the first plan are in place on the branch and stay. In short:
- D1 skill frontmatter, D2 routes and subroutines, D3 agent, D4 hook allow branch.
- D8 URLs (`hl`, `gl`, `pws=0`, place-name `uule` for city reads, `&start=10`) and read id `<slug(place)>--<slug(query)>`.
- D11 one step at a time and the CAPTCHA stop file, D12 `clear-stop` then re-plan, D13 report counts, D14 blueprints, D16 Tier 4 text.

Changed and new decisions:

- D5 Settings. Read through `readSettings`: `read_services_per_office` (10), `google_load_pause_seconds` (30), new `office_pause_seconds` (240), `language_code`.
  - `office_pause_seconds` {value 240, source "read-scope F5, operator round 3 '5 mins, tops'"} goes into `data/settings.yaml` and `SETTINGS_SHAPE`.
  - The `google_load_pause_seconds` source loses the two-hour sitting sentence. It cites N13 and the operator's "30 second between searches".
- D6 Read set (F3, F4, F6, F8). Needs come from `phrases.yaml` `pages`, as now (`needsOf`). Per office, in `phrases.yaml` office order, needs are taken in this order:
  1. city kind: `home` (main office only), then the office's `city/<city>` page. Area kind: `home`.
  2. Then the office's first `read_services_per_office` services in `services` order: page `city/<city>/<service>` (city kind) or `offering/<service>` (area kind).

  Needs dedupe by read id in that order. A need joining an earlier read adds its page. So the main office's `home` and `city/<city>` share one read, and national `offering/payroll-processing` shares the `home` read. A service past the cap joins its read id to the unread list with reason `service_limit`. A `service/<slug>` hub joins the planned read with the same id, else it is unread `hub_term` (N2). No town needs, no `town_limit`, no `Spot.rank`, no buckets, no volume order (`priority`, `volumeOf`, `volumeOrder` go). `checkRoute` checks offices only. A page that fits none of these exits `PAGE_UNPLACED`.
- D7 Plan shape. `reads[]` loses `bucket`. `unread[].reason` is `service_limit | hub_term`. Buffalo: 33 reads (3 x (1 + 10)), 66 loads, 6 `service_limit` entries and 2 `hub_term` entries. National: 5 reads. E-commerce: 6 reads.
- D9 Page scripts and raw output (F2, F11, HP5).
  - `serp-js.ts` keeps one shared selection: `#rso a h3`, google hosts dropped, dedupe on full host+path, first 10. It builds 4 one-line scripts per kind for results 1-3, 4-6, 7-9 and 10.
  - Each script returns `{"b":1}` on a CAPTCHA, else `{"r":[["<host><path cut at 200>","<title cut at 90>"], ...]}`. The city script for results 1-3 adds `"f"` (the footer line).
  - The 80-character cut and its comment go. The new comment keeps the 1,000-1,300 output ceiling as the reason for 3 per chunk.
  - Raw output is the 4 lines in order. Each line may be JSON-quoted once. A `{"b":1}` line means blocked. Fewer or more than 4 lines, a line that does not parse, or `f` on an area page is `RAW_INVALID`. Raw lines are parsed with `openObject`, so an extra key passes (FS3).
- D10 Saved read. The D10 fields of the first plan, plus optional `titles: string[]`, one per result, in `results` order (page 1 then page 2). No `office`. A read without `titles` still parses.
- D15 Recordings (driver `capture-reads.ts`, recording tooling, not proof).
  - Cases `national`, `ecommerce`, `buffalo`. `buffalo-rerun` goes. Session deadline stays 2 hours.
  - New `--resume <evidence-root>` for `buffalo` only. It seeds the partial run folder of a stopped attempt (`reads/`, `pending/`, `stop.yaml`, `reads-plan.yaml`) into a fresh consumer and runs the `targeted` route. The resumed child transcript is saved as `transcript-child-2.jsonl` (then `-3`, ...). `meta.json` `google_page_loads` sums all transcripts.
  - Order: `national`, `ecommerce`, then `buffalo`.
- D17 Pause (F5, K10, H8). `pauseLeftMs(run, pauses: {load, office}, now)`.
  - The newest page is the newest file in `reads/` and `pending/`, by mtime. Its read id is the file name.
  - Its office is the `office` of the current plan entry with that id. No entry means an unknown office.
  - The next load's office is the office of the plan's first unsaved read.
  - Wait = newest + `office` seconds when the offices differ or the newest office is unknown, else + `load` seconds, minus now, at least 0. No file means 0.
  - `wait-next.ts` passes both settings. `read-google.md` runs `wait-next.ts` with a 600 s Bash timeout and reruns the same command on a timeout.
- D18 Current reads and report (G7). `savedReads(run, plan)` reads only `reads/<id>.yaml` for the plan's ids. A superseded file is never opened. `REPORT_SHAPE` (strict) adds `built` (ISO time of the report). It is exported with `readReport(run)`. `report-reads.ts` writes through it. IA and the spine read reads through `readReport(run).reads[].file`.
- D19 Strict keys (FS3). `PLAN_SHAPE`, `READ_SHAPE`, `STOP_SHAPE` and `REPORT_SHAPE` use the strict `object`. `RAW_SHAPE` uses `openObject`. Every refusal of those four files is `CompetitionReadsError` with detail `<file>: <where>: <detail>; rerun competition reads`. Read files keep code `READ_INVALID`. `fieldInvalid` from the keyword library is not used for them.
- D20 Head-term change (F2 accept path). No new code. A changed query gives a new read id, so `plan-reads` lists it as `to-read`. The old file stays in `reads/`, outside the plan, so D18 never reads it. `targeted/resume-reads.md` says so.
- D21 Criterion 2's old two-run test and office-town footer check are deleted, reason "read-scope F9/F10". The attempt 3 and 7 evidence stays under `implementation/evidence/`.

## Interfaces

Exit codes as before: 0 ok, 1 `<script>: <CODE>: <detail>`, 2 usage, 3 CAPTCHA stop.

- `plan-reads.ts --phrases <f> --kind city|area --run <dir>`: unchanged CLI. Writes `{kind, reads: [{id, query, place, uule?, office, pages, urls}], unread: [{id, query, place, pages, reason}]}`.
- `next-read.ts --run <dir>` and `wait-next.ts --run <dir>` print the step:

  ```text
  read <id> page <n>
  do: ...
  url <url>
  js1 <script 1-3>
  js2 <script 4-6>
  js3 <script 7-9>
  js4 <script 10>
  save ... <<'RAW'
  ```

  The reader makes one `browser_batch` with `navigate` and the 4 `javascript_tool` items in order, then pastes the 4 outputs, one per line.
- `save-page.ts`: unchanged CLI. It reads the 4-line raw output and saves `titles`.
- `report-reads.ts`: unchanged CLI. `report.yaml` gains `built`.
- Library exports used by the tests: `readReport(run): ReadsReport`, `pauseLeftMs(run, {load, office}, now): number`. The spine imports them at run time.
- `capture-reads.ts --case national|ecommerce|buffalo [--resume <evidence-root>] [--evidence-root <dir>]`.

## Units and waves

Implement config is `subagents`. Wave 1 holds 3 units with disjoint paths and no shared test resource, so the run is delegated.

- Wave 1
  - U6 scripts and settings. Owns `.claude/skills/arch-extract-competition-data/scripts/**`, `.claude/skills/arch-research-keywords/data/settings.yaml` (`office_pause_seconds`, the pause source text) and `SETTINGS_SHAPE` in `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`. Decisions D5-D10, D17-D20. Targeted proof: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "criterion (2|4|5|6|10)"` and `bun run skills:typecheck`. No prerequisite.
  - U7 skill docs. Owns `SKILL.md` (description and the `prep/city-reads` row: no town place), `subroutines/prep/city-reads.md`, `subroutines/search/read-google.md` (4 scripts in one batch, the 600 s wait-next timeout and rerun, titles), `subroutines/targeted/resume-reads.md` (D20, operator solves the CAPTCHA and starts the rerun), `.claude/agents/arch-competition-reader/agent.md` (only if its body names one script per page). Uses the interfaces above. No prerequisite.
  - U8 capture tooling and fixture docs. Owns `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts` (D15), the stage 3 section of `fixtures/ia-spine/README.md` and the stage 3 `provenance` in `stages.json`. Static check only: `--help` and a stubbed launch, no session. No prerequisite.
- After wave 1, A alone, serial (shared resource: the operator's Chrome and Google session): delete the stale `reads/national/` and `reads/ecommerce/` recordings, then capture `national`, `ecommerce` and `buffalo` (D15), each committed with a `Test-Change:` trailer.

Docs affected, one line each:
- `SKILL.md` description and subroutine table (U7)
- `subroutines/prep/city-reads.md`, `search/read-google.md`, `targeted/resume-reads.md` (U7)
- `fixtures/ia-spine/README.md` stage 3 and `stages.json` provenance (U8)
- `data/settings.yaml` sources (U6)
- `.claude/workflow/orchestrator.md` Tier 4: no change (landed, unchanged by the cut)
- blueprints: no change (the phase and routes stay)

## Restart boundaries

- A case is a restart boundary. National and e-commerce restart from empty.
- Buffalo restarts at the read. A run is one office per sitting, with the 240 s office pause between sittings.
- At a CAPTCHA the reader stops, `stop.yaml` is written and saved reads stay. A records the attempt and ends the pass `failed` (N5). After the operator solves the CAPTCHA and re-prompts, A runs `capture-reads.ts --case buffalo --resume <evidence-root>`. It reads only the missing reads. Criterion 3 excludes that boundary.
- A run killed with no `check` line takes the cleared-record rule (`cleared-<run>.md`) before any rerun.
- Rerun triggers for all three recordings (model-facing inputs): `SKILL.md` and subroutines, `agent.md`, the skill scripts (step text, page scripts, plan, save), the keyword settings read keys, the case `phrases.yaml`, the hook, the model pin, claude-in-chrome, Google's result page. The criterion 9 plan equality catches a phrases, settings or planner change. Consumers that replay them: the spine reads stage, ia-skill-revamp (`detection/competitors`, titles), serp-wireframing (S8).

## Criteria, observations and tests

All new cases are in `.claude/hooks/tests/ia-spine.test.ts`, `describe('stage 3: reads')`. Proof command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` (also in `hooks:selftest` under `hooks:verify`). Size: seconds, unless noted.

Red at planning, two kinds:
- Missing behavior, on the rebased head: `akrogon run-check --name plan-red-ia-spine-r2`, exit 1, log `implementation/check-plan-red-ia-spine-r2-1794856889451-1061949.log`. 44 pass, 9 fail.
- Conditions, under temporary violating edits to `competition-reads.ts`, each discarded with `git checkout` before the test commit:
  - Edit A: removes the town crash only (`towns` read as empty, old caps from `read_services_per_office`). The old planner, pause and report logic stays.
  - Edit A+B: adds a 4-line raw parse feeding the old logic. Log `implementation/check-plan-red-conditions-old-logic-2-1794856928775-1064740.log`.
  - Edit C: the old single pause behind the new signature. Log `implementation/check-plan-red-conditions-pause-1794856941356-1065452.log`.
  - Edit D: office boundaries, with an unplanned saved read counted as the same office. Log `implementation/check-plan-red-conditions-unknown-office-1794856955400-1065912.log`.
  - Conditions still marked "at implement end" below are shown red then, with the named edit, and recorded in `implementation/report.md`.

### C1 Hook (criterion 1)
- Unchanged from the first plan. Tests in `pretool-personal-browser.test.ts`. Command `bun test --isolate ./.claude/hooks/tests/pretool-personal-browser.test.ts`.
- The recorded-input case reads `reads/buffalo/session/captures/pretool-browser.json`. It stays red until the D15 Buffalo capture lands, then replays the new recording.
- The first plan's condition red (allow-all edit) stands.

### C2 Read plan (criterion 2)
- Boundary: real `plan-reads.ts` on the committed Buffalo phrases.
- Test `Buffalo read plan: per office one home read, then up to read_services_per_office services ... (criterion 2)`. It checks:
  - the read list (office, place, query) equals one home read, then the first 10 services, per office, in office order (33 reads)
  - each read holds its page
  - only the first read holds `home`, together with `city/buffalo`
  - each `city/<city>` page is in its own office's read
  - no `town/` page, no `bucket` key
  - `service_limit` pages are exactly services 11-12 of each office
  - hubs whose query matches a main office read join it, the rest are `hub_term`, and `service/ticks` is among them
- Product failure caught: reads at the wrong city, office order or cap lost, the home read duplicated, a stray hub read spending loads.
- Conditions:
  - "own city, office order, cap": shown red under Edit A (old volume order and bucket cap). Output: `expect(received).toEqual(expected)`, `- Expected - 37 / + Received + 22` at the read-list check.
  - "home and city share one id": at implement end, edit `home` needs to a separate read id. Expected red at the `home` check.
  - "a differing hub is `hub_term`": at implement end, plan hubs at the main office as new reads. Expected red at the read list (34 reads).
- Red (missing): `TypeError: undefined is not an object (evaluating 'phrases.towns.map')` from `plan-reads.ts`.

### C3 Buffalo recorded run (criterion 3)
- Boundary: one recorded Buffalo run (D15) in the operator's Chrome. Size: about 55 minutes (66 loads at about 43 s plus 2 office pauses of 240 s), plus resumes. The test reads the committed `reads/buffalo/`.
- Test `Buffalo recorded run: every planned read saved ok with pages 1 and 2 ... (criterion 3)`. It checks:
  - `readReport`: `ok` equals planned, `failed` 0, `skipped` 0, `stop` null
  - every read has page 1 and page 2 results, positions 1..n, one non-blank title per result
  - every path is under 200 characters, and at least one is over 80
  - one browser batch per message and one `navigate` per batch, in every child transcript
  - per office boundary: from the previous office's last `read_at` to the first transcript load of the next office's page-1 URL is 240-300 s
  - a boundary with a `stops/` time between is excluded
  - at least one boundary is checked
- Product failure caught: missing pages or titles, cut paths, no office pause, parallel searches.
- Conditions:
  - "no saved path reaches the cut": the recording is the observation. Violation at implement end: keep `slice(0, 80)`. Then the "over 80" check fails on any re-record.
  - "gap at least 240 s": the code path is proven by C4. On the recording, the test checks the gap. A temporary `office_pause_seconds: 30` recording is not made (it would spend loads).
- Red (missing): `ENOENT ... reads/buffalo/run/reads-plan.yaml`.

### C4 Pause rule (criterion 4)
- Boundary: the library's `pauseLeftMs` on real run folders written by `save-page.ts`, with mtimes set by `fs.utimesSync`. The now is injected.
- Test `pause before a load: ... (criterion 4)`, with load 30 and office 240. It checks:
  - empty run: 0
  - same office, newest at now-10 s: 20,000
  - office's last read saved at now-10 s, next read in the second office: 230,000, and 0 at now+300 s
  - pending page 1 of that read at now-5 s: 25,000
  - an unplanned read file at the next read's place, newest at now-10 s: 230,000
- Conditions (each traced to `pauseLeftMs`, where the state lives):
  - "office pause at a new office": Edit C (old single pause). Red: `first load of the next office / Expected: 230000 / Received: 20000`.
  - "unknown office is a boundary, never guessed from place": Edit D. Red: `a saved read with no plan entry has an unknown office / Expected: 230000 / Received: 20000`. Under Edit D, the empty, same-office, boundary and page-2 checks all passed, so the test reaches each assertion.
  - "counted from the newest saved page": every check sets the newest mtime apart from older files. Edit C's 20,000 at the same-office check shows the newest file decides.
- Red (missing): `plan-reads.ts` crash (towns).

### C5 Skipped reads and targeted (criterion 5)
- Boundary: real scripts on a test run folder.
  - The fixture: 4 ok reads, 1 footer-failed read, page 1 of a sixth read, then a 4-line `{"b":1}` page 2.
  - After the CAPTCHA, the main office's fourth-read head term changes in a phrases copy.
- Test `a CAPTCHA keeps saved reads, ... including a read whose head term changed (criterion 5)`. It checks:
  - exit 3 and STOP, and `next-read` prints STOP
  - report counts, with `skipped_pages` equal to the unsaved reads' page counts and `unread_pages` equal to the unread page counts
  - after `clear-stop`, `to-read` equals the unsaved ids, including the blocked read and not the failed one
  - saved files are byte-identical
  - after the head-term change, `to-read` adds only the new id, the old file stays, the report drops the old id, and `skipped` grows by 1
- Conditions:
  - "saved reads stay", "stops searching", "failed reads are not re-read", "pending is not saved": unchanged from the first plan's C3. They passed under Edit A+B (the old code has them). Violation edits at implement end as listed there.
  - "a changed head term is planned as missing": red under Edit A+B (old volume-ordered cap drops it): `expect(toRead(repinned.stdout)).toEqual([...missing, pinned.id].sort())`, `- Expected - 1 / + Received + 1`.
  - "the report ignores the superseded read": C10's red covers it.
- Red (missing): `plan-reads.ts` crash (towns).

### C6 Footer mismatch (criterion 6)
- The first plan's C4 test, on the 4-line raw format and the Buffalo bed bugs head term. Conditions and their violation edits as there, shown at implement end.
- Red (missing): `plan-reads.ts` crash. Under Edit A+B: `save-page` exit 1 on page 1, because the old `RAW_SHAPE` refuses the new lines.

### C7 National and e-commerce (criterion 7)
- Boundary: two recorded runs (D15), about 5 minutes each. The test reads the committed `reads/national/` and `reads/ecommerce/` through `readReport`.
- Test `national and e-commerce reads carry no uule, location_honored false, no browser location and page-1 titles (criterion 7)`. It adds to the first plan's checks: one title per result, at least one page-1 result, and non-blank page-1 titles.
- Conditions: "never the browser's location" (transcript check plus the area-`f` refusal) and "no uule" are unchanged from the first plan.
- Red (missing): `TypeError: (await crLib()).readReport is not a function`. The stale recordings have no titles either.

### C8 Blueprints (criterion 8)
- The first plan's C6 test, renamed. It is green on the branch and stays green, since the phases are unchanged.
- Implement-end check: `bun run contracts:verify`.

### C9 Spine reads stage (criterion 9)
- Tests:
  - `stages.json lists the reads stage as real (criterion 9)`, green
  - `each recorded case: ... apart from its built date (criterion 9)`, for `buffalo`, `national` and `ecommerce`
- Condition "recorded model inputs are current": plan equality. Violation at implement end: change `read_services_per_office` in the settings file. Expected red at `recorded reads plan is current`.
- Red (missing): `ENOENT ... reads/buffalo/run/reads-plan.yaml`.

### C10 Superseded reads and strict keys (criterion 10)
- Boundary: real scripts and `readReport` on test run folders.
- Inputs:
  - `fixtures/ia-spine/reads/fbb9743a0c/united-states--payroll-tax-filing.yaml`, new in the test commit, copied byte for byte from `git show fbb9743a0c:.claude/hooks/tests/fixtures/ia-spine/reads/national/run/reads/united-states--payroll-tax-filing.yaml`
- Test `a superseded read file is ignored ... (criterion 10)`. It checks:
  - with a superseded file that would not parse, `to-read` and `report.reads` ignore it, and `built` is the report time
  - an unknown key is refused naming `competition reads`: in a saved read (`report-reads`, `READ_INVALID`), the plan (`next-read`) and the report (`readReport`)
  - the old read parses through `report-reads`
  - a raw page with an extra key saves ok, with `titles`
- Conditions:
  - "superseded file never read": Edit A+B (old folder scan). Red: `report-reads: READ_INVALID: .../reads/buffalo-new-york-united-states--old-pest-phrase.yaml: version: unknown key; allowed id, ...`.
  - "names competition reads": at implement end, keep `fieldInvalid` for the plan. Expected red: the stderr says `rerun keyword research`.
  - "old read parses": at implement end, make `titles` required. Expected red at the old read.
  - "raw stays open": at implement end, use strict `object` for `RAW_SHAPE`. Expected red at the extra-key save.
- Red (missing): `plan-reads.ts` crash (towns).

### Repo checks at implement end
- `akrogon verify` (checks: `skills:typecheck`, `contracts:verify`, `skills:scan`, `lint`, `hooks:verify`)
- `bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts ./.claude/hooks/tests/browser-hook-registration.test.ts ./.claude/hooks/tests/contracts-verify.test.ts`

## Grants and count lines

Prior use, from `implementation/report.md`:
- `grants[0]` recorded skill test runs: bound 30, count 13. Expected use: 3 (national, ecommerce, buffalo), plus one per Buffalo resume.
- `grants[1]` Google result-page loads: bound 1200 for the leaf, and 22 loads per office per run. Count 183. Expected use: national 10 + ecommerce 12 + Buffalo 66 = 88, so about 271.

Planning made no launch and no load. Before each capture, implement A writes a count line in `implementation/report.md` (grant entry, bound, count so far, unit). After the launch it fills in the outcome, session id, `google_page_loads` and model cost.

A CAPTCHA takes N5. A run past either bound takes the operator-blocker stop.

## Credentials

No variable named in the design. `akrogon status competition-read-skill` prints no `Missing:` line. Human-only prerequisite: the operator's Chrome open, signed in and connected, and the operator present to solve a CAPTCHA by hand. Owner: the operator.

## Commit of tests

The test commit holds:
- `.claude/hooks/tests/ia-spine.test.ts` stage 3 rewritten (`Test-Change:` trailer citing the revised brief criteria 2-10 and read-scope F9/F10)
- `.claude/hooks/tests/fixtures/ia-spine/reads/fbb9743a0c/united-states--payroll-tax-filing.yaml` (new)

`pretool-personal-browser.test.ts` is unchanged. Committed as `967225ec19` (`test: rewrite competition reads stage for the read-scope cut`) on branch `competition-read-skill`, before any product code.

Two trailer-only commits followed, because the move's frozen-file guard asked for them:
- `b35997739b` cites `context-loading-coverage.md`. One row was regenerated in ad17346ebf.
- `ae75c18fbd` cites the new fixture and `capture-reads.ts`, which was added in 10a7480a94.

`akrogon phase competition-read-skill implement --slot A` printed `moved implement`.

## Amendment 2026-11-16: Capture 16 findings (provider-marking PM8-PM10)

Inputs: brief lines 10, 11, 15, 28 and criteria 11-12; design 344, 345, 354; `implementation/report.md` "Capture 16 findings".

- N6 (note for review): the door added criteria 11 and 12 after implement had started, and the operator resumed the leaf at implement. No planned test proved them, and implement writes no unplanned test. A therefore planned them here under the plan.synthesis rules (decision, observation, conditions, tests red and committed before product code). B judges this.

### Decisions

- D22 Checksum (PM8, F1).
  - `serp-js.ts` defines `checksum(text)` once: 32-bit FNV-1a over UTF-16 code units, in base 36. Each page script embeds `checksum.toString()` joined to one line. It builds its line object `o` (`{r}`, or `{r,f}` on city line 1) and returns `JSON.stringify({...o, c: checksum(JSON.stringify(o))})`.
  - The footer script collapses whitespace runs to one space, so the reader's typed spaces match. In Capture 16 the reader typed 65 of 65 footer non-breaking spaces as spaces.
  - `parseRaw` checks for a `{"b":1}` line first, then the line count. It then recomputes the checksum over each line without `c`. A missing or unequal `c` returns `mismatch`.
  - `save-page.ts` refuses a mismatch before any write. It throws `CompetitionReadsError('RAW_INVALID', '<read> page <n>: checksum mismatch; ...')` and exits 1.
  - A wrong line count or a bad shape still saves a failed read with `RAW_INVALID`, as before.
  - `read-google.md` 4.2: on that refusal, run the same save command again with the 4 outputs pasted unchanged.
- D23 Bounded wait (PM9, F2). `competition-reads.ts` exports `waitStep(run, pauses, now): {sleepMs, lines}`.
  - Let step = `nextStep(run)`. If step is not a `read` step, return `{0, [step]}`.
  - Else take left = `pauseLeftMs` and sleepMs = min(left, 100,000).
  - If left > sleepMs, lines are `wait <ceil((left - sleepMs) / 1000)>` and `nextCommand(run)`. Otherwise lines are `[step]`.
  - `wait-next.ts` sleeps `sleepMs`, then prints the lines.
  - `read-google.md` 4.3: run the printed command unchanged with no `timeout`. On `wait`, run the printed `next` command again. D17's 600 s timeout and rerun line goes.
- D24 Final Buffalo capture (PM10, F3). Run `capture-reads.ts --case buffalo` with no `--resume`, from a fresh consumer. A finished run replaces `reads/buffalo/`, so no earlier read is reused. The old-head capture stays in git history at `9432979395`. National and e-commerce stay as recorded.

### Units

One unit, so the run is serial-solo.
- U9: scripts `serp-js.ts`, `competition-reads.ts`, `save-page.ts`, `wait-next.ts`, and doc `subroutines/search/read-google.md`.
- Then the Buffalo capture, which is A alone with the operator's Chrome.

Docs affected:
- `read-google.md` (U9).
- The fixture README stage 3 re-record triggers already cover the skill scripts and subroutines, so no change.

### C11 Checksum refusal (criterion 11)

- Boundary: the 4 scripts that `next-read.ts` prints, run on a stub results page (`vm`), then pasted into the `save-page.ts` CLI.
- Test `a page output that differs from what its page script printed ... (criterion 11)`. It checks:
  - Page 1 with a path changed, the footer dropped, or `c` dropped: exit 1, stderr `RAW_INVALID` and `<read> page 1`, no pending file, no read file.
  - The unchanged page 1, footer non-breaking spaces typed as spaces: exit 0.
  - Page 2 with a path changed: exit 1, `<read> page 2`, no read file, pending kept.
  - The unchanged page 2: an ok read with all 8 paths.
- Conditions, each shown red by a temporary product edit after U9 lands (results in `implementation/report.md`):
  - "refused, nothing saved": Edit E saves a mismatch as a failed read.
  - "footer typed with spaces saves ok": Edit F drops the whitespace collapse.
  - "one field dropped": Edit G hashes only `r`.
  - "checksum dropped": Edit H accepts a line with no `c`.
- Red (missing): `check c11-c12-red-missing-2: 1 .../check-c11-c12-red-missing-2-1794865978951-3330396.log`. The changed path saved with exit 0: `page 1 path changed / Expected: 1 / Received: 0`.

### C12 Bounded wait (criterion 12)

- Boundary: the library's `waitStep` on run folders written by `save-page.ts`, with mtimes set and now injected. `wait-next.ts` is a sleep plus a print over it.
  - One real call over the cap sleeps 100 s, so the spine does not run one. The test injects now, the same way the criterion 4 test does.
- Test `one wait-next call sleeps at most 100 s ... (criterion 12)`. The first office is saved and its last read is at now, so 240 s are left. Each call starts at the previous call's end. It checks:
  - every `sleepMs` is under 120,000
  - each call before the last prints `wait <seconds left>` and the exact command `save-page` printed
  - the last prints `read <next id> page 1` at now+240 s
- Conditions, each shown red by a temporary edit after U9 lands:
  - "under 120 s": Edit I removes the cap.
  - "read step only after the pause": Edit J prints the step after one capped sleep.
- Red (missing): the same log. `rawPage` needs the missing `checksum` export (TypeError). `waitStep` is missing.

### Grants

The Buffalo capture is 1 run of grants[0] (16 used, 30 max) and at most 66 loads of grants[1] (271 used, 1200 max).
