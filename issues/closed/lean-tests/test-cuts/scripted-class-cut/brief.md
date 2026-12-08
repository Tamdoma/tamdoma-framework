# Brief: scripted-class-cut

## What

Delete the files the operator approved at handoff (cut-rule 1a, split 3a): wording and source-shape pins, one-off proof runners nothing names, and tests no script runs, as listed in the design, with any script line that ran only them and any fixture only they read. A listed file that no longer matches its class predicate on the leaf's base stays and is reported. Write one ledger per class in the implementation report.

## Why

Cut-rule 1a step 1: script-decided classes go first, in one leaf alone, with one operator approval of predicates, counts and samples (given 2026-12-04, split 3a).

## Done-criteria

1. Every approved file that still matches its class predicate is gone, with every script line that ran only those files and every fixture only they read (deletion run recorded); no other test file is deleted or edited; retained exceptions are listed with the reason.
2. The report holds one ledger per class: the failure the class could catch, what still catches it, and the accepted gap.
3. No surviving code references a deleted file: `bun run hooks:typecheck` passes on the leaf head, and a `git grep` for each deleted file's name over `*.ts`, `*.js`, `*.mjs`, `package.json` and `tsconfig*.json` outside `issues/` finds nothing outside the deleted set; recordings and `selftest-timings.json` are not counted.
4. Each deleted test file has one `Test-Change` line citing the class approval.
