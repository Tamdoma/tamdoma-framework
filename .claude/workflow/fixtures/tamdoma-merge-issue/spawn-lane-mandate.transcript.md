# spawn-lane-mandate

## Scenario

Condensed fixture from the 2026-05-25 merge friction: prefix drift, main movement, dirty worktree entry, patch preservation, and announcement overflow all remain operator-visible.

## Operator Actions

| action | covered_by |
|---|---|
| rebase a worktree branch that is behind main | D1 |
| auto-commit dirty worktree state before merge | D2 |
| reconcile three-way issue-prefix drift | D3 |
| abort when main moves mid-session | D4 |
| defer two-commit cleanup semantics to merge-audit-remediation | D5 |
| filter Windows CRLF stderr without hiding failure | D6 |
| capture and replay a patch across a reset | D7 |
| split an overlong broadcast instead of truncating it | D8 |
