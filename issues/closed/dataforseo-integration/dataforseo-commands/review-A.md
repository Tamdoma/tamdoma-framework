# Review A — dataforseo-commands (check.review, blind)

Base `2c02bf12b59521c2181ff37446ea483545cf535a`, reviewed head `a4084b932f` (tree-identical to `0086117531`, verified green). Read: plan.md, design.md, implementation/report.md, full diff, `_runner.ts`, `profiles.ts`, `types.ts`, `verify.ts`, secret-env shared script, `.env.example` block.

## Findings

**Fix F1 — `locations` never checks `status_code` in a 200 body.** `commands/locations.ts:18` accepts HTTP 200, parses only `cost`, and writes the raw body as `locations-<country>.json` with `ok: true, cost: 0`. Realistic source: an operator passes an unknown or misspelled `--country` (`gbr`, `united-states`). DataForSEO answers request-level failures with HTTP 200 and a non-20000 `status_code` (the design's own success contract: "success is HTTP 200 with top `status_code` 20000"), and the committed recording shows the success shape carries `status_code: 20000` plus `tasks[0].result` rows. Consequence today: the error body lands in the named file, later tooling sees a `locations-<country>.json` that is not a location list, and the command reports ok at $0 — a saved wrong answer that criterion 8's "list written" claim masks. No test sends a 200/non-20000 body to `locations`, so nothing catches it. Fix: when HTTP 200, treat a parseable body's non-20000 `status_code` (and an unparseable body) as failure — one `DataforseoApiError`/`InputError` with the status and scrubbed body, matching `runPaidBatch`'s failing-status ladder. Blocks criterion 8's truthfulness (the file's cost/ok claims are asserted on a response the code never validated).

## Nits

- **N1.** `CONCURRENCY = 1`, not the plan's D4 `= 4`. Report states it (the batch-stop tests only hold sequentially); design's bound is "under 10", so no consequence today. Any future concurrency raise must re-derive the identical-failure and account-wide stop tests.
- **N2.** `runTask` marks `row.state = 'answered'` and writes the file name into the row *before* `fsp.writeFile` (shared.ts). A `writeFile` throw (disk full, EIO, EACCES) escapes as `DataforseoBatchError` while the final manifest keeps `answered` + `file` for a file that does not exist; a rerun would then mark the task `reused` only when the file exists — here it would refetch, but the recorded manifest lies about delivery. Disk-error-only source; promotion evidence: an observed write failure leaving an `answered`-without-file manifest.
- **N3.** `DataforseoApiError.requestBody` is the one field stored unscrubbed (`apiError()` scrubs message and responseBody). Task objects are caller-supplied, so a secret could only appear if the caller put it there; promotion evidence: a task field legitimately carrying a secret.
- **N4.** `locations` writes `locations-${country}.json` from the raw arg while the endpoint is `encodeURIComponent`'d; `--country a/b` reaching a 200 would path-join outside `--out`. Requires the API to answer 200 for a path-segmented country — not reproduced; promotion evidence: any 200 shape for such input.
- **N5.** `locations` non-200 failures throw `DataforseoInputError` ("input error" for an upstream failure) and nothing retries the free calls. Cosmetic mislabel; F1's fix can subsume it.

## Docs / index / AREA.md

`docs/reference-index.md` line 14 points at `integrations/docs/README.md`; `integrations/` has no AREA.md and no changed AREA.md exists in the diff. `add-integration.md` step 4's contract (commands declared, `doctor` credential-tolerant naming each missing env) is met: `doctor` is runner-tolerant and returns one `ok:false` step per missing name, verified in the test and the live run. `integrations/docs/` carries no per-integration listing, so no pointer went stale. No documented behavior changed outside the new module; the new README's claims match the code, except it says paid commands "exit non-zero naming failed tasks" — satisfied via `DataforseoBatchError` text (the cap error names amounts, not tasks; consistent with the design's typed-error line, folded into the report's `skipped` row state).

## Grant audit

Count lines in `report.md` match the kept `check-*.log` files and this leaf's recorded launches: 1 free `user_data` GET, 3 paid POSTs ($0.002 + $0.00015 + $0.0054 = **$0.00755** of the $0.25 bound), 1 free `locations/us` GET. Depth ≤ 10, no JS/rendering flags — inside all bounds; no stop-type bound approached. No paid activity unexplained by the artifacts. The operator's dashboard $50 daily limit (N9) remains operator-owned and gates no criterion; observed limit is still $1000.

## Verification evidence

- `bun test ./integrations/tests/dataforseo.test.ts` — 45/45 green on head `0086117531` (tree-identical to reviewed head).
- `check test-integrations: 0` — 607/607 across `integrations/` (`check-test-integrations-1794691405632-1854581.log`).
- `check env-index-green: 0`, `check integrations-verify: 0` on the head carrying `config.yaml` + `.env.example`.
- `verify leaf 0086117531...: green` — `akrogon verify` receipt on the reviewed tree.
- Live runs under `--env-file` produced the four committed recordings; `doctor` read real `tasks[0].result[0].money` (balance 42.794692, limit 1000).

## Verdict

`fix` — F1.
