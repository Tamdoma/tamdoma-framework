# clean-ff

## Scenario

Clean fast-forward merge for a Tamdoma framework issue with no reference-index drift.

## Operator Actions

| action | covered_by |
|---|---|
| resolve the managed worktree target | happy:resolve-worktree |
| handle dirty worktree entry if present | happy:auto-commit-if-dirty |
| merge the worktree branch | happy:merge |
| push the merge result | happy:push |
| send the framework update handoff | happy:broadcast |
| remove the worktree and delete the merged branch | happy:cleanup |
| report the compact happy-path result | happy:report |
