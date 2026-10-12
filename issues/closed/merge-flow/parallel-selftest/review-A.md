# Review — parallel-selftest (slot A, check.review)

- Base: `1a9e863f6` (= `AKROGON_BASE`)
- Reviewed head: `af9dc7daf`
- Diff: 18 files, +642/−105. One production line (`package.json` `hooks:selftest`), one committed timings file, test-file isolation fixes, harness preload, doc lines in `AREA.md` + `validation.md`.

## Verdict: ready

## Checks and evidence

- All six configured checks green on the reviewed head via `akrogon run-check` (parity, contracts, test, test_changed, selftest, cheap); selftest green three consecutive times (104.9s, 133.4s, 93.4s walls).
- Done-criterion 1 (3 consecutive): met, newest `implementation/check-selftest-*.log` files.
- Done-criterion 2 (faster measured verify): `framework:verify` fast stage 339.0s → 124.4s; total 596s → 415s, same machine and logical revision (sequential sibling carried all fix commits, wiring absent). Report has the numbers.
- Done-criterion 3 (failing case exits non-zero, others run): `parallel-selftest-exit.test.ts` replays the script's own `--parallel` args on a private fixture; green on the head, red before wiring (proof in plan).
- Assertion scope: `git diff` on `*.test.ts` shows no existing assertion changed or deleted; only moves and the new test's own assertions. Every test-file edit carries a `Test-Change:` trailer citing the parallel-run observation.
- Timings consumed: empirically verified on pinned bun — with `--parallel=2`, the slowest-timed file is scheduled in the first batch using the same cwd-relative key shape the committed file uses. Committed file: 250 keys, `version: 1`, slowest-first values present.
- AREA.md (`.claude/hooks/AREA.md` changed line) — all paths it names exist from repo root (checked: `tsconfig.hooks.json`, `run-with-checkout-guard.ts`, `selftest-timings.json`, `index.ts`, `infrastructure/*`, `tests/harness/*`, `bunfig.toml`, `README.md`, `docs/validation.md`, `workflow/AREA.md`).
- Doc claims verified live: `validation.md` row now says `--isolate --parallel` for selftest only (parity still `--isolate`); matches `package.json`.
- Plan-vs-implement: B-check of report against plan — the planned proof commands (`akrogon run-check --name selftest` ×3, `framework:verify` before/after, the criterion-3 test) all ran; no planned test skipped, filtered or reconfigured.
- One `check.review` flake (`capture-review` session-trace exit-0 misread) handled per protocol: compare record written, sequential counterpart green, retry green. `inconsistent`, not blocking.

## Findings

### Nits

- N1 — `session-trace.ts` `/proc/<pid>/stat` liveness probe can misread a reaped child as exit 0 (observed once: stub `claude` exit 1 reported as `exit 0, missing session_id`). Misleading error text in production `session-trace` runs; leaf's own `compare-selftest.md` + `report.md` residual-risk entry document it. File is outside the leaf's changed surface; fix belongs to its owner slot. Promoted to Fix if a future check makes it flake under a criterion gate repeatedly.
- N2 — Committed `selftest-timings.json` will go stale as files are added/grown (plan R2 accepts: degradation is scheduling order only). Refresh mechanism is out of scope.
- N3 — N=8 is conservative on a 32-core box; a trial at higher N was recorded and rejected in the report. Plan D2 candidate accepted as implemented.

### Unresolved questions

None.

## Notes for repair path

No Fixes; nothing handed to A. Operator note during implement about leaf temp length was resolved upstream (`run-check` now sets `/tmp/akr-<uid>/…`).
