# Report: denied-scan-single-pass

Serial-solo implement (plan wave 1, unit U1). Base `70541b90a`, head `85eff46c1`.
No refresh moved the branch: `origin/main` stayed `70541b90a` before and after.

## Changed files

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `reconcileDeniedDispatchesInState`
  collects candidates in record order, dedupes `(session_id, tool_use_id)` pairs per
  resolved calling transcript, runs one streamed pass per file via the new private
  `denialKindsForTranscript`, merges answers per session, then applies the unchanged
  per-record decision (isDenialKind → conflict WARN/keep → retire with
  `not_started:'denied'` evidence, claim release, window and record delete). A thrown
  read resolves nothing further for that file and leaves other files unaffected.
  `deniedToolUseKind` removed per plan D4.
- `.claude/hooks/infrastructure/hook-state.ts` — dropped the `deniedToolUseKind`
  re-export; no caller remains.
- `.claude/hooks/tests/close-attempt-records.test.ts` — four criterion tests and
  helpers (`dispatchRecord`, `resultEntry`, `writeTranscriptLines`, `opensFor`,
  `SINGLE_SESSION`), committed red-first in `6ff4247e2`.

One implementation-time catch: the first merge wrote `kinds.set(session, byId)`,
overwriting an earlier transcript's answers for the same session; the
two-transcript test (C3) went red on it and now passes with a per-session
`Map` merge.

## Proofs

- C1-C4 — `bun test --isolate ./.claude/hooks/tests/close-attempt-records.test.ts`
  on `85eff46c1`: 11 pass, 0 fail. `check impl-tests: 0`
  (`check-impl-tests-1792590589846-126609.log`). C1 observed `fs.openSync` calls on
  the shared transcript: 12 at base (`check plan-tests: 1`,
  `check-plan-tests-1792590467743-4145662.log`), 1 now.
- C5 — `bun test --isolate ./.claude/hooks/tests/slot-dispatch.test.ts
  ./.claude/hooks/tests/phase-advance-decisions.test.ts` on `85eff46c1`: 112 pass,
  0 fail in 5.18 s. `check c5-denied-files: 0`
  (`check-c5-denied-files-1792590598053-132267.log`).
- `hooks:typecheck` clean.
- `akrogon verify` on `85eff46c1`: green
  (`verify cheap: 0`, `check-cheap-1792590695306-232652.log`).

## Timing evidence (brief's closing note)

Temporary bun script (since deleted) seeded 46 same-session records over a
synthetic 64 MB transcript with 46 stamped ids spread through the file, and timed
one `reconcileDeniedDispatchesInState` on this host:

- parent `6ff4247e2` (per-record scans): 1877 ms — `check timing-old: 0`
  (`check-timing-old-1792590640808-212581.log`)
- head `85eff46c1` (single pass): 141 ms — `check timing-new: 0`
  (`check-timing-new-1792590631246-200806.log`)

## check.fix round 1

B handed over F1: the mixed batch's `sess-other` record had no transcript entry,
so removing the candidate session filter could not turn the case red — a
verification gap on criterion 2's other-session bullet.

Repair (commit `9e0429712`, test-only): `mixed-batch.jsonl` now carries
`resultEntry('tu-other', 'permission-rule', 'sess-other')`. Shown red on the
head before commit by removing the filter at `hook-state-tracking.ts`
(`check fix-f1-break: 1`, retired 2 not 1 — the foreign record retired),
green after restore (`check fix-f1-green: 0`, 11 pass). Product code is
identical to the reviewed fix commit.

Proof after repair: C1-C4 file rerun green on `9e0429712` (`check
fix-f1-green: 0`); C5's files and their inputs unchanged so `check
c5-denied-files: 0` stands; `akrogon verify` green on `9e0429712`
(`check-cheap-1792591016375-528378.log`). Reviewed head `85eff46c1` →
repaired head `9e0429712`; base unchanged `70541b90a`.

## Limitations

- Timings are single-run evidence on one host at 64 MB / 46 records, not a cap.
- The C1 spy counts `fs.openSync` calls on the transcript path; reads proceed
  sequentially through the fd, so one open equals one streamed pass.
