# Design: upgrade-replay

## Binding decisions, verbatim

### Upgrade replay
Verbatim from [upgrade-replay](../../../../chart/test-paths-with-spaces/forks/upgrade-replay.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/test-paths-with-spaces/slots/forks-merged.md). B's rebuttal: none.

1. The test runner answers from the recordings through `_shared/scripts/recording-replay.ts`, naming the `p3-d1-export` case, letting replay write the SQL, and failing an unknown argv. Call and order tracking stay (A,B).
2. A labelled synthetic variation escapes one bookmark character as JSON (`\u002d`), so only real JSON parsing yields the right bookmark. The rollback expectation uses the recorded bookmark (B).
3. The text fallback in `parseBookmark` stays. Recordings are not edited (B).
4. Rejected: keeping the hand-typed answer (A,B), adapting the fleet fake whose `text` returns a string (B: wrong return type).

## Proofs
- 2026-10-17, B (P5 in [map B](../../../../chart/test-paths-with-spaces/slots/forks-map-B.md)): `replayRecording` on the EmDash pin returned the recorded JSON bookmark, `p3-d1-export` wrote 416 bytes with exit 0, and an unknown D1 argv failed `recording-missing`. Limits: committed recordings only, no live Wrangler call needed.

### Other test-paths-with-spaces decisions
Excluded: owned by the sibling leaves file-url-paths, preload-argv.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the committed Wrangler 4.143.1 recordings (`.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/`), real output from the pinned version.
- Synthetic, labelled: the JSON-escape variation, applied through replay's result in the test, never by editing recordings.
- Deterministic code and tests, so no live run.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-emdash/test/upgrade.test.ts` runner (`:407-415`) and its rollback expectation (`:767`).

Literal interfaces: `replayRecording` (`recording-replay.ts:68-173`), the EmDash pin `dev-cf-workers-deploy/data/wrangler-emdash-version.txt`, `UpgradeRunnerResult` (`run-upgrade.ts:483-490`), cases `p3-d1-time-travel-info` and `p3-d1-export`.

States and their consumers: none persisted. Consumer: `recoveryPoint` (`run-upgrade.ts:738-750`).

Exclusions: production `parseBookmark`, the backup-store helpers the test already replaces (`upgrade.test.ts:443-445`), recordings.

Dependencies: none.

Open for the plan: none.
