# Plan: audit-plan

Serial-solo run: one unit owns `.claude/skills/test-audit-live-site/` end to end
(one script plus its settings, tests and one `package.json` wiring line), so A
implements it directly, no workers.

## Read-first paths

- `issues/open/live-site-audit/audit-plan/brief.md` (done-criteria 1-5)
- `issues/open/live-site-audit/audit-plan/design.md` (run-folder layout, interfaces, joins)
- `integrations/dataforseo/shared.ts` (`runPaidBatch` field allowlists, duplicate-task refusal, `requireMaxCost`, `requireOutDir`, `setDataforseoRuntimeForTests`, manifest/answer naming)
- `integrations/dataforseo/commands/serp.ts`, `integrations/dataforseo/commands/business-info.ts` (allowed fields; business-info accepts `place_id:<id>` as plain `keyword`)
- `integrations/dataforseo/index.ts`, `integrations/_internal/types.ts` (`IntegrationCommand`, `IntegrationContext` for the in-process command proof)
- `integrations/tests/dataforseo.test.ts` (stub-transport pattern: `setDataforseoRuntimeForTests` + sentinel credentials)
- `integrations/tests/fixtures/dataforseo/locations-us.json` (`tasks[0].result[]` rows: `location_name`, `location_code`, `location_type`)
- `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml` (`offices[].office|read_place|services[].service|head_term|volume`, top-level `homepage.term`)
- `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/manifest-*.json` (`tasks[].task.language_code`)
- `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` (`routes[].route|keyword|services|offices|parent.route`)
- `.claude/hooks/tests/fixtures/ia-spine/buffalo/business/facts/gbp-profiles.yaml` (`offices[].name|place_id`)
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (`runCli` usage/error convention, `readYamlFile`, `writeAtomic`, settings `{value, source}` shape)
- `.claude/skills/arch-research-keywords/data/settings.yaml` (`max_cost_usd_per_call` $1.00 precedent)
- `.claude/workflow/orchestrator/halt.md` ("Missing Business Records": `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` recovery)
- `.claude/workflow/orchestrator.md` §Browser Access (Tier 3 honest plain HTTP client)
- `.claude/skills/test-audit-satellite-network/test/` (skill test-suite layout; `--isolate` runner)
- `package.json` (`test:audit-design-impeccable`, `framework:verify:rest-d`)
- `learnings/LESSONS.md` (bun-test path needs `./` prefix; `Test-Change` trailer single lines; leaf artifacts in the registered checkout's issues tree; `afterAll` not inside throwing `beforeAll`)

## Decisions

- **D1 File layout.** `scripts/plan-audit.ts` one file: types, `planAudit`, `renderSummary`, `import.meta.main` CLI (`runCli`-style usage, exit 2; `AuditPlanError` -> `plan-audit: <CODE>: <detail>` exit 1). `data/settings.yaml` `{value, source}` pairs for `serp_unit_price_usd` (0.002), `serp_max_cost_usd` (1.00), `business_info_unit_price_usd` (0.0054), `business_info_max_cost_usd` (0.10). `test/plan-audit.test.ts` one suite. `package.json` gains `test:audit-live-site` = `bun test --isolate ./.claude/skills/test-audit-live-site/test/`, added to `framework:verify:rest-d` beside `test:audit-design-impeccable`.
- **D2 Run folder.** `<out-root>/<site-slug>/<YYYY-MM-DDTHH-mm-ssZ>/` (backlink `run_id` timestamp form). `site-slug` = URL hostname, lowercase, one leading `www.` stripped, non `[a-z0-9.-]` -> `-`; `--site` without a scheme gets `https://` prepended, unparseable -> `INVALID_SITE_URL`. `now` injectable into `planAudit` for the deterministic rerun halt. Before any directory creation, if `<run>/plan.json` already exists -> `RUN_FOLDER_EXISTS` naming the path.
- **D3 Replaceable fetch seam.** `AuditFetch = (url) => Promise<AuditPageResult>` injected via `planAudit({fetchPage})`; default `fetch` with header `User-Agent: tamdoma-live-site-audit/1.0` (orchestrator Tier 3 honest client), `redirect: 'follow'`, `final_url` from `response.url`, errors captured into the row (`status: null`, `error`). Any non-null body is saved to `pages/<n>.html`; the row records `file` only when saved.
- **D4 Office join and location resolution.** Offices keyed `phrases.yaml offices[].office` == `gbp-profiles.yaml offices[].name`; an office in only one -> `OFFICE_MISMATCH: <office> (missing in <file>)`. Each `read_place` is an exact `location_name` match over every `tasks[].result[]` row of the SERP list; zero codes -> `LOCATION_UNRESOLVED: <read_place>`; more than one distinct `location_code` -> `LOCATION_AMBIGUOUS: <read_place> -> [<codes>]`.
- **D5 language_code (design open question 1).** Distinct union over `<keyword-run>/answers/manifest-*.json` `tasks[].task.language_code`. Zero present values (or no manifests) -> `LANGUAGE_CODE_MISSING` naming `<keyword-run>/answers`; more than one distinct -> `LANGUAGE_AMBIGUOUS: <codes>`. One -> that code on every task row. Halt rather than pick: the criterion requires the recorded value, and picking the newest invents a source.
- **D6 Sitemap (design open question 2).** `<site>/sitemap.xml` fetched through the same `AuditFetch`. `<urlset>` -> `<loc>` pathnames. `<sitemapindex>` -> each child `<loc>` fetched once (one level), child failure -> `SITEMAP_UNAVAILABLE: <child>`. No body or fetch error -> `SITEMAP_UNAVAILABLE: <url>`; unparseable -> `SITEMAP_INVALID`. One level only: deeper indexes are out of scope (readiness proof names no index case).
- **D7 Route rows.** Compare `URL(loc).pathname` against `routes[].route` with one trailing slash removed on both sides, `/` kept. Status `live-and-planned` | `planned-not-live` | `live-not-planned`; every sitemap URL absent from the plan becomes a `live-not-planned` row (route = pathname, keyword `no phrase planned`, office `null`, services `[]`). `office`: route's own `offices[]` first entry's `office`, else the `offices[]` of the route named by `parent.route`, else `null` (scalar `route.office` ignored: `parent.route` reaches the same office and is the contract the design pins). `keyword`: literal `routes[].keyword`; `-` or missing -> `no phrase planned`. `services`: `routes[].services` or `[]`.
- **D8 Task files.** `tasks/serp.json`: one task per distinct `(term, location_code)` over each office's `homepage.term` plus `services[].head_term`, fields `keyword, location_code, language_code, device: 'desktop', depth: 10`. `tasks/business-info.json`: one per office `keyword: 'place_id:<place_id>'`, `location_code`, `language_code`. Dedup inside each office only (each office has its own code, so cross-office pairs never collide); a `head_term` equal to `homepage.term` produces one task.
- **D9 Spend and caps.** Settings read once from `data/settings.yaml` as `{value, source}`. `expected = count x unit_price` computed and compared in integer nanocents (39 x 0.002 in float would misjudge the 39th task); `expected > cap` -> `CAP_EXCEEDED: <command> expected $<spend> over cap $<cap>` before any task file. Printed plan and `plan.json` both carry `task_count`, `expected_spend_usd`, `cap_usd`, `source`.
- **D10 Output order and files.** All checks (input paths, `phrases.yaml`, `page-plan.yaml`, `gbp-profiles.yaml`, office match, location resolution, language, cap, `plan.json`-exists) run before any directory is created. Then `tasks/`, `pages/`, `answers/` are made; sitemap and page fetches run; `inputs.json`, `plan.json`, `tasks/*.json`, `pages/index.json`, `pages/<n>.html` are written. `answers/` stays empty (`requireOutDir` refuses a missing `--out`). `inputs.json` holds the five inputs as given.
- **D11 Error surface.** `AuditPlanError` carries `<CODE>: <detail>`; the CLI prints `plan-audit: <CODE>: <detail>` to stderr, exit 1; usage errors exit 2 (`runCli` convention). No catch-all: unexpected errors propagate.

## Interfaces

- `planAudit(opts): Promise<PlanAuditResult>` with `opts = {site, keywordRun, iaRun, business, serpList, outRoot, fetchPage?, now?}`; `PlanAuditResult = {runDir, plan, serpTasks, businessTasks, fetchList, commands: [{command, task_count, expected_spend_usd, cap_usd, source}]}`.
- `renderSummary(result): string[]` - the printed lines, used by CLI and tests.
- `tasks/serp.json` row: `{keyword, location_code, language_code, device, depth}`; `tasks/business-info.json` row: `{keyword, location_code, language_code}`.
- `plan.json`: `{language_code, offices: [{office, read_place, location_code, place_id, homepage_term}], service_rows: [{office, service, head_term, volume}], routes: [{route, keyword, services, office, status}], pack_tasks: [{term, office, location_code}], fetch_list: string[], commands: {serp: {...}, 'business-info': {...}}}`.
- `pages/index.json`: `[{requested_url, final_url, status, content_type, captured_at, file}]`.
- Audit-blueprint consumes: `bun .claude/skills/test-audit-live-site/scripts/plan-audit.ts --site <url> --keyword-run <dir> --ia-run <dir> --business <dir> --serp-list <file> --out-root <dir>` then `bun run integration dataforseo serp|business-info --input <run>/tasks/<cmd>.json --out <run>/answers --max-cost <cap>`; audit-evidence reads `plan.json`, `pages/index.json`, `pages/*.html`.

## Checklist (waves)

### Wave 1 - test commit (before product code)

- `package.json` - `test:audit-live-site` script + `framework:verify:rest-d` membership (D1)
- `.claude/skills/test-audit-live-site/test/plan-audit.test.ts` - all five criterion suites (D1)

### Wave 2 - product code

- `.claude/skills/test-audit-live-site/scripts/plan-audit.ts` - CLI + `planAudit` + `renderSummary` (D1-D11)
- `.claude/skills/test-audit-live-site/data/settings.yaml` - prices and caps with source lines (D9)

## Criterion proofs

1. **serp.json one desktop depth-10 task per distinct (term, location_code); business-info.json one `place_id:` task per office; both carry manifest language_code; real commands accept them through stub transport** - `plan-audit.test.ts` "task files" suite: assemble a run folder from the Buffalo fixture (`phrases/buffalo/run` + `phrases/buffalo/answers`), stub `fetchPage`, run `planAudit`, derive the expected 39-task set and 3 `place_id:` tasks from the fixture files themselves, compare whole arrays; then call `dataforseo.commands.serp` / `business-info` in process with `setDataforseoRuntimeForTests` stub fetch, sentinel `envValues`, `--input` the written files, assert every call hit `api.dataforseo.com` with the task bodies and results `answered: 39|3`. Command: `bun test --isolate ./.claude/skills/test-audit-live-site/test/`. Size: seconds. Rerun trigger: plan-audit.ts, task shapes, or allowlist changes.
2. **plan.json route rows: literal keyword or `no phrase planned`, services, office via own offices[] -> parent.route -> null, status from one-trailing-slash pathname compare; both asymmetric rows present** - same file "routes" suite: synthetic sitemap covering all 83 fixture routes with `/about/` and `/` trailing-slash variants, minus one planned route, plus one unplanned URL; assert the three statuses, office on a SERVICE-LOCATION route via `parent.route`, `null` on a no-parent route, `no phrase planned` on the five `-` routes, and one slash only stripped (a `//` case keeps its second slash). Same command.
3. **live-and-planned URLs fetched once through one replaceable function; index records requested/final/status/content-type/time/file; 403 and redirect kept** - same file "pages" suite: stub `fetchPage` records init headers; serves a redirect (requested != final) and a 403; assert index rows carry all six fields, every recorded call used `tamdoma-live-site-audit` UA (no browser spoof), `captured_at` parses inside the test window, `file` points at a written `pages/<n>.html` iff body saved, and fetch count equals live-and-planned count exactly once each. Same command.
4. **halts before task files: missing input (MISSING_BUSINESS_DATA for gbp-profiles), unresolved read_place, ambiguous read_place with candidates, office in only one file, existing plan.json, cap exceeded** - same file "halts" suite: one temp case per condition; each asserts the error names the cause and `tasks/` never gains a file. Cap case uses a synthetic 501-service phrases.yaml (501 x $0.002 > $1.00 cap). Ambiguous case uses `Bordentown,New Jersey,United States` from the committed list. `now` fixed for the `plan.json`-exists case. Same command.
5. **printed plan: per-command count, expected spend, cap each with source line, plus fetch list and run path; same values in plan.json; answers/ exists empty** - same file "summary" suite: assert `renderSummary` lines name run path, both command lines with count/spend/cap/source, fetch URLs; assert `plan.json.commands` equal; assert `answers/` directory exists with zero entries. Same command.

## Condition checks (decisions vs done-criteria)

- **C1 - distinct (term, code) dedup (D8)**: violation = task per (term, office) without dedup emits a duplicate when `head_term == homepage.term`. Case: synthetic office whose head_term equals its homepage term asserts count stays one. Red shown by removing the dedup (duplicate fingerprint trips `runPaidBatch` too).
- **C1 - `place_id:` form (D8)**: violation = `cid:` or bare id slips past the allowed field set but fails the contract. Case: task keyword equality assertion.
- **C1 - language propagation (D5/D8)**: violation = tasks omit `language_code`; commands still accept but the criterion's carried value is lost. Case: every task row asserts `language_code === 'en'`.
- **C1 - real boundary (D8)**: violation = wrong field name (e.g. `location` instead of `location_code`) or missing `device`/`depth`. Case: in-process command run; `runPaidBatch` allowlist refusal proves the file shape, task-body assertion proves values.
- **C2 - single-slash strip, root kept (D7)**: violation = strip all slashes turns `/` into `""` and misses the sitemap root; strip none misses `/about/` vs `/about`. Case: sitemap carries `/` and `/about/` variants.
- **C2 - both directions (D7)**: violation = only planned->live lookup emits no `live-not-planned` rows. Case: unplanned sitemap URL asserted.
- **C2 - office resolution order (D7)**: violation = read scalar `route.office` instead of `offices[]`/`parent.route` loses SERVICE-LOCATION offices. Case: `/bed-bugs/buffalo-ny` asserts `buffalo-ny`; `/bed-bugs` asserts `null`.
- **C3 - never dropped (D3)**: violation = filter to 2xx removes the 403/redirect rows. Case: both rows asserted with status and final URL.
- **C3 - honest UA (D3)**: violation = browser UA string. Case: recorded init headers on every stubbed call. Red shown by a Chrome UA temporary edit.
- **C3 - captured_at present (D3)**: violation = omit the field. Case: parse + window assertion.
- **C4 - each halt reachable (D2,D4,D5,D9)**: violation per condition = drop the check; cases assert code, message detail and zero `tasks/` files. Red shown per check by a removed-guard temporary edit for `MISSING_BUSINESS_DATA`, `LOCATION_AMBIGUOUS`, `OFFICE_MISMATCH`, `RUN_FOLDER_EXISTS`, `CAP_EXCEEDED`.
- **C5 - source lines travel (D9)**: violation = print/write numbers without `source`. Case: both summary line and `plan.json.commands.<cmd>.source` equal the settings source text.
- **C5 - answers/ empty (D10)**: violation = pre-create a file or skip the dir. Case: exists + zero entries.
- **C5 - plan.json mirrors print (D9)**: violation = print-only or divergent spend/cap. Case: same object asserted in both surfaces.
- **D6 sitemap index (open question)**: violation = treat index as urlset -> zero rows. Case: synthetic `<sitemapindex>` with one child asserted.
- **D2 rerun halt (D2)**: violation = reuse folder/overwrite plan.json. Case: seeded `plan.json` + fixed `now`.

## Red-at-planning evidence

- `check plan-audit-red1: 1` - suite red with `scripts/plan-audit.ts` absent: `Cannot find module '../scripts/plan-audit'` (log `implementation/check-plan-audit-red1-1795234364235-3548180.log`).
- `check red-dedup: 1` - dedup removed: `a head_term equal to homepage.term still emits one task per (term, location_code)` fails (log `implementation/check-red-dedup-1795234452477-3553501.log`).
- `check red-placeid: 1` - `cid:` form substituted: `business-info.json holds one place_id:<id> task` fails (log `implementation/check-red-placeid-1795234459078-3553878.log`).
- `check red-lang: 1` - `language_code` omitted from serp tasks: task-set and language tests fail (log `implementation/check-red-lang-1795234462340-3554035.log`).
- `check red-slash: 1` - strip-all-slashes (root kept violated): route-status and page-index tests fail (log `implementation/check-red-slash-1795234465311-3554233.log`).
- `check red-office: 1` - `parent.route` fallback removed: office resolution and planned-not-live tests fail (log `implementation/check-red-office-1795234473536-3555517.log`).
- `check red-drop403: 1` - non-200 rows dropped: 403/redirect and error-row tests fail (log `implementation/check-red-drop403-1795234476910-3556117.log`).
- `check red-ua: 1` - Chrome UA string: honest-UA test fails (log `implementation/check-red-ua-1795234480316-3556619.log`).
- `check red-gbp: 1` - `MISSING_BUSINESS_DATA` check removed: missing-records test fails (log `implementation/check-red-gbp-1795234485369-3557384.log`).
- `check red-ambig: 1` - `LOCATION_AMBIGUOUS` check removed: candidates test fails (log `implementation/check-red-ambig-1795234488679-3557810.log`).
- `check red-officemis: 1` - phrases->gbp direction removed: both office-mismatch tests fail (log `implementation/check-red-officemis-1795234500803-3560782.log`).
- `check red-officemis2: 1` - gbp->phrases direction removed: ghost2-ny test fails (log `implementation/check-red-officemis2-1795234508967-3565127.log`).
- `check red-runexists: 1` - `RUN_FOLDER_EXISTS` check removed: seeded plan.json test fails (log `implementation/check-red-runexists-1795234509992-3565221.log`).
- `check red-cap: 1` - `CAP_EXCEEDED` check removed: cap test fails (log `implementation/check-red-cap-1795234522448-3567981.log`).
- `check red-answers: 1` - `answers/` mkdir removed: empty-answers test fails (log `implementation/check-red-answers-1795234523413-3568300.log`).
- `check red-sitemapindex: 1` - index branch disabled: sitemapindex test fails (log `implementation/check-red-sitemapindex-1795234524528-3568662.log`).

Green baseline kept as the criterion proof run: `check plan-audit: 0` - 24 pass, 905+ expect calls, `bun test --isolate ./.claude/skills/test-audit-live-site/test/` (log `implementation/check-plan-audit-1795234528554-3569741.log`). Supporting runs: `check skills-typecheck: 0` (`tsc --noEmit -p tsconfig.skills.json`, log `implementation/check-skills-typecheck-1795234410455-3551343.log`); `check cli-smoke: 1` CLI exit-1 `MISSING_INPUT: /tmp/phrases.yaml` with the `plan-audit: ` prefix (log `implementation/check-cli-smoke-1795234546511-3571339.log`); `check plan-audit-red1` also records the `bun install` fix for a fresh worktree (js-yaml missing before install).

## Open questions

- Design open question "manifests carry more than one distinct language_code": decided as `LANGUAGE_AMBIGUOUS` halt (D5).
- Design open question "sitemap index followed one level": decided yes, one level, synthetic index proof (D6).
- Brief/design conflicts: none found; `homepage.term` is top-level in phrases.yaml (verified in fixture and `build-phrases.ts` schema line ~723) and applies per office as criterion 1 states.

## Affected docs

No agent or human doc is affected: the leaf ships no SKILL.md (`scan-skill-shape.ts` scans only folders holding one, verified 2026-11-21), no README/doc names this script yet, and audit-blueprint owns the skill surface.

## Grants / blockers

None: `grants: []`, `produces: []`, `env_names: []`, no `Missing:` lines in `akrogon status audit-plan`. Page and sitemap fetches are Tier-3 plain GETs on the target site (free), stubbed in tests; the stub transport replaces all DataForSEO calls (no paid call).
