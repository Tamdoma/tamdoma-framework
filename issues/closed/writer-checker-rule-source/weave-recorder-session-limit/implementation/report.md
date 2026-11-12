# Implementation report: weave-recorder-session-limit

Serial-solo run (every plan wave holds one unit): A implemented the plan itself; no workers, no sub-briefs.

## Changed files

- `.claude/workflow/scripts/record-fixture-weave.ts` — required `--max-sessions <n>` in `parseArgs` (whole number 1–24, usage exit 2); `SessionBudget.launched`/`maxSessions` with the `launched + 1 > maxSessions` check inside `guardBatch` (create + repair) and `judgmentSession` before each launch; `GRANT` renewed to the 2026-11-11 literal; `captureCommand(n)` writes the limit into `recording-meta.json`; usage text and header comment.
- `.claude/hooks/tests/fixture-weave-recorder.test.ts` — committed first in the plan pass: new usage rows (missing/invalid/out-of-range `--max-sessions`, old grant literal), batch-pool-ceiling case, usage loop pins `RECORDER_TEST_FAILURE=session` for launch safety.
- `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` — committed first in the plan pass: `runRecorder` gains a params argument, green cases pass `--max-sessions 4` and assert `capture_command`, three session-limit trip cases, copy-judgment-ceiling case.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — `## Recorded inputs` command shape and `## Command inventory` line carry `--max-sessions` and the 2026-11-11 literal.

## Base and head

- Base (`AKROGON_BASE`): `d41fd0ce3f062f52158fe65d0539473eee82e8c5`; `origin/main` still at the base after the implement-refresh fetch — no rebase needed, no conflicts.
- Head: `568b25117c` (product + README) on top of `ccdd4ed50a` (tests).

## Commands and results

All run at plan.synthesis on the committed head; unchanged since, so the greens stand (implement-end rerun rule: nothing changed after `568b25117c`).

- `check recorder-usage-guards: 0` — `bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder.test.ts -t 'usage refusal'`, 13 pass (criteria 1, 4).
- `check recorder-green: 0` — `bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'clears co-attributed'` (criteria 2, 4).
- `check recorder-limit-trips: 0` — `bun test ... -t 'session limit trips'`, 3 pass (criterion 3).
- `check recorder-ceilings: 0` — batch-pool and judgment-ceiling cases (criterion 5).
- `check recorder-full-files: 0` — both recorder test files whole, 28 pass.
- `check plan-typecheck: 0` — `bun run hooks:typecheck`.
- Red records in `plan.md`: `check plan-red-usage`, `plan-red-green`, `plan-red-trips`, `plan-red-ceilings` on the unmodified recorder; `check plan-red-batchside-violation`, `plan-red-judgment-violation`, `plan-red-batchceiling-violation`, `plan-red-judgmentceiling-violation` as temporary-edit proofs; `check plan-red-create-violation2` green on real code.

## Criteria

1. Usage refusals — green (`recorder-usage-guards`, head `568b25117c`).
2. Known-good recording under the limit — green (`recorder-green`, same head; `capture_command` contains `--max-sessions 4`).
3. Deliberate break per session kind — green (`recorder-limit-trips`, same head): create trips at job 2/`--max-sessions 1`, repair at the second `guardBatch`, judgment at the second `judgmentSession`; fixture bytes and scratch asserted unchanged.
4. Grant literal + README — old literal refused (`recorder-usage-guards`), new literal accepted (`recorder-green`); README text updated.
5. Existing ceilings — green (`recorder-ceilings`, same head).

## check.fix round 1 (2026-11-11)

B's F1: create preflight reserved the counter over all jobs before `runBatchChunk`, so a run needing `n+1` create sessions launched zero, contradicting criterion 3's "launches exactly as many sessions as the limit allows".

- Branch refreshed first: rebased `589deedc79+45439565cd` onto `origin/main` `ffa7d3117b` (a sibling leaf `chrome-label-owner` had landed); prior base `d41fd0ce3f`, new base `ffa7d3117b`, prior reviewed head `568b25117c`, handed-off head `c3035cc554`.
- Plan correction: `## Implementation notes` dated 2026-11-11 corrects D2/D7 toward the locked criterion (guards at the launch point).
- Test correction commit `3e942daee7` (`Test-Change` trailers cite criterion 3 via review-B F1): mocks drive `seams.launch` and stub `launchSkillSessionAsync`; create trip expects `['verify','batch']`, batch ceiling expects 22 launches.
- Fail-before evidence: `check checkfix-red-create: 1` (`['verify']` ≠ `['verify','batch']`) and `check checkfix-red-ceiling2: 1` (0 launches, preflight trip) on the pre-fix head.
- Fix commit `c3035cc554`: `guardBatch` moves into the `seams.launch` wrapper (`batchSeams(budget)`) — both ceilings and the limit trip at the actual launch; `judgmentSession`'s limit check moves to immediately before `launchChecked`; the preflight loop is deleted.
- Pass-after: `check checkfix-green-trips: 0` (3 trip cases), `check checkfix-green-ceilings: 0` (both ceilings), `check checkfix-full-files: 0` (28 pass), `check checkfix-typecheck: 0`, `akrogon verify` green on `c3035cc554`.

## Known limitations / unverified

- The limit on a real (paid) session is unproven until `finding-remedy-records` and `satellite-writer-contract` run; their grants stop on it. All launches in proof are the tests' stand-ins.
- One `claude` process was spawned unplanned during plan-pass debugging (scratch preload left `launchChecked` real); killed before any dispatch, no grant existed, nothing consumed. Recorded in `plan.md` notes.
