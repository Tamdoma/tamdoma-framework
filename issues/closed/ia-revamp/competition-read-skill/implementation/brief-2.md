# Brief U2: competition reads scripts

## 1. Goal

Build the deterministic scripts of the new skill `arch-extract-competition-data`. A Haiku session will drive them one step at a time while it reads Google in a browser. The scripts plan the reads, print each next browser step, save each page's raw output, handle the CAPTCHA stop and the targeted resume, and write the report. Plan decisions D5-D13 and notes I2-I4.

## 2. Acceptance criteria

Planned tests (already committed, written by A; you never edit them) in `.claude/hooks/tests/ia-spine.test.ts`, `describe('stage 3: reads')`:
1. `a CAPTCHA keeps saved reads, the report counts skipped reads per page, and the targeted route plans only the missing reads (criterion 3)` must pass.
2. `a city read whose footer names another place is saved failed with no footer text; the read place's footer saves ok (criterion 4)` must pass.
3. The other stage 3 cases need recordings, `SKILL.md` or blueprints from later units. They stay red in your worktree. Read them anyway (criteria 2, 5, 7): they fix the exact file shapes your scripts write. `report-reads.ts` output must be byte-stable across machines because the replay test compares it with a recorded report.

Read the test code first. It is the contract. If a planned test looks wrong, return a mismatch, never edit it.

## 3. Read first

- `.claude/hooks/tests/ia-spine.test.ts` from `const CR_SKILL` to the end (stage 3 tests and their types)
- `.claude/hooks/tests/fixtures/ia-spine/phrases/{buffalo,national}/run/phrases.yaml` (input shape)
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (exports `readSettings`, `slugify`, `cityOf`, `readYamlFile`, `writeAtomic`, `toYaml`, the shape helpers and error class pattern). Copy its CLI and error style from `scripts/build-phrases.ts` and `scripts/merge-office.ts`.
- `.claude/skills/arch-research-keywords/data/settings.yaml` (`service_search_limit_per_office` 50, `town_search_limit_per_office` 25, `language_code` en)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/skills/arch-extract-competition-data/scripts/**`, plus one word in `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (`const USPS_STATES` becomes `export const USPS_STATES`). No prerequisite unit. No shared test resource.

Files:
- `scripts/competition-reads.ts`: library. Schemas (parse once at the boundary, reuse the keyword library's shape helpers), `planReads`, `nextStep`, `parseRaw`, `footerNamesPlace`, `buildRead`, `readSavedRead`, `buildReport`. Every CLI imports from it. Import keyword settings and helpers from `../../arch-research-keywords/scripts/keyword-research`, never a second parser.
- `scripts/serp-js.ts`: `CITY_JS` and `AREA_JS` strings, one line each.
- CLIs (all `util.parseArgs` strict; exit 0 ok, 1 with `<script>: <CODE>: <detail>` on stderr, 2 bad usage, 3 CAPTCHA stop): `plan-reads.ts`, `next-read.ts`, `save-page.ts`, `clear-stop.ts`, `report-reads.ts`.

Read set (D6). Input is phrases.yaml (`area{name, ads_location_code, location_honored}`, `offices[{office, read_place, uule?, services[{service, head_term, volume, unknown_volume, terms}]}]`, `homepage{term, region}`, `towns[{office, town, read_place, uule, term}]`, `pages[{page, queries[1]}]`). One read per distinct `(query, place)`, with `pages` listing every page that needs it, in phrases `pages` order.
- `--kind city`: `home` reads `homepage.term` at the first office's `read_place`. `city/<city>/<service>` reads its query at the office whose `slugify(cityOf(read_place))` is `<city>` (first in file order). `service/<service>` reads its query at the first office's `read_place`. `town/<office>/<town>` reads its query at that town's `read_place`. Office-city baseline: for each office with towns, the town term at the office's `read_place`, needed by that office's town pages (so those town pages are also listed in that read's `pages`). Requires `area.location_honored: true` and a `uule` on every office and town, else exit 1 `ROUTE_MISMATCH`. A city page matching no office exits 1 `PAGE_UNPLACED`.
- `--kind area`: `home` and every `offering/<service>` read at the single office's `read_place`. Requires `location_honored: false` and no `uule` anywhere, else `ROUTE_MISMATCH`.

Buckets and limits (D7). A read at a town `read_place` goes in that town's office `town` bucket. Any other read goes in the `service` bucket of the office owning that place (first office in file order whose `read_place` equals it). Each bucket takes `floor(limit / 2)` reads (2 searches per read): service limit from `service_search_limit_per_office`, town limit from `town_search_limit_per_office`. Order inside a service bucket: reads needed by `home` or a town page first; then by the highest `volume` among that office's `services[]` entries whose `head_term` equals the query (null last); then by id. Town bucket keeps phrases.yaml towns order. Reads past the bucket go to `unread` with `reason: service_limit|town_limit`. Buffalo fixture result: 13 service reads per office, 12 of the 15 Buffalo towns plus 4 and 5, 3 `town_limit` unread, 60 reads in all.

URLs (D8): `https://www.google.com/search?q=<encodeURIComponent(query)>&hl=<language_code>&gl=<country>&pws=0`, then `&uule=<uule>` raw for city reads, then `&start=10` for page 2. `<country>`: ISO alpha-2 of the place's last segment, found by matching `new Intl.DisplayNames(['en'], {type: 'region'})` names over the A-Z two-letter codes. Read id: `<slugify(place)>--<slugify(query)>`.

`reads-plan.yaml` (no timestamps, no absolute paths): `{kind, reads: [{id, query, place, uule? (city only), office, bucket, pages, urls: {p1, p2}}], unread: [{id, query, place, pages, reason}]}`. `reads` in bucket order, offices in file order, service bucket before town bucket. `plan-reads.ts --phrases <f> --kind city|area --run <dir>` creates `<run>/reads/`, writes the plan atomically, never touches `reads/` contents, and prints `planned <n> saved <n> to-read <n> unread <n>`, then one `to-read <id>` line per planned read without `reads/<id>.yaml`, then one `unread <id> <reason>` line each. A pending page alone is not saved.

Page JS (D9, I2, I3). Both are one-line IIFEs returning a compact JSON string:
- `{"b":1}` when `location.pathname` starts with `/sorry`, or `#captcha-form` or an `iframe[src*="recaptcha"]` exists.
- else `{"r":[...]}`: links of `#rso a h3` (`h.closest('a')`), each `hostname + pathname` with a leading `www.` dropped and the pathname cut at 80 characters, google.com hosts dropped, de-duplicated, at most 10. Add a `ponytail:` comment in `serp-js.ts` naming the ceiling: the extension cuts tool output near 1,000-1,300 characters.
- `CITY_JS` adds `"f"`: the first line of `#footcnt` innerText containing ` - `, or `""`. `AREA_JS` reads no footer.

Save (D9, D10). `save-page.ts --run <dir> --read <id> --page 1|2` reads raw on stdin (trim it) and finds the read in `reads-plan.yaml`.
- `{"b":1}`: write `<run>/stop.yaml` `{read, page, at}` (ISO), save nothing for that page, print the `STOP: CAPTCHA at <id> page <n>` line, exit 3.
- Parse with a schema. Unparseable, wrong shape, or an area raw carrying `f`: the read fails `RAW_INVALID`. An empty `r` on page 1: fails `EMPTY`. City read: fails `FOOTER_MISMATCH` unless `footerNamesPlace(f, place)`: the place's first segment and either its state name or that state's USPS code (from `USPS_STATES`) each appear in `f` as whole words, case-insensitive. Page 2's footer is checked the same way.
- A page-1 failure writes the read at once and page 2 is never loaded. Page 1 ok waits in `<run>/pending/<id>.json`. Page 2 builds the read, writes it, removes the pending file.
- Read file `<run>/reads/<id>.yaml` (mkdir as needed, atomic): `id, query, place, uule (city only), kind, location_honored, footer (ok city only), status: ok|failed, failure (failed only), read_at (ISO), pages, results: [{position, page, host, path}]`. Split each entry at its first `/` into host and path (path keeps the `/`). Positions run 1..n over page 1 then page 2. `location_honored` is true only for an ok city read. `footer` is the page-1 `f` text before the first ` - `. A failed read stores no footer text anywhere.
- After saving, print the next step through `nextStep()`.

`nextStep(run)` (D11), printed by `next-read.ts --run <dir>` and by `save-page.ts`: `STOP: CAPTCHA at <id> page <n>` while `stop.yaml` exists; `DONE` when every planned read is saved; else for the first planned read without a saved file (page 2 when its pending file exists, else page 1):
```
read <id> page <n>
url <url>
js <CITY_JS or AREA_JS>
save bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/save-page.ts" --run <run> --read <id> --page <n> <<'RAW'
<paste the javascript_tool output here>
RAW
```
plus one instruction line: use one `browser_batch` with a `navigate` item for the url and a `javascript_tool` item (`action: javascript_exec`) with the js, then run the save command with the output pasted between the RAW lines.

`clear-stop.ts --run <dir>`: moves `stop.yaml` to `<run>/stops/<at with : replaced by ->.yaml` when present; prints `kind: <kind>` from `reads-plan.yaml` and `cleared: <stops path or none>`.

`report-reads.ts --run <dir>` (D13): parses every saved read with the read schema (exit 1 `READ_INVALID` otherwise; missing or empty `reads/` is zero reads) and writes `<run>/report.yaml`: `{kind, planned, ok, failed, skipped, unread, stop (stop.yaml content or null), skipped_pages: {page: count}, unread_pages: {page: count}, reads: [{id, file: reads/<id>.yaml, status, failure?, pages}]}`. `skipped` = planned reads without a saved file. `skipped_pages` counts, per page, the skipped reads it needs; `unread_pages` the same for unread. `reads` lists saved reads in plan order. Stdout: the counts, one `skipped <page>: <n>` line per page, and `stop: <read page> | none`.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture: tests are locked after planning. Exception: none; return a mismatch.
- Do not write `SKILL.md`, subroutines, agent, hook, blueprints or capture tooling: other units own them.
- Do not add a second YAML/settings parser, state table or slug helper: one function shared by writer and checker (lesson 135). Exception: the one-word export above.
- No fallbacks, no broad try/catch, no early return on invalid input. Errors name the code and the offending value.
- Never open, launch or contact a browser, Google or a model.
- Change no interface named here. If one cannot work, return a mismatch with evidence and the smallest correction. Exception: a revised brief from A.

## 6. Ordered steps

1. Install deps in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`.
2. Read section 3.
3. Write `serp-js.ts` and `competition-reads.ts`, then the five CLIs.
4. Run the targeted tests (section 7). Criteria 1-2 green. Fix your code until they pass.
5. Run typecheck and lint (section 7).
6. Commit only your owned paths with message `feat: add competition reads scripts`.

Advisory size: 8 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name u2-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "criterion (3|4)\)"`
- `akrogon run-check --name u2-typecheck -- bun run skills:typecheck`
- `akrogon run-check --name u2-lint -- bunx biome lint .claude/skills/arch-extract-competition-data .claude/skills/arch-research-keywords`

## 8. Done-when, evidence and report

Done when criteria 1-2 pass, typecheck and lint pass, and one commit holds only owned paths. Paste the `check <label>: <exit> <path>` lines and a short excerpt. Command output is kept only through `akrogon run-check`; read logs back with `akrogon log <path>`. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
