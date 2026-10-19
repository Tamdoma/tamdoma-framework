# Review A: media-range-live

- Base: d7fa9693a77811943ef7a0334de634071c85b3ae (origin/main; media-range merged).
- Reviewed head: 47adc6103.
- Evidence: `akrogon verify` green on bcf3cdf5c (`verify leaf bcf3cdf5c…: green`); pass-3 report `test/live/out/report-1792325861222.json`; three live passes recorded in `implementation/report.md`; operator accepted recorded evidence, no further passes.
- Docs check: only new doc is `test/live/README.md`; no AREA.md in the diff. The live surface it describes (run command, grant bounds, exclusion) matches the code except N1 below. No documented behavior outside this leaf changed.

## Verdict: fix

Two concrete harness defects in leaf-owned files. Neither needs a live pass to repair.

## Fixes

### F-A1 `range-unsat` row makes criterion 2 unprovable — `bytes_ok` always false on the required 416

`media-range-live.ts` `requestCase`: for the `range-unsat` case (`slice: null`, expected status 416), `bytesEqual` falls into the `sliceOf === null` GET branch and compares the response body against the full 624,577-byte fixture. A correct 416 response has an empty body, so `bytes_ok` is false on every `range-unsat` row, `bad()` counts it, and `c2` reports `fail` even when the product returns exactly the required `416` + `Content-Range: bytes */624577`.

- Source: the harness's own request matrix — a real `GET bytes=99999999-` from the script (a normal HTTP client input), the same input family that produced every recorded row.
- Consequence today: criterion 2 cannot ever report pass on a correct implementation; the pass-3 report masked it only because the pass died before `range-unsat` ran in a worker config (and `assets-only` rows are excluded from `bad()` by design). The leaf's own acceptance proof is broken where it is most load-bearing.
- Criterion hit: brief criterion 2 (`bytes=99999999-` returns 416 with `bytes */624577`).
- Repair: for a GET case with `slice === null` and expected status 416, `bytes_ok` should assert the observed 416 body semantics (empty or recorded-as-any), not full-fixture equality.

### F-A2 `created` flag set only after `deploy()` returns — a mid-deploy throw orphans the probe Worker

`media-range-live.ts` main loop: `created = true` runs only after `deploy(config)` resolves. If `deploy()` throws after wrangler created the script remotely — non-zero exit, missing URL line, spawn error — `created` stays false, the `finally` block skips `wrangler delete` and the authenticated absence read, and the pass exits via `fatal` leaving a live public `probe-` Worker on tamdoma-primary.

- Source: a real wrangler deploy that writes the version remotely then fails locally (CLI error, output-format change hiding the URL regex, process error) — real integration behavior, observed deploy mechanics.
- Consequence today: an orphaned public Worker serving test content under a granted account, undetected because the absence check never runs; the grant's stop line treats a leftover Worker as a blocker.
- Criterion hit: brief criterion 6 + grant G3b cleanup/absence_check.
- Repair: mark the Worker as created before the first deploy attempt (or track a `deployAttempted` flag independent of per-config success) so `finally` always deletes and absence-reads once `workerName` is chosen.

## Nits

- N1 `test/live/README.md` says the test writes the report "to a temp path"; it writes `test/live/out/report-<ts>.json` by design (survives the run). Cosmetic doc inaccuracy; promote if it misleads a repair.
- N2 `test:cf-workers-deploy` now lists test files explicitly (needed to exclude live tests); a future non-live `.test.ts` added under `test/` is silently skipped by verify. Documented in the README; promote if it actually skips one.
- N3 A test-timeout SIGKILL of the spawned script leaves a deployed Worker live (no `finally` on kill). The name-suffix scheme tolerates it and the run records names in the report; same family as F-A2 but OS-level and not worth separate machinery without an observed orphan.
- F1/F2/F3 live-surface anomalies (ECONNRESET on range windows, marker-less 200 mid-version, marker lost on warm repeat) are recorded in `implementation/report.md` for the media-range owner path — outside this leaf's owned surfaces, not findings against this diff.
