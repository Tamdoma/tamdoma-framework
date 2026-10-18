# Upgrade replay

## Question
Q-replay (#275): how does the upgrade test answer Wrangler the way the pinned version does?

## Findings
The test answers every call with `bookmark: bk-1` and a hand-written SQL file (`dev-build-emdash/test/upgrade.test.ts:407-415`). run-upgrade sends `d1 time-travel info <db> --json` (`run-upgrade.ts:743`) and `d1 export <db> --remote --output <path>` (`:746`), both recorded (`dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/cases.json:12`, `:14`). `p3-d1-export` shares its argv with the FTS failure case (`:13`). The recorded JSON also matches the text regex (`run-upgrade.ts:665-675`), so the plain replay does not prove the JSON branch (A,B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md). B's rebuttal: none.

1. The test runner answers from the recordings through `_shared/scripts/recording-replay.ts`, naming the `p3-d1-export` case, letting replay write the SQL, and failing an unknown argv. Call and order tracking stay (A,B).
2. A labelled synthetic variation escapes one bookmark character as JSON (`\u002d`), so only real JSON parsing yields the right bookmark. The rollback expectation uses the recorded bookmark (B).
3. The text fallback in `parseBookmark` stays. Recordings are not edited (B).
4. Rejected: keeping the hand-typed answer (A,B), adapting the fleet fake whose `text` returns a string (B: wrong return type).

## Proofs
- 2026-10-17, B (P5 in [map B](../slots/forks-map-B.md)): `replayRecording` on the EmDash pin returned the recorded JSON bookmark, `p3-d1-export` wrote 416 bytes with exit 0, and an unknown D1 argv failed `recording-missing`. Limits: committed recordings only, no live Wrangler call needed.
