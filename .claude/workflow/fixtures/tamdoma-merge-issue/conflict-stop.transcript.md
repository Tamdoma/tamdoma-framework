# conflict-stop

## Scenario

Merge reaches a conflict where the framework evidence is insufficient for safe automatic resolution.

## Operator Actions

| action | covered_by |
|---|---|
| stop on an unsafe conflict with files left for review | conflict:stop |
| preserve the issue and branch after the failed merge | failure:preserve-issue-and-branch |
