# Brief 8: repair, every trial stop adds exactly one round

## 1. Goal
design.md (pilot leaf-draft review 2a) says that a trial stopping before the end of content-verify, for a reason other than trial setup, counts the stop as one repair round. `buildLedger` (`lib/satellite-trial-ledger.ts`) adds the `trial-stop` line only when some refused or failed attempt is unanswered.

Live probe `.temp/pilot-trials/f6d60ecde31f-probe-C7-20261016T163628714Z-d17fed` returned at `content-prep`. It stopped to ask the operator a question while every ledger attempt was `ok`, and its receipt shows `rounds: 0`.

## 2. Numbered acceptance criteria
1. `buildLedger(attempts, stop)` with a non-null `stop` always appends exactly one `trial-stop` line.
2. The line's `skill`, `phase` and `session` come from the last unanswered attempt when one exists, else from the last line.
3. With no lines at all, use `skill: 'trial'`, `phase: null`, `session: ''`.
4. The diagnostic still states the unanswered count.
5. The reproduction case "a trial stop with no unanswered attempt still adds exactly one trial-stop round" in `.claude/hooks/tests/satellite-trial-ledger.test.ts` turns green. Every other case in `satellite-trial-ledger.test.ts`, `satellite-trial-cases.test.ts` and `satellite-trial.test.ts` stays green.

## 3. Read-first list
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (`buildLedger`, `countRounds`)
- `.claude/hooks/tests/satellite-trial-ledger.test.ts`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
This brief owns only `lib/satellite-trial-ledger.ts`. There is no prerequisite and no shared test resource. Do not start any live trial.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. A planned test that stays red is a mismatch you return to A. Exception: none.
- Add no broad try/catch and no fallback.
- Do not run `akrogon verify` or full suites.

Reasons: tests are locked, and A owns the whole-suite proof.

## 6. Ordered steps
Dependencies are already installed in the worktree.
1. Make the change.
2. Run the commands and commit.

Advisory size: 1 file, under 6 turns.

## 7. Commands
- `akrogon run-check --name u8fix-tests -- bun test ./.claude/hooks/tests/satellite-trial.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/satellite-trial-cases.test.ts`
- `akrogon run-check --name u8fix-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
Done when both commands are green. Make one commit with the message `fix(pilot-trials): every trial stop adds exactly one round` and no co-author line. Return the sha and cite each `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
