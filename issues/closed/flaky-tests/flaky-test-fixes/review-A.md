# Review A — flaky-test-fixes

Base: `5870a83d16328d25fd878834351dea6dce837eb6`
Reviewed head: `fb9a3130c2e64533d9e991fb916526c7dbf77758` (22 commits, +778/−174, 26 files)

## Verdict: nits

## What was checked

- Whole diff `5870a83d1..fb9a3130c` read against plan decisions D1–D9, brief done-criteria 1–4, and the binding design (raised limits only with measured runtime).
- Every `Test-Change:` trailer in range listed and judged: all cite a plan decision (D1–D4/U-waves), rep evidence, or a worker-evidence correction; no expectation was weakened or deleted without a cited source. `playback-probe.test.ts` timeout raises (120s→600s) cite measured rep runs (346899ms under load ~117).
- Live spot-runs during review: `bun test scratch-root-inventory.test.ts` green (2/2, 143ms), scan emits zero violations at head.
- Diff cause vs named flakes: page-measure op retry covers blepsis's whole `retryable:true` envelope class plus silent-exit; `navigateTab` re-anchors a dropped tab and callers reassign (all 4 probe call sites updated, `openPage` returns the new id); probes re-run an item once on `TARGET_GONE`; POLL_HELPER yields via MessageChannel (not timer-throttled); `__ioCalls` window measured by index slice; script-execution gate retries `open_tab` and `navigate` 3× with settle on the retryable class; git-ops timeout test isolated to a private repo with lock cleanup; schema-spine 240s cites `implementation/schema-spine-measurements.md`.
- D4/D5 scratch moves verified in code: 7 writer roots under `os.tmpdir()` mkdtemp (lazy where importers exist), package.json e2e outputs under `mktemp -d`, run-fixtures `.claude` real dir + per-entry links keeping `_enum-inventory-synthetic` writes inside the scratch, `transient-fs` walkFiles follows dir links once per realpath.
- `run-context-acceptance.ts` symlink alias: consumer `.temp/context-acceptance` points into the mkdtemp evidence base; `resetCaseEnvironment` removes alias and base, finally-block removes both. No consumer contract broken.
- Docs/index: no AREA.md names the moved paths; `docs/reference-index.md` unchanged and unaffected — no documented behavior claim invalidated.
- Confirmed-repair commits `a9253998a`, `caf930e8a`, `7100f918c` are ancestors of head (C3).
- Comparison records validated by `akrogon phase` at the implement→check.review move: 4 records, all `inconsistent`, all units `known-red`, repo red entries confirmed; first-run reds were load-starvation flakes with no diff cause; base-run `5870a83d1` green (3732 pass).

## Nits (non-blocking)

- N1 — `verify-script-execution.js` self-test comment stale: `'open-tab-retry-exhausted'` is described as "Two retryable launch failures: exactly one retry" but the case now stubs 3 failures for the 3-attempt budget. Comment only; behavior is proven by the passing fixture. Repro: read the line. Promotes if someone copies the stale numbers into a new budget.
- N2 — `bcOnceOnLaunch` name no longer describes its use (wraps every op, not only launch). Pure naming; deferred because renaming now churns the diff under review.
- N3 — C1 rep load was ambient, not suite-embedded: playback reps ran under varying host load (~15–95 incl. sibling suites) and mpa reps on a quiet box; the plan's ideal was reps inside `framework:verify:core`. Mitigation: `test:mpa-navigation` also passed inside the green `run-check test_changed` (121 lanes), and probe reps under load~95 exercised and fixed the real failure modes. No evidence the suite-embedded variant would differ.

## Known limitations carried from the report (accepted)

- `.spec/test-runs/current/ledger.json` dirt observed once under run-check; writer is akrogon's run ledger (outside leaf scope), recorded.
- mpa rep-2's playwright `form-archetype` e2e timing flake is inside the e2e spec's own timeout — sibling-leaf concern, named in report.
- Review-tier audit lines (env/arg-overridable roots) printed by the inventory test, unactioned by plan (implementation note).

## Evidence artifacts

- `implementation/report.md`, `implementation/schema-spine-measurements.md`
- `implementation/compare-*.yaml` (4, schema-valid)
- Logs: `check-selftest-*.log` (green: 3740 pass ×2), `check-tc-retry.log` (121 lanes green), `check-cheap-*.log` (green), `base-b896f83d-*.log` (base green), `/tmp/ftf-logs/c1-playback-reps10.log` (20/20), `/tmp/ftf-logs/c1-mpa-reps2.log` (20/20)
