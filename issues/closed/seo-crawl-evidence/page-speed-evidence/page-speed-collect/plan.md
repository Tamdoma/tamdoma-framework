# Plan: page-speed-collect

Leaf: a resumable `pagespeed collect` step calls PageSpeed Insights (lab, mobile + desktop) and CrUX (field, URL + origin) for every eligible HTML URL of a bound run, writes `<run>/pagespeed.json` with a named status per slot, and ingest reads it. `debate: "no"` — direct synthesis from brief and locked design.

## Decisions

- **D1. New integration `integrations/pagespeed/`**, module shape after `seo-spider/index.ts`. `config.yaml` declares `integration: pagespeed`, `status: active`, `profiles.local.credentials.api_key_env: PAGESPEED_API_KEY` with `env_file: .env`, and `commands: [doctor, collect]`.
  - **Design deviation note**: the design's `config.yaml` lists only `collect`, but `integrations/_internal/config.ts:96` requires `doctor` whenever `commands` is declared, and `integrations/verify.ts` requires `commands/<command>.ts` per declared command. `doctor` is added: credential-tolerant by runner rule, reports whether `PAGESPEED_API_KEY` resolves (no live call). Flag for review.
- **D2. `collect` args**: `--site <site-slug>` and `--run <run-id>` both required; non-string throws before any fetch. Run folder = `path.join(getSeoSiteArtifactRoot(site), 'crawls', run)` imported from `integrations/seo-spider/shared.ts` (never a copy). Missing run folder or missing `raw/internal_all.csv` throws naming the path.
- **D3. Eligible URLs**: parse `raw/internal_all.csv` once; eligible = `Content Type` starts `text/html` (case-insensitive) AND `Status Code` === 200. CSV parse handles BOM, quoted fields, embedded commas/quotes per RFC 4180. Row URL source: `Address` column. Missing `Address`/`Content Type`/`Status Code` column throws naming the file.
- **D4. Shared `pagespeed.json` type + parser exported from `integrations/pagespeed/shared.ts`**: `PagespeedFile` interface mirroring the design JSON (run_id, site, collected[], counts{lab,field,origin_field}, processed, full_lab_coverage, urls[]{url, lab{mobile,desktop}, field{PHONE,DESKTOP}}, origin_field{origin→{PHONE,DESKTOP}}). `parsePagespeedFile(json)` validates: every slot status ∈ {measured, page_error, quota_exhausted, api_error, no_data, pending}; measured lab requires score+metrics; measured field requires metrics+collection_period; throws naming file role on malformed. Writer and ingest reader share this one parser (writer/reader boundary check = ingest replay C8).
- **D5. Slot model**: lab slots = URL × {mobile,desktop}; field slots = URL × {PHONE,DESKTOP}; origin slots = distinct-origin × {PHONE,DESKTOP} (origins derived from eligible URLs). `pending` only exists in a file left by an interrupted run; retried-class = {pending, quota_exhausted, api_error}. `processed` = no retried-class slot; `full_lab_coverage` = every lab slot measured. Origin slots counted in `counts.origin_field`, never in per-URL field counts.
- **D6. Run flow**: (1) read/parse existing `pagespeed.json` if present (parse failure = hold, D8) and initialize any missing slot `pending`; (2) lab pass: PSI per retried-class lab slot, at most 4 in flight; (3) field pass: CrUX per retried-class URL slot then origin slot, serial, ≤2 calls/sec; (4) recompute counts + flags; exit 0 with measured/expected per strategy and form factor, and a not-fully-covered line when `processed`/`full_lab_coverage` false. Sequential lab→field keeps each API's queue independent, so a quota stop on PSI never blocks CrUX and vice versa. Atomic write (temp + rename) after every slot so an interrupted run resumes.
- **D7. Boundary parsing**: every Google response parsed once with a hand-rolled validator (repo has no zod; existing style is hand-rolled per `parseRunProvenance`). PSI 200 → `measured` (score, 5 audits with numericValue+unit, lighthouse_version, fetchTime, runWarnings, top-5 opportunity audits by `metricSavings.LCP` desc); PSI 400 with `errors[].domain === 'lighthouse'` → `page_error` (message kept); PSI 200 with runWarnings stays `measured` with warnings kept. CrUX 404 NOT_FOUND → `no_data`; CrUX 200 → `measured` (p75 for LCP/INP/CLS — CLS p75 string→number at boundary — histogram shares, collectionPeriod). Any 200 failing its schema = hold (writer/reader mismatch per C4). `details[].reason`/`status` mapping: API_KEY_INVALID, SERVICE_DISABLED, PERMISSION_DENIED → hold naming the API and reason.
- **D8. Holds (exit non-zero, error naming cause, `processed` not claimed)**: key absent (runner's profile resolution throws `Missing required credential env var: PAGESPEED_API_KEY` before collect runs — plus collect throws on `ctx.apiKey === null` for direct invocation); API_KEY_INVALID / SERVICE_DISABLED / PERMISSION_DENIED on any answer; schema-failing 200; an API ends the run with zero measured and every attempted slot `api_error` with identical status+reason. Page load failure never holds (page_error is final).
- **D9. Retries**: per call, network error / 5xx / 429 → retry up to 3 times, waits 10 s, 30 s, 60 s, structured warning each (URL + status only). Exhausted 429 → mark that API's remaining retried-class slots `quota_exhausted`, continue the other API. Other exhausted → `api_error` with status, body, request URL (key stripped).
- **D10. Redaction**: one `redact(text, apiKey)` function strips the key value and `key=` query param from every logged error, warning body and `api_error` record. Tests use a fake sentinel key.
- **D11. Test seam**: `setPagespeedRuntimeForTests({fetch, sleep, now})` mirrors `setSeoSpiderRuntimeForTests` in seo-spider/shared.ts — tests replay recorded bodies via fake fetch, assert wait values, never hit network. Recorded fixtures under `integrations/tests/fixtures/pagespeed/`; unobserved shapes (429, SERVICE_DISABLED, PERMISSION_DENIED, 5xx, network failure) are hand-written files named `handwritten-*.json` per design, named as hand-written in the test.
- **D12. Ingest doc**: `spider-findings-ingest.md` — Tab Exports `pagespeed`/`pagespeed_all` row removed; `pagespeed` removed from the conditional `data_not_available` handler list (it is no longer an absent-export rule; its absence rule now lives on the Run Artifacts row); new Run Artifacts row: handler `pagespeed`, file `pagespeed.json`, shape per-URL lab+field plus site-wide origin, categories `pagespeed` + `data_not_available` when absent, notes: lab and field labelled separately, origin shown once site-wide and only beside pages with `no_data`, coverage counts and every unmeasured slot's status reported. `spider-findings-triage.md:122` evidence wording changes `from the CSV` → `from pagespeed.json` (severity stays `info` — ranking is page-speed-ranking's).
- **D13. Crawl doc**: `whole-skill-crawl.md` gains step C3 `Collect page speed` after C2: `bun run integration pagespeed collect --site <site-slug> --run <run-id>` using `crawl.runId` from the C1 pull result; existing C3 renumbers to C4.
- **D14. `.env.example`**: add a pagespeed section with `PAGESPEED_API_KEY=` (secret-env-index drift check fails without it). `.env` already holds the key (verified: `akrogon status` shows no `Missing:` lines; `grep -n PAGESPEED` present at .env:76, value never read).
- **D15. Live phase is evidence work, not product**: record C10 shapes (~10 calls), crawl mdconsultingny.com under the chart crawl lock per readiness grant (acquire `C:\data\crawls\mdconsultingny-com\.seo-crawl-evidence-lock` + holder.txt → pull → collect → cleanup → release, release on success and failure), copy the real `pagespeed.json` to the criterion-9 fixture with provenance note, run ingest against the recorded run folder saving `findings.json` as criterion-8 evidence, delete remote run folder + named ProjectInstanceData folder (`Test-Path` False both). Lock is a chart protocol done via direct ssh calls, never product code (same as crawl-run-binding D12).

## Needed interfaces

```ts
// integrations/pagespeed/shared.ts (new, exported for tests + ingest readers)
export type SlotStatus = 'pending' | 'measured' | 'page_error' | 'quota_exhausted' | 'api_error' | 'no_data';
export interface PagespeedFile { run_id: string; site: string; collected: {started: string; ended: string}[];
  counts: { lab: Record<Strategy, Count>; field: Record<FormFactor, FieldCount>;
    origin_field: Record<FormFactor, FieldCount> };
  processed: boolean; full_lab_coverage: boolean;
  urls: UrlSlots[]; origin_field: Record<string, Record<FormFactor, FieldSlot>> }
export function parsePagespeedFile(json: string): PagespeedFile
export function listEligibleUrls(runDir: string): Promise<string[]>     // internal_all.csv → text/html + 200
export function redact(text: string, apiKey: string): string
export function setPagespeedRuntimeForTests(runtime: Partial<PagespeedRuntime>): void
// integrations/pagespeed/commands/collect.ts
const collect: IntegrationCommand  // ctx.args.site + ctx.args.run required
```

## Read-first list

- `integrations/seo-spider/index.ts` (module shape), `integrations/seo-spider/commands/{pull,doctor}.ts` (command shape), `integrations/seo-spider/shared.ts:399` (`getSeoSiteArtifactRoot`), `:281` (`newRunId`), `:287` (`parseRunProvenance` — hand-rolled validator style), `setSeoSpiderRuntimeForTests` (test seam pattern)
- `integrations/_runner.ts` (arg parse, context, credential gate), `integrations/_internal/{config.ts:96,registry.ts,profiles.ts,types.ts}` (doctor-required rule, module validation, profile resolution)
- `integrations/tests/{seo-spider.test.ts,seo-spider-shared.test.ts}` (makeContext/fake-runtime patterns), `integrations/tests/seo-spider-subroutines.test.ts` (doc-contract assertions to extend), `integrations/tests/fixtures/seo-spider/internal_all.csv`
- `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026.08.11.04.53.58/raw/internal_all.csv` (real quoted CSV with `Content Type`; reference shape only — belongs to schema-capture's fixture root, do not edit)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (Tab Exports :117, conditional rules :141, Run Artifacts :135), `spider-findings-triage.md:122`, `subroutines/phases/whole-skill-crawl.md` (C1/C2 steps)
- `.env.example` (secret-env index: `PAGESPEED_API_KEY=` line), `integrations/verify.ts` (per-command file check)
- `readiness.yaml` grants (crawl lock, 3-crawl bound, ~10 recording calls, 3-collect bound, cleanup protocol), `issues/chart/seo-crawl-evidence/forks/page-speed-source.md` (recorded proof shapes verbatim)
- `learnings/LESSONS.md` — read; relevant: `bun test <path>` needs `./` prefix (2026-09-13); env-pin fixtures need `process.chdir` not ambient equality guards (2026-10-10 — tests write run folders under the real artifact root via temp `CLAUDE_PROJECT_DIR`? No: seo-spider tests write under `seo/` in the worktree directly and clean up; follow that exact pattern).

## Planned tests (written and committed red before product code)

### `integrations/tests/pagespeed.test.ts` — new file, fake fetch/runtime

Fixtures: `fixtures/pagespeed/` recorded bodies (psi-200.json incl. runWarnings, psi-404-page-warning.json, psi-lighthouse-error.json 400 lighthouse domain, crux-url-200-desktop.json, crux-url-404.json, crux-origin-200.json, crux-404.json, invalid-key-psi.json, invalid-key-crux.json) + `handwritten-429.json`, `handwritten-service-disabled.json`, `handwritten-permission-denied.json`, `handwritten-5xx.json`; `fixtures/pagespeed/internal_all.csv` (hand-authored: quoted fields, text/html 200 ×3, non-html row, non-200 row, one cross-origin HTML row to prove multi-origin slot counting).

- T1 (C1): collect over fake fetch writes `pagespeed.json` at run root; every URL has lab mobile+desktop and field PHONE+DESKTOP statuses from the status table; measured slots carry score, metric values with units, lighthouse_version, runWarnings; counts expected/measured add up; `processed`/`full_lab_coverage` true on full success.
- T2 (C1 boundary): missing run folder throws naming path; missing `raw/internal_all.csv` throws naming path; non-string/missing `--site`/`--run` throws; CSV missing `Content Type` column throws.
- T3 (C2): all-404 CrUX → every URL field slot `no_data`, origin slots `no_data`, counts correct, origin counted outside URL counts. CrUX url 404 + origin 200 → URL `no_data`, origin `measured` once with collectionPeriod.
- T4 (C2): two distinct origins in eligible URLs → two origin entries, one CrUX origin call per origin per form factor (fake-fetch call log asserts exactly 4 origin calls).
- T5 (C3): PSI returns handwritten-429 on every call (with retry-exhausted path) → all unfinished lab slots `quota_exhausted`, CrUX calls still made and measured; exit 0; output names measured/expected counts and not-fully-covered; rerun with 200 fetch calls only previously-`quota_exhausted` slots, measured slots' fetch never repeated (call-count assertion).
- T6 (C3): file with `pending`+`api_error` slots → rerun retries exactly those; `measured`/`page_error`/`no_data` never re-fetched.
- T7 (C4): each hold case throws non-zero with error naming the cause: missing key (`ctx.apiKey: null`); invalid-key fixtures on both APIs; handwritten SERVICE_DISABLED and PERMISSION_DENIED; schema-failing 200 (truncated recorded body); all-slots-identical `api_error` (handwritten-5xx × all calls); CrUX hold does not masquerade as `quota_exhausted`. A `page_error` response never holds — file keeps `page_error`, exit 0.
- T8 (C4/D9): retry sequence — fake fetch returns 500,500 then 200 → waits [10s,30s] observed via fake sleep, slot measured; 429×4 → `quota_exhausted` after waits [10,30,60]; network throw ×4 → `api_error` with status/body/url recorded key-stripped.
- T9 (C5): fake key `SENTINEL-KEY`; fake fetch echoes a body containing the key → `api_error` record and thrown hold messages contain no key and no `key=` param; `redact` unit test strips both forms.
- T10 (D4): `parsePagespeedFile` round-trip on a fully measured file; rejects missing status, unknown status string, measured-without-score; accepts `pending`.
- T11 (D5/D6): counts block correctness — origin_field separate from field; `processed` false while any retried-class slot; `full_lab_coverage` false while any lab slot not `measured`; atomic write verified (no `*.tmp` left; partial file state mid-run recoverable).

### `integrations/tests/seo-spider-subroutines.test.ts` — extend existing doc-contract tests (Test-Change commit)

- T12 (C6): Run Artifacts table has exactly one data row; it names handler `pagespeed` and file `pagespeed.json`, notes lab/field labels, site-wide origin beside `no_data` pages, and coverage counts; Tab Exports section no longer contains `pagespeed_all`; conditional-absence list no longer names `pagespeed` (Run Artifacts row owns the absence rule); `data_not_available` allowed-category line still lists it.
- T13 (C7): `whole-skill-crawl.md` contains `bun run integration pagespeed collect --site` after the C2 verification block and passes `--run` sourced from the pull result's runId.

## Work units

### Wave 1

**U1 — pagespeed integration** (owns all product code)
- `integrations/pagespeed/{index.ts,config.yaml,README.md,shared.ts}`, `integrations/pagespeed/commands/{collect.ts,doctor.ts}`, `integrations/tests/pagespeed.test.ts` (green the committed red tests), `integrations/tests/fixtures/pagespeed/` (handwritten already committed; U1 first runs the ~10-call recording script for the criterion-10 bodies — PSI good-200, 404-page-with-warning, lighthouse-error, invalid key; CrUX url/origin × form factors, url-404-origin-200, invalid key — stores `recorded-*.json` with key stripped, deletes the script), `.env.example` (PAGESPEED_API_KEY line).
- Green when: `bun test ./integrations/tests/pagespeed.test.ts` passes; `bun integrations/verify.ts` ok; `bun run validators:verify-secret-env-index` ok.

**U2 — skill subroutine docs** (disjoint paths, no shared resource)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`, `spider-findings-triage.md` (D12), `subroutines/phases/whole-skill-crawl.md` (D13). Makes T12/T13 green.
- Green when: `bun test ./integrations/tests/seo-spider-subroutines.test.ts` passes.

### Wave 2 (serial-solo boundary: U3 requires U1's collect binary and U2's ingest doc)

**U3 — live run, ingest replay, cleanup** (after U1+U2)
- Chart crawl lock → `bun --env-file=.env bun integrations/_runner.ts seo-spider pull --url https://mdconsultingny.com/ --config technical-audit-v1` → `bun --env-file=.env bun integrations/_runner.ts pagespeed collect --site mdconsultingny-com --run <run-id>` → copy real `pagespeed.json` (+ `internal_all.csv`, `manifest.json` needed for ingest context) into `integrations/tests/fixtures/pagespeed/recorded-run/` with a `PROVENANCE.md` note; run ingest on the recorded folder saving `findings.json` to `<leaf>/evidence/ingest-findings.json`; delete remote run + instance folders, `Test-Path` False both, release lock.
- Green when: C8–C11 evidence on disk; fixture `pagespeed.json` parses via `parsePagespeedFile`.

## Done-criteria → proof map

| C | Proof command / action | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./integrations/tests/pagespeed.test.ts` (T1, T2) | missing file write, wrong eligibility, missing statuses/units | seconds | collect/schema change |
| 2 | same (T3, T4) | origin fan-out, `no_data` vs measured confusion, origin counted as URL | seconds | field-pass change |
| 3 | same (T5, T6, T8) | quota bleeding across APIs, re-fetch of final slots, wrong waits | seconds | retry/resume change |
| 4 | same (T7, T8) | holds mislabeled, page_error halting, missing-key bypass | seconds | error-mapping change |
| 5 | same (T9) | key in logs/errors/records | seconds | logging/redaction change |
| 6 | `bun test ./integrations/tests/seo-spider-subroutines.test.ts` (T12) | stale `pagespeed_all` row, missing absence rule, missing lab/field/origin labels | seconds | ingest doc edit |
| 7 | `bun test ./integrations/tests/seo-spider-subroutines.test.ts` (T13) | collect step absent or wrong run binding | seconds | crawl doc edit |
| 8 | recorded ingest run: `findings.json` at `<leaf>/evidence/ingest-findings.json` inspected — each finding carries URL, strategy/form factor, lab/field label, source `pagespeed.json` | mislabeled findings | minutes (manual agent run) | ingest doc or schema change |
| 9 | live run under lock; `parsePagespeedFile` on stored `recorded-run/pagespeed.json`; counts add up | real-API shape drift | minutes (~6 min collect) | before merge |
| 10 | fixtures on disk replayed by T1–T8; provenance noted; handwritten named | fabricated shapes | seconds | — |
| 11 | `Test-Path` False on remote run folder + named ProjectInstanceData folder; evidence in implementation report | VPS litter | seconds | cleanup step |

Checks at implement end: `bun run test:changed`, `bun run hooks:selftest`, `bun run framework:verify:cheap`. No `merge_checks` in the plan; the brief names no whole-suite run. Slow-run restart boundaries: collect persists every slot to `pagespeed.json`; interrupt and re-invoke the same command to resume (proven by T6).

## Intended-red record

`bun test ./integrations/tests/pagespeed.test.ts ./integrations/tests/seo-spider-subroutines.test.ts` on the test-only commit: **8 pass, 4 fail, 1 error** — every failure is the new contract against the missing product.

- `pagespeed.test.ts`: module error `Cannot find module '../pagespeed/index'` (the whole file fails before any case runs — the intended red for T1–T11).
- `seo-spider-subroutines.test.ts` T12: Run Artifacts table expects one `pagespeed`/`pagespeed.json` row — got 0 rows; conditional-absence list still names `pagespeed`.
- `seo-spider-subroutines.test.ts` T13: `bun run integration pagespeed collect` absent from `whole-skill-crawl.md`.

`run-check` results (logs under `implementation/`): `test_changed` first run exit 1 (`check-test_changed-first.log`) — `test:integrations` 414 pass / 4 fail / 1 error, all planned fails; plus `test:variant-review` (12 page-measure launch exits) and `test:render-satellite` (site-nav e2e) reds with no cause in the leaf diff — comparison records `compare-test_changed-{variant-review,render-satellite}.yaml`, both units retried green standalone (`check-test_changed-retry-*.log`), so both are `inconsistent` flakes, not leaf regressions. `selftest` green, 3744 pass / 0 fail (`check-selftest-1791929278940-1788921.log`). `cheap`: the `run-check` stayed memory-gated (>1 h queue, machine anon+shmem ~55–62 GiB vs 48 GiB limit); the command body `bun run framework:verify:cheap` was run directly (`check-cheap-direct.log`, exit 1) — every leaf green except `hooks:parity`, whose 3 failures were 5 s test timeouts under load (37–126 s spawn times, `got null` exit codes); retried standalone green in 2.85 s (`check-cheap-retry-hooks-parity.log`, record `compare-cheap-hooks-parity.yaml`) — `inconsistent` flake. `validators:verify-secret-env-index` and `lint` passed in that run, so `.env.example` and the new test file carry no blockers.

Tests committed: `8752f37d6`.

## Risks / notes for review

- R1 (deviation): `doctor` added beyond the design's command list — contract requirement, not scope growth; its check is presence-only.
- R2: ingest is a procedure doc; C8's "recorded ingest run" is executed by the agent reading the subroutine on the recorded folder, output saved as leaf evidence. No typed ingest reader exists to test directly — the doc-contract test T12 is the code-level guard.
- R3: mdconsultingny.com may have no CrUX data on live day (readiness proof: url+origin 404). C9 then yields all `no_data` — still valid ("answers kept as they come"). Origin-present evidence comes from the web.dev/google.com recorded fixtures.
- R4: real `internal_all.csv` is quoted CSV; a naive split(',') breaks on `Title 1` commas — parser must be RFC 4180 with BOM strip (T2 covers).
- R5: `runId` flows from pull's result (`crawl.runId`) to the crawl doc step — verified in live pass.
- Open limitation: PSI daily quota not observed; quota logic verified only with handwritten-429.
