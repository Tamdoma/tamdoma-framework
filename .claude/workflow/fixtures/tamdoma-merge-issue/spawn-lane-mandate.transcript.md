# spawn-lane-mandate

## Scenario

Condensed fixture from the 2026-05-25 merge friction. Prefix drift, patch preservation, and announcement overflow stay named edge-case recipes; dirty-worktree entry and the post-merge two-commit cleanup are now covered by the auto-commit and finalize recipes after the NORMALIZE fold.

## Operator Actions

| action | covered_by |
|---|---|
| auto-commit dirty worktree state before merge | happy:auto-commit-if-dirty |
| reconcile three-way issue-prefix drift | D3 |
| perform the inline two-commit cleanup after merge | finalize:cleanup-commit |
| filter Windows CRLF stderr without hiding failure | D6 |
| capture and replay a patch across a reset | D7 |
| split an overlong broadcast instead of truncating it | D8 |
