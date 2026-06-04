# disjoint-commit-normalize

## Scenario

NORMALIZE sees `main` move after the merge run starts. It stops only when the committed movement overlaps the run write set; otherwise it re-baselines the worktree branch onto current `main` and proceeds.

## Operator Actions

| action | covered_by |
|---|---|
| re-baseline and proceed when committed `main` movement is path-disjoint | normalize:disjoint-commit-rebaseline |
| stop when committed `main` movement overlaps a run-write-set path, naming the offending path | normalize:overlap-stop |
