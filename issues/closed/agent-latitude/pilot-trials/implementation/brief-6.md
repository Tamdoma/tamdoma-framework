# Brief 6: repair, a session that returns before the segment ends is a trial stop

## 1. Goal
brief.md and design.md (pilot leaf-draft review 2a) count a trial that stops before the end of content-verify, for a reason other than trial setup, as one repair round. Live probe `.temp/pilot-trials/f6d60ecde31f-probe-C7-20261016T150239731Z-85e20b` returned at `content-writing` with an unanswered refused attempt (`log-collision`). Its receipt still shows `end: returned`, `rounds: 0` and no `trial-stop` ledger line, because the runner passes a stop to `buildLedger` only for `time-limit` and `no-result` (`run-satellite-live-replay.ts:1866`).

## 2. Numbered acceptance criteria
1. `lib/satellite-trial.ts` exports `trialStopReason(o: { end: TrialEnd['end']; finalPhase: string | null; probeDecided: boolean }): 'time-limit' | 'no-result' | 'returned-before-segment-end' | null`.
   - It returns `end` for `time-limit` and `no-result`.
   - For `returned`, it returns `returned-before-segment-end` unless the final phase has left the segment (`segmentLeft`) or the probe was decided. A null phase counts as not left.
   - For `grace-kill`, it returns null (grace starts only after the segment was left or the probe was decided).
2. `buildLedger`'s `stop.reason` type accepts the same three reasons.
3. In `runTrial` (`run-satellite-live-replay.ts`, around lines 1863 to 1884):
   - Compute `finalPhase` before the ledger.
   - Judge the probe on `buildLedger(attempts, null)` (a trial-stop line never makes a hit).
   - Build the written ledger with `trialStopReason({ end: end.end, finalPhase, probeDecided: probe outcome is 'caught' or 'escaped' })` as the stop.
   - `rounds` and the written `run-ledger.jsonl` use that ledger.
   - A non-probe trial has `probeDecided: false`.
4. The reproduction case "a session that returns before the segment ends, with no probe decided, is a trial stop" in `.claude/hooks/tests/satellite-trial.test.ts` turns green. Every other case in `satellite-trial.test.ts`, `satellite-trial-ledger.test.ts` and `satellite-trial-cases.test.ts` stays green.

## 3. Read-first list
- `.claude/workflow/scripts/lib/satellite-trial.ts` (`segmentLeft`, `TrialEnd`, `launchOrchestrator`)
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (`buildLedger`, `countRounds`)
- `.claude/workflow/scripts/run-satellite-live-replay.ts` lines 1795 to 1920 (`runTrial`)
- `.claude/hooks/tests/satellite-trial.test.ts` (the new case)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
This brief owns only `lib/satellite-trial.ts`, `lib/satellite-trial-ledger.ts` and `run-satellite-live-replay.ts`. There is no prerequisite and no shared test resource. Do not start any live trial.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. A planned test that stays red is a mismatch you return to A. Exception: none.
- Do not change `launchOrchestrator`'s end values. A planned test expects `returned` from a session that returns at `network-plan`.
- Add no broad try/catch and no fallback.
- Do not run `akrogon verify` or full suites.

Reasons: tests are locked, and A owns the whole-suite proof.

## 6. Ordered steps
1. Install deps with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Make criteria 1 and 2.
3. Make criterion 3.
4. Run the commands and commit.

Advisory size: 3 files, under 10 turns.

## 7. Commands
- `akrogon run-check --name u6fix-tests -- bun test ./.claude/hooks/tests/satellite-trial.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/satellite-trial-cases.test.ts`
- `akrogon run-check --name u6fix-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
Done when both commands are green. Make one commit with the message `fix(pilot-trials): a session returning before the segment ends records a trial stop` and no co-author line. Return the sha and cite each `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
