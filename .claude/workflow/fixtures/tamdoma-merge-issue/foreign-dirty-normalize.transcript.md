# foreign-dirty-normalize

## Scenario

NORMALIZE finds the primary `main` checkout dirty with foreign (other-issue) uncommitted or untracked changes. It proceeds when the foreign work is path-disjoint from the issue's run write set, and stops only when a foreign change overlaps a run-write-set path.

## Operator Actions

| action | covered_by |
|---|---|
| proceed past a foreign-dirty `main`, ignoring path-disjoint foreign work | normalize:foreign-tolerated |
| stop when a foreign change overlaps a run-write-set path, naming the offending path | normalize:overlap-stop |
