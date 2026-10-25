# Review A: variant-parity-fold

Base `448d255fe`, reviewed head `89b40cdaf` (diff `448d255fe..89b40cdaf`: `verify-variant-parity.ts` +52/−2; `variant-parity-shared-browser.test.ts` deleted 62 lines; one empty trailer commit).

## Criterion walk

1. Self-test injects one browser, asserts `launchStats.attempts === 1`, rejects a `deps.launch` fallback (throws if runParity prefers it), and the new import case reads `launchStats.attempts === 0` in a bare-import child. Planted own launch went red (`14 attempts`, `check-planted%20own%20launch-…log`), planted compare break went red (`check-compare%20break%202-…log`). Standalone file deleted; `test:audit-design-impeccable` green at 7 tests/4 files (`check-after%20audit-…log`). Walls recorded with loadavg and rev. Met.
2. `variant: <path>` prints on failure; CLI run on `fail-layout-box` proves variant + `variant=`/`dist=` values (`check-green%20variant-parity-…log` `[PASS] parity failure prints variant and differing values`). Met.
3. Compliant with the escape: kept log `check-verify-1792858502513-2231533.log` names the hiding mechanism (child `exit(11)`, stderr-only assertion, report removed at exit); the underlying flip is recorded unproved after 3 reproduction runs (one under parallel load), so settle waits stay. Met as specified.
4. Not triggered per criterion 3's outcome; recorded `wait` action still replays (line 160), all nine `wait`-carrying fixtures green. Met as specified.

Deletion legality (cut-rules Q2): named survivor `test:variant-parity` self-test, shown red on a planted own launch, plant never committed. Callers answered: `runParity` has only selfTest/main/the deleted test; `post-build-gate.md` uses the CLI.

Docs: no doc or AREA file names the deleted test or the script's flags; `post-build-gate.md` documents the unchanged CLI. No documented behavior changed beyond printing a `variant:` line on failure, which the header comment does not contradict. `akrogon verify` green on `c4836aaa8` (`check-cheap-…log`).

## Nits

- **N1** `test:variant-parity` wall grew 58.3 s → 75.2 s because the visibility case runs a second real parity pass on `fail-layout-box`. Deferred: rest-a still loses the ~8-10 s standalone child, and the growth sits inside rest-d where the lane budget is the door's concern. Promoted if the door's medians show variant-parity as the new pole.
- **N2** `implementation/report.md` records head `c4836aaa8`; the final head is `89b40cdaf` (empty trailer-only commit, sanctioned by the trailer rule). All green runs are correctly attributed to `c4836aaa8`; the staleness is one line. Promoted only if a reader needs the exact merge SHA from the report.

## Verdict

`nits` — no Fix: every criterion is met or takes its brief-named escape, both planted breaks went red, and `akrogon verify` is green on the reviewed head.
