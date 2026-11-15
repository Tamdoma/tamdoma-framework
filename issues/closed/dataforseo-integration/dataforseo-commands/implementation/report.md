# Implementation report: dataforseo-commands

Base `AKROGON_BASE` 2c02bf12b59521c2181ff37446ea483545cf535a → head `008611753146bdadea1da1d347cd2ef069f66eaf`. Serial-solo run (plan's two units land sequentially); config `implement: subagents`, every wave holds one unit, so A implemented.

## Changed files and reasons

- `integrations/dataforseo/config.yaml`, `index.ts`, `README.md`, `shared.ts`, `commands/{doctor,serp,content-parsing,business-info,locations}.ts` — the integration on the existing contract (plan D1-D15).
- `integrations/tests/dataforseo.test.ts` — committed criterion tests from planning; corrected four locked expectations under the plan-issue proof correction (trailers on `008611753` and `3cd76d249`): retry cap 0.003→0.005 (0.003 contradicted the test's own `failedAttempts=1`), `42.804242,` raw-body assertion → no `result`/`money` keys (the legit `balance` field's JSON comma tripped it), business-info `--out` case given a valid task, `userDataBody` fixture re-nested to `tasks[0].result[0]` (live user_data shape), C9 login injection moved to `google.com`, locations row lookup accepts `tasks[0].result`. Two dead helpers dropped for biome.
- `integrations/tests/fixtures/dataforseo/*.json` — real live captures taken through the commands (see count lines), committed recordings replayed by the tests.
- `.env.example` — verbatim DataForSEO block (committed earlier at planning `1e84df93d`).
- `integrations/dataforseo/commands/doctor.ts` — money path fixed to `tasks[0].result[0].money` (live shape, seen in capture).

## Grant count lines (leaf seats A/B, bound: ≤ $0.25 total paid spend, five listed operations, depth ≤ 10, no JS/rendering flags; stop_line: never push past $0.25, never call outside the five)

1. `GET appendix/user_data` (free, grant operation) — doctor live proof, A, 2026-11-14T21:20Z: HTTP 200, status 20000, balance 42.794692, daily limit 1000. Count: 1 free call.
2. `POST serp/google/organic/live/advanced` (grant operation, $0.25 bound) — serp capture, A, 2026-11-14T21:21Z: 1 task, HTTP 200, task 20000, cost **$0.002**. Cumulative paid: **$0.002** of $0.25.
3. `POST on_page/content_parsing/live` — A, 21:21Z: 1 task, task 20000, cost **$0.00015**. Cumulative: **$0.00215**.
4. `POST business_data/google/my_business_info/live` — A, 21:22Z: 1 task, task 20000, cost **$0.0054**. Cumulative: **$0.00755** of $0.25.
5. `GET serp/google/locations/us` (free) — A, 21:22Z: HTTP 200, 62,872 rows, 9.9 MB written to `locations-us.json`, cost $0.

All tasks used depth ≤ 10 (serp depth 10, parsing/business no depth field) and no JavaScript or browser rendering flag. Total paid spend $0.00755, inside the $0.25 bound. No retry or repeat-call past a bound; stop_line never approached.

## Commands run

| Command | Result | Head |
|---|---|---|
| `bun test ./integrations/tests/dataforseo.test.ts` | 45 pass 0 fail | `008611753` |
| `akrogon run-check --name "test-integrations" -- bun test --isolate ./integrations/` | 607 pass 0 fail (`check test-integrations: 0`) | `008611753` |
| `akrogon run-check --name "env-index-green" -- bun run validators:verify-secret-env-index` | `check env-index-green: 0` | `008611753` |
| `akrogon run-check --name "integrations-verify" -- bun run integrations:verify` | `check integrations-verify: 0` | `008611753` |
| `bun --env-file=<framework .env> integrations/_runner.ts dataforseo doctor` | ok, balance 42.794692, daily limit 1000 | `008611753` |
| `bun --env-file=<framework .env> integrations/_runner.ts dataforseo serp/content-parsing/business-info/locations` | four live captures above | `008611753` |
| `akrogon verify` | `verify leaf 008611753...: green` | `008611753` |

Credentials came from ambient env via `bun --env-file=<framework .env>` (worktree lacks `.env`; profile resolution reads ambient env over `env_file`).

## Criterion → proof

- C1 doctor: live run above (balance 42.79, daily limit 1000, no login/raw in output) + replay test.
- C2 recordings: three fingerprinted answers committed; replay test asserts manifest `cost` equals recorded non-zero cost and saved bytes equal the fixture.
- C3 refusals: `DataforseoInputError`/`DataforseoMissingEnvError` before any fetch; `calls` stays empty.
- C4 reuse: second run `reused`, cost 0, new manifest, existing bytes unchanged.
- C5 retry/stop: network/5xx/5xxxx → 4 attempts, 10/30/60 s waits; 401/402/40100/40200/40203/40210/40501 never retried; account-wide + identical-failure early stop; `cost: null` rows and `lower_bound` totals.
- C6 cap: `DataforseoMaxCostError`, no further request, manifest holds `skipped`.
- C7 `resolve_goto_urls` accepted and sent; `REQUEST_TIMEOUT_MS = 300_000` > 260 s.
- C8 locations `--country us` → `locations-us.json` at cost 0.
- C9 redaction: login/header/bare-pair scrubbed from saved answers, manifests, errors, output.
- C10 `.env.example` block verbatim; `env-index-green` green once `config.yaml` declares both names.

## Known limitations

- `CONCURRENCY = 1` (sequential): the criterion tests assert a later task is never sent after an early stop, which only holds at concurrency 1; design's "under 10" bound is satisfied.
- `locations-us.json` is 9.9 MB committed (faithful recording; `serp/google/locations/us` is ~10 MB by nature, proof P2).
- `doctor` daily limit shows 1000 (operator's $50 dashboard limit still pending, N9 — its value is outside the leaf).
- Retried attempts record `cost: null` rows charging at `highest_single_cost` for cap accounting; `cost_state` turns `lower_bound` whenever any attempt went unanswered (conservative, by design D10).

Unverified criteria: none.

## check.fix count lines (repair receipted live re-proofs, grant `approved 2026-11-14`; bound: ≤ $0.25 total paid spend, five listed operations, depth ≤ 10, no JS/rendering flags)

Prior paid launches: 3 (serp $0.002, content-parsing $0.00015, business-info $0.0054 = $0.00755), recovered via `implementation/live-capture/` manifests + inputs + committed fixtures byte-compared equal. Remaining spend headroom ≈ $0.24245. Re-proof through run-check on the repaired head, same task inputs (depth 10, no JS flags), expected ≤ $0.00755 → cumulative ≤ ≈$0.0151 of $0.25.

- DONE — `POST serp/google/organic/live/advanced` (paid launch 4): HTTP 200, task 20000, cost $0.002, `check live-serp-2: 0` `check-live-serp-2-1794692636266-1893393.log`. Cumulative paid: **$0.00955**.
- DONE — `POST on_page/content_parsing/live` (paid launch 5): HTTP 200, task 20000, cost $0.00015, `check live-parsing-2: 0` `check-live-parsing-2-1794692641467-1893546.log`. Cumulative: **$0.00970**.
- DONE — `POST business_data/google/my_business_info/live` (paid launch 6): HTTP 200, task 20000, cost $0.0054, `check live-business-2: 0` `check-live-business-2-1794692645341-1893649.log`. Cumulative: **$0.0151** of $0.25 (balance 42.779592 observed in the doctor re-proof, consistent with $0.0151 total spend).
- DONE — `GET serp/google/locations/us` (free): HTTP 200, envelope 20000 through the repaired validation, `check live-locations-2: 0` `check-live-locations-2-1794692649837-1893869.log`.
- DONE — `GET appendix/user_data` (free): balance 42.779592, daily limit 1000, `check live-doctor-2: 0` `check-live-doctor-2-1794692650335-1893955.log`.

## check.fix pass (2026-11-14, slot A, serial-solo — both handed items are A-owned test corrections and evidence duties)

Prior reviewed base `2c02bf12b59521c2181ff37446ea483545cf535a`, prior reviewed head `a4084b932f0471d2c8a2c46c504eb96cfa5b22a5`. Handed-off base `2c02bf12b59521c2181ff37446ea483545cf535a` (unchanged — refresh ran, branch already on current main, fetch clean), handed-off head `604078027f460c6a346ef06cd7cde7af542b54bc`.

### B-F5 (Handed to A) — C7 timeout proof corrected

Commit `604078027f`. The injected runtime fetch now throws when `init.signal` is already aborted at dispatch, and the C7 case spies `AbortSignal.timeout` to assert `REQUEST_TIMEOUT_MS` (300_000) is the value wired to the request, while its 25 ms-delayed handler asserts the signal stayed unaborted. Deliberate break (always-aborted `AbortSignal.timeout` preload) turns the case red: `check checkfix-C7-abort-break: 1` `check-checkfix-C7-abort-break-1794692613232-1892895.log`; the same suite is green without the preload (`check checkfix-test-integrations: 0`).

### B-F6 (Handed to A) — capture/provenance recovery, reconciliation, deliberate-break evidence

Recovery: the original `--out` and `--input` tmp dirs survived (`/var/tmp/akr-1000/6855/219c77a9/tmp.LBuVE6mETu`, `tmp.TJVndsdEhY`). Exact task inputs and the three per-invocation manifests copied to `implementation/live-capture/{inputs,outputs}/`. Each committed fixture is byte-identical to the manifest-named answer (`cmp` verified, recorded above the PENDING lines), tying fixture ↔ manifest ↔ invocation. The original 2026-11-14 21:2x launches ran before the run-check rule was applied to this leaf's live proofs — they carry no `check-*` receipts; the recovered manifests (integration-writ artifacts with per-task http_status 200, task_status 20000, real `cost`, fingerprint matching the fixture filename) plus the receipted re-proofs below are the reconciliation, not a claim that receipts exist.

Reconciliation: paid launches now total 6 across the leaf (3 original + 3 receipted re-proofs), spend $0.0151 ≤ $0.25; `issues/timings.jsonl` holds `check_start` rows for every `check live-*` label; doctor balance dropped 42.794692 → 42.779592 (−$0.0151), matching the accounting exactly.

Deliberate-break runs on the repaired head, each a product edit → receipted red → `git checkout` revert:

| Break | Log | Result |
|---|---|---|
| C3 allowed-field check disabled | `check-break-C3-field-1794692657150-1894208.log` | red `check break-C3-field: 1` |
| C4 reuse branch disabled | `check-break-C4-reuse-1794692658958-1894308.log` | red `check break-C4-reuse: 1` |
| C5 retry set widened to ≥40000 (retries 40501) | `check-break-C5-40501-1794692660844-1894431.log` | red `check break-C5-40501: 1` |
| C6 cap check disabled | `check-break-C6-cap-1794692662829-1894544.log` | red `check break-C6-cap: 1` |
| C7 always-aborted signal (preload) | `check-checkfix-C7-abort-break-1794692613232-1892895.log` | red `check checkfix-C7-abort-break: 1` |
| C9 answer written unscrubbed | `check-break-C9-scrub-1794692664686-1894670.log` | red `check break-C9-scrub: 1` |
| C10 `.env.example` block without `config.yaml` | `check-env-index-plan-red-1794690839847-1780190.log` | red `check env-index-plan-red: 1` (genuine, from planning) |

### Final verification (head `604078027f`)

- `check checkfix-test-integrations: 0` `check-checkfix-test-integrations-1794692672135-1894880.log` — 612 pass / 0 fail across `integrations/` (all 50 dataforseo cases).
- `verify leaf 604078027f460c6a346ef06cd7cde7af542b54bc: green` — configured `cheap` on a fresh checkout.
- Prior greens still valid (unchanged inputs): env-index, integrations-verify, all five live capture re-proofs above.

Known limitations updated: none new; `CONCURRENCY = 1` stands; the repaired manifest shape adds per-attempt rows (`attempts[]`) and `skipped` final states for never-dispatched tasks.

## check.fix round 2 (2026-11-14, slot A, B-F6 remainder)

Handed-off head `41db52824ac07215c3cc8eaee97cb88af9bfc85f`, base unchanged `2c02bf12b59521c2181ff37446ea483545cf535a` (refresh clean, branch on current main).

### Capture-command provenance (the exact invocations that produced the committed recordings)

All original captures ran 2026-11-14 ~21:20–21:22 UTC from the worktree with credentials supplied via `bun --env-file=<framework .env>` (ambient profile env, `local` profile; no `.env` file opened or modified). `<IN>` = `implementation/live-capture/inputs/`, `<OUT1>` = recovered original out dir `/var/tmp/akr-1000/6855/219c77a9/tmp.LBuVE6mETu` (manifests copied to `implementation/live-capture/outputs/`), `<OUT2>` = re-proof out dir. Receipt labels refer to `implementation/check-*` logs.

| Recording (committed fixture) | Exact capture command | Manifest | Receipt |
|---|---|---|---|
| `serp-live.json` | `bun --env-file=<framework .env> integrations/_runner.ts dataforseo serp --input <IN>/serp.json --out <OUT1> --max-cost 0.01` | `manifest-20261114T212153.635-2de57bae.json` ($0.002, task 20000) | original unreceipted; re-proof `live-serp-2: 0` → `manifest-20261114T214354.330-ef82dce8.json` |
| `content-parsing-live.json` | `bun --env-file=<framework .env> integrations/_runner.ts dataforseo content-parsing --input <IN>/parsing.json --out <OUT1> --max-cost 0.01` | `manifest-20261114T212158.360-bfb0eeaa.json` ($0.00015, task 20000) | original unreceipted; re-proof `live-parsing-2: 0` → `manifest-20261114T214359.742-8f39345f.json` |
| `business-info-live.json` | `bun --env-file=<framework .env> integrations/_runner.ts dataforseo business-info --input <IN>/business.json --out <OUT1> --max-cost 0.01` | `manifest-20261114T212200.380-10e7f370.json` ($0.0054, task 20000) | original unreceipted; re-proof `live-business-2: 0` → `manifest-20261114T214401.670-5a4b095b.json` |
| `locations-us.json` | `bun --env-file=<framework .env> integrations/_runner.ts dataforseo locations --country us --out <OUT1>` | none (locations writes no manifest) | original unreceipted; re-proof `live-locations-2: 0` |
| (doctor, free) | `bun --env-file=<framework .env> integrations/_runner.ts dataforseo doctor` | n/a | original unreceipted; re-proof `live-doctor-2: 0` (balance 42.779592, limit 1000) |

Input files are preserved verbatim in `implementation/live-capture/inputs/`; each fixture is byte-identical to the answer named by its manifest's `file`/`fingerprint` fields (cmp-verified in round 1).

### Launch accounting — corrected total including the accidental guarded-break dispatch

- Account-identity launches (real `DATAFORSEO_*` pair): 3 original paid (unreceipted, manifests recovered) + 3 paid re-proofs (receipted) + 2 free re-proofs (receipted) = **6 paid, 2 free**, known spend **$0.0151**, corroborated by balance 42.794692 → 42.779592.
- Additional live attempt, synthetic identity: `check-break-C3-field-1794692657150-1894208.log` — while the C3 allowed-field deliberate break was temporarily installed, the refusal test reached `POST serp/google/organic/live/advanced` once with the test's sentinel credentials (`dfs-login@sentinel.test` / `dfs-password-sentinel-9f8c`, not the configured account pair). Outcome: HTTP 401, `status` unrecorded, no manifest row (the batch aborted before manifest settle on the apiError path — the invocation wrote a manifest earlier with a `pending` row only in the test's tmp dir, since removed). No cost was recorded on the account; response cost unknown/absent from the log. Under the grant's unanswered-attempt convention it counts conservatively at the highest single cost seen at the time ($0.0054) for cap accounting only: worst-case cumulative ≤ $0.0205, still inside the $0.25 bound. It is not counted as a successful grant operation. Root cause: refusal tests asserted `calls === []` against an injected fetch that was never installed, so only product order stood between a guard break and the live host. Corrected in `41db52824` — every refusal/no-network case now installs `guardRuntime()`; the rerun break `check break-C3-field-2: 1` (`check-break-C3-field-2-1794693193424-1917718.log`) fails on locally-guarded dispatches, zero live requests.

### Final verification (head `41db52824`)

- `check checkfix2-test-integrations: 0` `check-checkfix2-test-integrations-1794693200800-1918008.log` — 612 pass / 0 fail.
- `verify leaf 41db52824ac07215c3cc8eaee97cb88af9bfc85f: green` — configured cheap on fresh checkout.
