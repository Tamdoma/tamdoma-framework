# foreign-dirty-normalize

## Scenario

NORMALIZE finds the primary `main` checkout dirty with foreign (other-issue) uncommitted changes that this run cannot attribute, so it stops with the exact non-interactive remedy command instead of committing or stashing foreign work.

## Operator Actions

| action | covered_by |
|---|---|
| stop on a foreign-dirty primary checkout and print the exact remedy | normalize:foreign-dirty-stop |
