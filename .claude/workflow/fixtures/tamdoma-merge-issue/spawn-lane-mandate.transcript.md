# spawn-lane-mandate

## Scenario

Condensed fixture from the 2026-05-25 merge friction. CRLF stderr filtering and announcement overflow stay named edge-case recipes; dirty-worktree entry and the post-merge two-commit cleanup are covered by the auto-commit and finalize recipes after the NORMALIZE fold.

## Operator Actions

| action | covered_by |
|---|---|
| auto-commit dirty worktree state before merge | happy:auto-commit-if-dirty |
| perform the inline two-commit cleanup after merge | finalize:cleanup-commit |
| filter Windows CRLF stderr without hiding failure | D6 |
| split an overlong broadcast instead of truncating it | D8 |
