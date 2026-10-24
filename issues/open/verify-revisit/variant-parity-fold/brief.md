# Brief: variant-parity-fold

## What

The injected-browser proof in `.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts` folds into `test:variant-parity` (`.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`), and the standalone test no longer runs. `runParity` replaces its fixed 200 ms waits with waits on page conditions, after the cause of the recorded exit-11 flips is diagnosed, and a parity failure shows its report.

## Why

The standalone test repeats the self-test's injection seam with its own browser work (48 s variant-parity time in rest-d), and runParity is the most frequent flaky entry: child exit 11 means parity was nonzero, but the report is hidden and the waits are fixed sleeps.

## Done-criteria

1. `test:variant-parity` shows that `runParity` uses an injected browser and launches none of its own, turns red on a planted own launch, and importing the module launches no browser (B F6); the standalone shared-browser test file is deleted; `implementation/report.md` records the wall of `test:audit-design-impeccable` and `test:variant-parity` before and after on this host with revision and load. The full-run before is the kept clean verify log `check-verify-1792859803083-2861540.log` (387 s, 2026-10-24); the full-run after is this leaf's own merge verify, which the door reads (C X1).
2. A parity failure prints the variant and the differing values, not only exit 11.
3. `implementation/report.md` names the cause of the exit-11 flips from at least one kept log or a diagnostic reproduction with the report now shown, before any settle wait changes; if the cause stays unproved, the report says so with the evidence tried and the settle waits stay (B F5).
4. When the cause implicates the incidental settle sleeps, each former settle point waits on a named page condition, recorded `wait` actions in parity records keep replaying, and the self-test parity cases keep their verdicts and turn red on a deliberate break of the parity compare (B F4, C).
