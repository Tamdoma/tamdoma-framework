# residue-sweep

## Scenario

After a successful merge, finalize performs the inline two-commit cleanup and reconciles the merged leaf's `SERIES.md` row, then the residue sweep classifies leftover issue roots and deletes only the provably merged ones while keeping and logging every pending or unknown root.

## Operator Actions

| action | covered_by |
|---|---|
| perform the inline cleanup-commit ordering after merge | finalize:cleanup-commit |
| reconcile the merged leaf row in SERIES.md | series:reconcile |
| sweep only MERGED residue and keep/log PENDING or UNKNOWN roots | sweep:merged-residue |
