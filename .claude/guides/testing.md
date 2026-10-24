# Guide: Testing

## Cheaper-proof rule

A check moved out of a slower test must name the cheaper test that now proves it, and that cheaper test must be shown failing on a planted defect before it lands green.

A leaf that raises a heavy suite's time must paste the sorted `Done in` lines of its run into its plan.

## Merge-cost duty

At each merge the merge owner reads the completed run's slowest scripts and the new `akrogon flaky` entries, and records any new cost or flip with its log in the merge report.
