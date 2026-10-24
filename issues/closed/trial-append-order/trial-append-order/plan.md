# Plan: trial-append-order

## Decisions

- D1: `collectAttempts` orders attempts by the index of the capture's first `segment-guard.jsonl` line (matched on `tool_use_id`), not by capture mtime. The guard (`trial-segment-guard.ts`) appends exactly one line per Skill call, allow or deny, before it decides, so the log is the call-order record.
- D2: A capture with no guard line is reported in `incomplete` with new reason `no-guard-line` and is placed after every guarded attempt, in capture-file-name order — a deterministic placement that no consumer may read as call order. `IncompleteEvidence.reason` gains `'no-guard-line'`.
- D3: `Attempt.at` stays the capture mtime; `phase` keeps its last-guard-line semantics; `admitted` still needs `posttool-<id>.json`. Refusal sources, `linksOf`, `archivedCopyOf`, `answersAttempt`, `buildLedger`, `countRounds` are unchanged.
- D4 (design open question 1, answered): the trial guard appends one line for every captured Skill call, before or at call time. A missing line is therefore an evidence gap, handled by D2, never a guessed order.
- D5 (design open question 2, answered): a call with several guard lines orders by the first line's index.
- D6 (design open question 3, answered): `run-satellite-cadence-capture.ts` does not call `collectAttempts` and does not consume its order; it only lists the guard script in `CAPTURE_MACHINERY`. No change needed there.
- D7: criterion 1 is already proven by the existing self-test `a repair dispatched from the first gate run answers it after a gate rerun overwrites the shared repairs.json` (red on base). The leaf adds one ledger test covering criteria 2 and 3 and adds guard lines to the four existing ledger tests that assert `incomplete` exhaustively or rely on call order, so the suite states the real contract.

## Read first

- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` — `collectAttempts` sort at line ~194; `IncompleteEvidence` at line 19.
- `.claude/workflow/scripts/trial-segment-guard.ts` — append site and line shape.
- `.claude/hooks/tests/satellite-trial-ledger.test.ts` — `pretool`/`posttool`/`blockLine` helpers, scratch layout.
- `.claude/hooks/tests/satellite-trial-cases.test.ts:196` — the existing red criterion-1 test.
- `.claude/workflow/scripts/run-satellite-live-replay.ts:1975-2075` — consumers: `run-ledger.jsonl` order, `incomplete_evidence` receipt field, `judgeProbe`/`countRounds`.

## Interfaces

- `IncompleteEvidence.reason`: `'no-block-line' | 'multiple-block-lines' | 'no-guard-line'`.
- `collectAttempts` signature unchanged; `attempts` array order becomes guard-log order.
- `checkTrialReceipt` (`satellite-trial.ts:284`) checks field presence only — no schema update needed.

## Waves

Only the lib change remains, so the implement run is serial-solo and A implements it directly.

- W1-U1 `.claude/workflow/scripts/lib/satellite-trial-ledger.ts`: build a first-guard-line index per `tool_use_id` from the already-read `guardLines`; sort captures by it; push `no-guard-line` for captures absent from it (D2). Update the file-header comment to name guard-log order.

Tests already committed on the branch in this pass (842c1a2ab, before product code): `.claude/hooks/tests/satellite-trial-ledger.test.ts` — new test plus `guardLine` helper and guard lines in the tests that assert `incomplete` or order. The commit carries the `Test-Change` trailer.

## Done-criteria → observation

- DC1: repair stays linked to its failed gate run after a rerun overwrites the shared repairs envelope; round counted once.
  - Test: existing case in `.claude/hooks/tests/satellite-trial-cases.test.ts` (unmodified file).
  - Command: `bun test .claude/hooks/tests/satellite-trial-cases.test.ts`
  - Observes: `buildLedger` over real `collectAttempts` output sets `tu-r1.answers = tu-v1` and `countRounds = 1`. Catches the product failure directly: with mtime order the repair can precede its gate and get `answers: null`. Size: seconds. Rerun trigger: any edit to `satellite-trial-ledger.ts`, `satellite-trial-cases.ts`, or replay scripts; `hooks:selftest` replays it inside `framework:verify`.
- DC2: attempts reach `buildLedger` in guard-log order on tied and inverted capture mtimes.
  - Test: new case in `.claude/hooks/tests/satellite-trial-ledger.test.ts` setting capture mtimes explicitly against guard-log order.
  - Command: `bun test .claude/hooks/tests/satellite-trial-ledger.test.ts`
  - Observes: returned `attempts` and the `buildLedger` line order equal guard-log order while mtimes tie and invert. Size: seconds. Same rerun trigger.
- DC3: no mtime ordering; `Attempt.at` keeps the capture mtime.
  - Same test and command as DC2: the inverted-mtime case can only pass if mtime is not the sort key; `at` assertions pin each attempt's capture mtime. Size: seconds. Same rerun trigger.

## Design open questions answered

See D4, D5, D6. No credential or `Missing:` env value is required (`akrogon status` shows none).

## Red evidence recorded in this pass

- DC2/DC3: `akrogon run-check --name 'criterion-2-3-ledger-order' -- bun test ./.claude/hooks/tests/satellite-trial-ledger.test.ts` → `check criterion-2-3-ledger-order: 1`, log `implementation/check-criterion-2-3-ledger-order-1792696110661-2345349.log`. 13 pass, 1 fail: the new case receives `['tu-1','tu-2','tu-3','tu-9']` because old code sorts by capture mtime; expected `['tu-2','tu-3','tu-1','tu-9']`.
- DC1: `akrogon run-check --name 'criterion-1-repair-answers-gate' -- bun test ./.claude/hooks/tests/satellite-trial-cases.test.ts` → `check criterion-1-repair-answers-gate: 0`, log `implementation/check-criterion-1-repair-answers-gate-1792696113220-2345634.log`. 10 pass. The existing self-test is the criterion's proof but is timing-sensitive: it only goes red when the repair and gate captures tie or invert on mtime, so a pass here records no intended red for a pre-existing test (plan.synthesis compares only planned tests' intended red).
