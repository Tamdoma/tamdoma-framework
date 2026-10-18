# Brief 9: repair, each gate run's receipt is kept when first seen

## 1. Goal
Gate runs of one phase share one run directory (`gateRunDir`: `<deliverable_dir>/_variant-review`), so each run rewrites `repairs.json`. In live probe `.temp/pilot-trials/d5c645fdf9bc-probe-C7-20261016T163626797Z-d07d6b`:
- `content-verify-1` failed the plant with `unknown_proper_noun`.
- `content-verify-2` then rewrote `repairs.json` with zero repairs.
- The ledger reads receipts only when it collects. So at trial end, gate 1 read as `ok`, the probe was `undecided`, and the repair writer was not linked as a round.

## 2. Numbered acceptance criteria
1. Inside `collectAttempts` (`lib/satellite-trial-ledger.ts`), the gate receipt is archived before it is read:
   - For a handoff whose gate run dir holds a `repairs.json` with `gate_handoff_id` equal to the handoff id, copy that file once to `<captureDir>/gate-receipts/<handoff id>.repairs.json` when no copy exists yet.
   - `linksOf` reads findings only from that archived copy.
   - The signature of `collectAttempts` stays the same.
   - Pass `captureDir` into `linksOf` as needed.
2. A live `repairs.json` that fails to parse (half written) is not archived on that call. Do not swallow other errors. Read the bytes once, parse them, and write exactly those bytes into the archive.
3. `launchOrchestrator` (`lib/satellite-trial.ts`) takes an optional `onPoll?: () => void`, called once per poll tick before the end checks. An error thrown from it kills the session group and rethrows, the same as `endWhen`.
4. `runTrial` (`run-satellite-live-replay.ts`) passes `onPoll` for every trial kind. It calls `collect()`, and a `SyntaxError` (a half-written capture) waits for the next tick, the same as `probeDecided`.
5. The reproduction case "judgeProbe: a gate rerun overwriting the shared repairs.json keeps the first run caught" in `.claude/hooks/tests/satellite-trial-cases.test.ts` turns green. Every other case in `satellite-trial-cases.test.ts`, `satellite-trial-ledger.test.ts` and `satellite-trial.test.ts` stays green.

## 3. Read-first list
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (`gateRunDirOf`, `linksOf`, `collectAttempts`)
- `.claude/workflow/scripts/lib/satellite-trial.ts` (`launchOrchestrator`)
- `.claude/workflow/scripts/run-satellite-live-replay.ts` lines 1825 to 1870 (`collect`, `probeDecided`, the launch call)
- The three test files above
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
This brief owns only `lib/satellite-trial-ledger.ts`, `lib/satellite-trial.ts` and `run-satellite-live-replay.ts`. There is no prerequisite and no shared test resource. Do not start any live trial.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. A planned test that stays red is a mismatch you return to A. Exception: none.
- Do not overwrite an archived receipt. The first matching copy is the gate run's own.
- Add no broad try/catch and no fallback to the live file once a copy exists.
- Do not run `akrogon verify` or full suites.

Reasons: tests are locked, a later run must not erase an earlier verdict, and A owns the whole-suite proof.

## 6. Ordered steps
Dependencies are already installed in the worktree.
1. Make criteria 1 and 2.
2. Make criteria 3 and 4.
3. Run the commands and commit.

Advisory size: 3 files, under 12 turns.

## 7. Commands
- `akrogon run-check --name u9fix-tests -- bun test ./.claude/hooks/tests/satellite-trial.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/satellite-trial-cases.test.ts`
- `akrogon run-check --name u9fix-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
Done when both commands are green. Make one commit with the message `fix(pilot-trials): each gate run's receipt is kept when first seen` and no co-author line. Return the sha and cite each `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
