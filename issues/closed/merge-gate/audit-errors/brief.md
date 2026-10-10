# Brief: audit-errors

## What
The audit satellite-network fixture runner (test/run-fixtures.ts) prints, for each failed fixture, the thrown message and stack, or the failed condition's label when the fixture fails without throwing. This covers every site that returns 'fail' (about 20 swallow sites, :3290 is one), ideally through one helper, and the final summary (:3770) (C), keeps cleanup in finally and keeps collecting every failure before the non-zero exit.

## Why
5 audit fixture failures across 3 merge bounces have no recorded cause because the runner returns 'fail' without the error and prints names only (#207). Shared browser state is a suspect that cannot be confirmed or ruled out without those errors.

## Done-criteria
1. A fixture that throws prints its fixture name, error message and stack, and a fixture that fails a condition without throwing prints its name and the failed condition. The runner continues with the remaining fixtures and exits non-zero naming every failed fixture. (C)
2. Fixture cleanup still runs after a thrown fixture (no staged temp state left behind).
