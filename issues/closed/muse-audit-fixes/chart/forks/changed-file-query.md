# Changed-file query

## Question
Q4 Should gitTrackedChanges become one git status call?

### Carries
Consumer .claude/workflow/scripts/git-executor.ts:165 filters and stages the set.

## Findings
(both) git-ops.ts:169-188 runs three commands. Default porcelain collapses untracked directories and prints renames as old -> new; a correct version needs --porcelain -z --untracked-files=all plus rename parsing, and one command has one failure outcome where three can return partial results.

## Taken
Operator 2026-09-14: "4a". P8 dropped. Foreclosed: the corrected-flag implementation as its own leaf.
