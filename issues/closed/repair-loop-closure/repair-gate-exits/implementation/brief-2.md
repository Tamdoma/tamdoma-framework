# Sub-brief 2: checkGateRule refusal pointer suffix

## 1. Goal

Implement plan.md D3 for leaf `repair-gate-exits`: `.claude/workflow/scripts/advance-phase.ts` `checkGateRule`'s `lists N repair unit(s)` refusal keeps its text and gains a suffix pointing at the Repair Lane exits paragraph; the gate outcome is unchanged.

## 2. Numbered acceptance criteria

1. Both returns that produce `gate ${from} did not accept: ${found.path} lists N repair unit(s)` — the live-repairs line inside the retired-scope branch and the no-retirement line after it — append the suffix `; exits by cause: Repair Lane, .claude/workflow/orchestrator/parallel.md`.
2. No other string in `checkGateRule` changes; no behavior, ordering or exit changes. `accept()` and the `OPERATOR_DISPOSITION` prints are untouched.
3. The planned criterion-3 test turns green: `gate: a repairs refusal keeps the repair-unit text and ends with the Repair Lane pointer` in `.claude/hooks/tests/failure-path-close.test.ts` (test already committed on the lane — never edit it; red on the old code, must pass after this change).

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule` (lines ~769–845): the two refusal returns are the only changes.
- `.claude/hooks/tests/failure-path-close.test.ts` — the new case at the file end (assertions it must satisfy).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/workflow/scripts/advance-phase.ts`: append the suffix inside both refusal template strings. Build the suffix once — either a `const` beside `checkGateRule` or the literal appended in both strings, whichever is the smaller readable diff.
- Owns: `advance-phase.ts` only.
- Worker worktree created at leaf HEAD `58ba30dd6`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is red or wrong is a mismatch returned to A, never fixed in the worker worktree.
- Do not change the refusal's existing wording — "keeps its current text" is the criterion; the suffix appends, never rewrites.
- Do not touch other refusal strings in the function — only the two `lists N repair unit(s)` returns.
- Never run `git stash`: every worktree shares one stash. To set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` then make the unit's returned commit once.
- A mismatch with these requirements is returned to A with evidence and the smallest brief correction, not worked around.

Restated: exactly two string appends in one file, no test edits, no behavior change; exceptions only through a revised brief from A.

## 6. Ordered steps

1. Read `checkGateRule`; confirm exactly the two return sites.
2. Apply the suffix to both.
3. Run the targeted test (below); confirm the criterion-3 case passes and the file's other 30 cases stay green.
4. Commit.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Run this targeted command and keep output via `akrogon run-check --name <label> -- <cmd>`:

`bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts`

(Run `bun install --frozen-lockfile --backend=copyfile` in the worker worktree first if `node_modules` is absent.)

## 8. Done-when, evidence and report

Done when both returns carry the suffix, the targeted test file is fully green (31 pass / 0 fail), and the diff touches only `advance-phase.ts`. Commit on the detached HEAD and return the commit id plus the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
