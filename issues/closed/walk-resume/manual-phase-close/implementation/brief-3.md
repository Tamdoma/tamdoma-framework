# U3 sub-brief — blueprint-call.md drive/abort wording

Worktree: `/home/ivan/.akrogon/worktrees/framework/manual-phase-close-u3` (created detached at leaf HEAD `7e82c7b524e03d6377d933ba1818d2908e2674eb` by A).
Leaf: manual-phase-close, unit U3 of plan.md. Plan decisions covered: D8, D10.

## 1. Goal

Update the blueprint-call runbook so the operator's own checkpoint answers drive the caller's armed manual gate after the callee returns or after an abort. The caller's call phase is now a real checkpoint; the runbook must say the approval (or skip) is an operator answer on that armed gate, in D8's words.

## 2. Numbered acceptance criteria

1. Drive Rule step 2 names `CHECKPOINT OVERRIDE: SKIP` verbatim as the operator's decline answer on the caller gate.
2. Drive Rule step 8 says approval follows restoring the caller — wording where `approv...` and `after` appear in one sentence with `return` or `restor` near it (the planned wording is: "Restore the caller workspace and caller phase after the callee final-phase step commit finishes. Record an excursion summary for the caller return checkpoint, then clear `blueprint_call: null`. The caller's armed checkpoint is answered by the operator's approval after the return, which advances the caller to its next phase; `CHECKPOINT OVERRIDE: SKIP` records the call skipped and advances the same way.").
3. Abort Rule names `CHECKPOINT OVERRIDE: SKIP` verbatim as the operator answer resolving the caller's armed call gate with a `skipped` outcome, for both the fresh-run and parked-run paths.
4. `bun test` on `.claude/hooks/tests/manual-phase-close.test.ts -t 'C6 runbook'` goes from red to green on your commit.

## 3. Read-first list

- `.claude/workflow/orchestrator/blueprint-call.md` — the file you edit (Drive Rule + Abort Rule sections).
- `.claude/hooks/tests/manual-phase-close.test.ts` — the `C6 runbook` test is the executable check; read only that test block.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path: `.claude/workflow/orchestrator/blueprint-call.md` only. U4's worker edits only blueprint files; no shared paths. Consumed output: none.

Edits (per plan.md unit U3):

- Step 2: append the operator-instruction sentence — if the operator declines, the answer on the caller gate is `CHECKPOINT OVERRIDE: SKIP` — while keeping the existing prose about offer-checkpoint presentation and `skipped_phases` on the next caller handoff.
- Step 8: extend with the sentence pair from criterion 2 (armed gate answered by operator approval after the return; `CHECKPOINT OVERRIDE: SKIP` records skipped and advances the same way).
- Abort Rule: add that the operator's `CHECKPOINT OVERRIDE: SKIP` on the caller's armed call gate resolves it `skipped` for both the fresh-run branch and the parked-run branch (the parked path is in phase-reconcile's scope; the runbook just names the same operator answer).

No other runbook sections change; the step numbering stays.

## 5. Do-not, reasons and exceptions

- Do not edit any blueprint file or test file: a red planned test that is not `C6 runbook` stays red (its product change lands in U4) and is reported as expected-red, never fixed by editing the test; the exception is a revised brief from A.
- Do not rewrite the drive/abort steps beyond the named sentences: review checks scope against plan.md; the exception is a revised brief from A.
- Do not add a new section or heading: the test slices between `## Drive Rule`, `## Abort Rule`, `## Related Runbooks`; the exception is a revised brief from A.
- Restated: stay inside `blueprint-call.md`, keep the edits additive sentences in the three named spots, and return a mismatch if the test needs wording outside this scope.

## 6. Ordered steps

1. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree (dependency install before tests).
2. Read `blueprint-call.md`; read the `C6 runbook` test in `.claude/hooks/tests/manual-phase-close.test.ts`. (≈1 file)
3. Apply the three edits of section 4.
4. Run the targeted test (section 7); confirm `C6 runbook` is green. The other 11 tests in that file stay red — expected, U4 owns them.
5. Commit only `blueprint-call.md` with a descriptive message.

Advisory size: 1 file, well under 10 turns.

## 7. Commands

```sh
cd <worktree>
bun install --frozen-lockfile --backend=copyfile
akrogon run-check --name 'u3-runbook-test' -- bun test --timeout=30000 .claude/hooks/tests/manual-phase-close.test.ts -t 'C6 runbook'
```

Cite the printed `check u3-runbook-test: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

Done when: `CHECKPOINT OVERRIDE: SKIP` appears in the drive section and the abort section, drive step 8 carries the approval-after-return sentence pair, and `check u3-runbook-test` exits 0 on your commit.

This commit changes no file matched by `src/test-files.ts` path rules (blueprint-call.md is a runbook), so no `Test-Change:` trailer applies — confirm `git show --stat` names only the runbook.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
