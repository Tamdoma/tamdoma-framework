# Sub-brief U1 — pagespeed integration (page-speed-collect, wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-speed-collect-u1` (detached at the leaf HEAD `06e198e11`; the planned tests and handwritten fixtures are already committed there). Install deps first: `bun install --frozen-lockfile --backend=copyfile`.

## 1. Goal

New integration `integrations/pagespeed/` implementing plan.md decisions D1–D11 + D14: a resumable `pagespeed collect` command calling the PageSpeed Insights API (lab, mobile + desktop) and the Chrome UX Report API (field, URL + origin) for every eligible HTML URL of a bound crawl run, writing `<run>/pagespeed.json` atomically after every slot. Also record the criterion-10 fixture bodies named below.

## 2. Numbered acceptance criteria

1. `bun test ./integrations/tests/pagespeed.test.ts` — all tests pass.
2. `bun integrations/verify.ts` — prints `integrations: ok` (needs `commands/doctor.ts` + `commands/collect.ts` + `index.ts` + `README.md` per declared commands).
3. `bun run validators:verify-secret-env-index` — ok (needs `PAGESPEED_API_KEY=` in `.env.example`).
4. `integrations/tests/fixtures/pagespeed/recorded-*.json` exist, each a verbatim real API body with any `PAGESPEED_API_KEY` occurrence stripped.
5. `git log` — one commit (or a few) on the detached HEAD containing all changed files; no changes to `integrations/tests/pagespeed.test.ts` or `seo-spider-subroutines.test.ts`.

## 3. Read-first list

- `plan.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/seo-crawl-evidence/page-speed-evidence/page-speed-collect/plan.md` (D1–D11, D14, needed interfaces, T-list).
- `design.md` same folder (slot/status table, pagespeed.json shape verbatim, pace and retry numbers, holds).
- `integrations/seo-spider/index.ts`, `commands/pull.ts`, `commands/doctor.ts`, `shared.ts` (`setSeoSpiderRuntimeForTests`, `getSeoSiteArtifactRoot`, `parseRunProvenance` for validator style), `integrations/_internal/{types,registry,config,profiles}.ts`, `integrations/_runner.ts`.
- `integrations/tests/pagespeed.test.ts` (the contract: fixture names, slot shapes, status strings, count shapes, error regexes).
- `integrations/tests/formspark-client.test.ts` (real `Response` fakes), `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (create/edit only these): `integrations/pagespeed/index.ts`, `integrations/pagespeed/config.yaml`, `integrations/pagespeed/README.md`, `integrations/pagespeed/shared.ts`, `integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/commands/doctor.ts`, `integrations/tests/fixtures/pagespeed/recorded-*.json`, `.env.example`.

- `config.yaml`: `integration: pagespeed`, `status: active`, `profiles.local.credentials.api_key_env: PAGESPEED_API_KEY`, `env_file: .env`, `commands: [doctor, collect]` (registry requires `doctor`).
- `index.ts`: `IntegrationModule` with `commands: {doctor, collect}`, `writeCommands: []`.
- `collect`: `ctx.args.site` + `ctx.args.run` required non-empty strings → run dir `path.join(getSeoSiteArtifactRoot(site), 'crawls', run)`; throws naming missing paths. `ctx.apiKey === null` → throw naming `PAGESPEED_API_KEY` (not the value).
- Eligibility: RFC-4180 CSV parse of `raw/internal_all.csv` (BOM strip, quoted fields) → `Content Type` starts `text/html` AND `Status Code` === `200`; missing `Address`/`Content Type`/`Status Code` column throws naming the file.
- Slot model/statuses/counts/processed/full_lab_coverage exactly per design.md `pagespeed.json` shape and plan D5. Statuses: `pending`, `measured`, `page_error`, `quota_exhausted`, `api_error`, `no_data`. Retried-class = `pending|quota_exhausted|api_error`. On start, merge: read existing `pagespeed.json` via `parsePagespeedFile` (parse failure = hold naming writer/reader mismatch), add `pending` slots for any URL/origin not present.
- PSI call: `GET https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=<url>&strategy=<mobile|desktop>&category=performance&key=<key>`, at most 4 in flight. Keep `categories.performance.score`, audits largest-contentful-paint/cumulative-layout-shift/total-blocking-time/first-contentful-paint/speed-index (numericValue+unit), `lighthouseVersion`, `fetchTime`, `runWarnings`, top-5 opportunity audits by `metricSavings.LCP` desc (id + savings). 200 → `measured` (warnings kept); 400 with `errors[].domain === 'lighthouse'` → `page_error` (message kept); 200 failing schema → hold.
- CrUX call: `POST https://chromeuxreport.googleapis.com/v1/records:queryRecord?key=<key>` body `{"url": <u>, "formFactor": "PHONE"|"DESKTOP"}` per URL, and `{"origin": <o>}` per distinct eligible origin per form factor, serial, ≤2 calls/sec. 404 `NOT_FOUND` → `no_data`; 200 → `measured` (p75 of largest_contentful_paint/interaction_to_next_paint/cumulative_layout_shift — CLS p75 string→number — histogram shares, collectionPeriod).
- Retries: network error/5xx/429 → up to 3 retries at waits 10 s, 30 s, 60 s with a warning each (URL + status only). After exhaustion: 429 → that API's remaining retried-class slots `quota_exhausted` (other API unaffected); else `api_error` `{status, reason, status_code}` with request URL, key stripped.
- Holds (throw, non-zero, never mark processed): `API_KEY_INVALID`, `SERVICE_DISABLED`, `PERMISSION_DENIED` (read `details[].reason` then `status`), schema-failing 200, API ending run with zero measured and all attempted slots `api_error` with identical status+reason. `page_error` never holds.
- `setPagespeedRuntimeForTests(runtime: {fetch?: typeof fetch, sleep?: (ms: number)=>Promise<void>, now?: ()=>Date} | null)` in shared.ts; production defaults real `fetch`, `Bun.sleep`, `new Date()`.
- `redact(text, apiKey)`: strips the key value and `key=...` query param; applied to every logged/stored error and result field.
- `parsePagespeedFile(json): PagespeedFile` exported; validates status enum, measured slots carry score/metrics (lab) or metrics/collection_period (field); error text contains `pagespeed`.
- `doctor`: reports `PAGESPEED_API_KEY` presence via `ctx.apiKey`/`ctx.missingCredentialEnv` without live calls; output names the env var, never the value.
- `.env.example`: append a `--- PageSpeed integration ---` section with one line `PAGESPEED_API_KEY=`.
- Writes `pagespeed.json` atomically (temp sibling + rename) after every slot.

## 5. Do-not, reasons and exceptions

- Do not edit `integrations/tests/pagespeed.test.ts`, `seo-spider-subroutines.test.ts`, or any file outside the owned list — tests are A's contract; a red or wrong planned test is a mismatch, not a test edit. Exception: a revised brief from A.
- Do not touch `.env` or read the key for the record; the recording script consumes it only inside `bun --env-file=<holder file>` and prints only results. The holder is the MAIN repo checkout `/home/ivan/Work/infra/tamdoma/framework/.env` — your worktree has no `.env`; pass `--env-file=/home/ivan/Work/infra/tamdoma/framework/.env`. Exception: none.
- Do not add a dependency, a doctor live probe, or Screaming Frog changes. Exception: a revised brief.
- Do not run the crawl or a real `collect` against mdconsultingny.com — that is unit U3/A. Exception: none.
- Do not change exported names the test imports: `parsePagespeedFile`, `setPagespeedRuntimeForTests`, module default, `collect`, `doctor`. Exception: mismatch back to A.
- Do not `git push`, create branches, or commit outside the owned list. Exception: none.

Reasons restated: tests are A's proof contract; the key is grant-bound to read-only Google calls; worker scope is U1 only.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Recording (scratch script at `integrations/tests/fixtures/pagespeed/.record.ts`, run `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>`, then delete it — do not commit it): call PSI `runPagespeed` for `https://mdconsultingny.com/` `strategy=mobile` and `desktop` saving `recorded-psi-200.json` (use mobile), for `https://mdconsultingny.com/no-such-page-20261013` mobile saving `recorded-psi-404-warning.json` (200 with runWarnings expected), and for `https://nonexistent-host-20261013.invalid/` mobile saving `recorded-psi-lighthouse-error.json` (400, lighthouse domain expected); call CrUX `queryRecord` for `{"url":"https://www.google.com/","formFactor":"DESKTOP"}` saving `recorded-crux-200.json`, for `{"url":"https://web.dev/no-such-page-20261013","formFactor":"PHONE"}` saving `recorded-crux-404.json` (404 expected); call both APIs once with literal key `INVALID_PROOF_KEY` saving `recorded-invalid-key-psi.json` and `recorded-invalid-key-crux.json` (400 `API_KEY_INVALID` expected). Each file: verbatim response body, status written as the file content (bodies only, same as tests feed `Response`). After each save `grep -c` for the real key value read from env inside the same script and fail loudly if found. Also write `recorded-crux-origin-200.json` from `{"origin":"https://www.google.com","formFactor":"PHONE"}`.
3. Write `config.yaml`, `index.ts`, `commands/doctor.ts`, `commands/collect.ts`, `shared.ts`, `README.md`, `.env.example` section.
4. Run the targeted commands until green.
5. Commit on the detached HEAD with message `feat(pagespeed): collect command, PSI+CrUX clients, resumable pagespeed.json` and return the commit ID.

Advisory size: ~8 files, ≤45 turns.

## 7. Commands

- `bun test ./integrations/tests/pagespeed.test.ts`
- `bun integrations/verify.ts`
- `bun run validators:verify-secret-env-index`
- `bunx biome lint integrations/pagespeed` (warnings allowed; errors must be fixed)

No other test command; do not run test:changed or hooks suites.

## 8. Done-when, evidence and report

All criteria in section 2 met; `bun test ./integrations/tests/pagespeed.test.ts` passes fully; commit ID returned. Report fills:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
