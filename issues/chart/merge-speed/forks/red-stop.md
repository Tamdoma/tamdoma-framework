# Fork: red stop

Question: does a first red in core skip members not yet started?

## Findings

- verify-speed's destination keeps "every core script runs, every failure shown, non-zero exit" (verify-speed/CHART.md Destination); both levels use `--no-exit-on-error` (verify-speed/forks/verify-shape.md).
- C raised stopping unstarted members on a first red (map-C K4 O2) and recommended keeping current behaviour.
- Stopping early shows only the first failure, so a leaf with two breaks needs two merge reds and two fix rounds.

## Taken

O1 (operator, 2026-10-20, "o1"): every core script keeps running after a red; every failure shown. Reason: one fix round for all failures is worth more than a shorter red merge.
