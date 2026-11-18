# Review A: declared-argv-refusal

Initial review, blind of B. Base `7f223c5351`, reviewed head `951f730cc8`. Diff: 5 files, +177/-7 — `recording-replay.ts` (+32/-5), two test files (planning pass), `learnings/LESSONS.md` (-1), history file (+2).

## Diff inspection

- `refuseDrifted` fires on the selected case only: named selection (before the input-argv match, so a drifted declaration can no longer false-pass a never-recorded call), single inferred selection, and the zero-match recorded-argv pass that turns the #672 second symptom into a named refusal instead of `recording-missing`. Ambiguous still wins over drift on the multi-match path; only the selected case is checked, so unrelated drift cannot block a call. Verified against the code, not the report.
- Error text: `recording-declaration-mismatch: case <name> declares argv=<json> but its recording holds argv=<json>` — names all three required elements, cannot contain "ambiguous", so `wrangler-replay.ts:57`'s retry-by-text never fires on it. Both wrapper files (`test/wrangler-replay.ts`, `test/_helpers/wrangler-replay.ts`) unchanged; pages helper does named selection only and inherits the refusal through `replayRecording`.
- `patternMatches` export is the only surface addition; the drift scan and the reader share one matcher (design: no second matcher). No recording-format or capture change; no permanent scanner (exclusions held).
- Lesson retirement: the refusal is the loud refusal at the point of use, before any bytes replay — every `replayRecording` caller (pages helper, workers dispatcher, fleet fake-runner, emdash upgrade test, CLI `import.meta.main`) reaches it. Active line removed, `Applied 2026-11-18 by fecbd0431b` appended, historical case untouched. Retire clause met.

## Docs check

No `AREA.md` in the diff. The only docs naming the selection contract are the three `data/recordings/**/README.md` files, which describe selection (unchanged) and enumerate no failure modes; module header now names the third failure. No documented behavior changed otherwise.

## Criteria

1. Refusal on named + inferred selection naming case/declared/recorded; propagates through `select.default`; undrifted case replays — proven by the scratch-pin tests, red at planning (`check-crit1-recording-1795002870371`, `check-crit1-wrapper-1795002872728`), green at `fecbd0431b` (`check-crit1-recording-1795002942983`, `check-crit1-wrapper-1795002945392`).
2. `test:recording-replay` 17 pass, `test:cf-workers-deploy` 624 pass, `test:cf-pages-deploy` 229 pass after a green retry of a 5 s timeout in `redeploy-reconcile` (exit 143; report records `inconsistent` with both logs; diff's drift check is a no-op for undrifted declarations — judged consistent with a flake). Static scan `drift=0` (`check-drift-scan-1795003291573`).
3. LESSONS line removed, `Applied` line present naming `fecbd0431b` — verified by grep.

## Trailers / receipts

`Test-Change:` trailers on the test commit for both changed test files. `akrogon verify` green on head `951f730cc8`. No grants, no covered operations.

## Findings

None. The recorded-argv pass in the zero-match branch is within the design's "the reader refuses at the point of use" interpretation and strengthens criterion 1's inferred-selection coverage.

## Verdict

ready
