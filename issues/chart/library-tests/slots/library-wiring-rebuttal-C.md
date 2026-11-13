# Rebuttal C: library-wiring

## Changed my mind

1. Q1: names to glob. I re-ran A's probe myself in a scratch folder: `echo ./libs/*.test.ts` under `bun run` printed only the two top-level files, and `bun test --isolate ./libs/*.test.ts` ran 2 files, skipping a red `libs/sub/c.test.ts`. My recursion worry is gone. My 4a objection also falls: the intake itself names the class (`*.test.ts` files directly under `libraries/`), and auto-admission is already the repo norm (`hooks:selftest` passes `./.claude/hooks/tests` as a directory in `package.json`). D's 16-file glob run (206 s) costs the same wall time as my 11-file named run (205 s). Consequence: with the glob, my F5 guard-check proposal (listed under "Wider class") is no longer needed for this folder. Withdraw it.
2. Merge cost: D's logged 481 s core wall settles my P1. A 285 s appended script adds no wall time in a `--parallel` core. What remains is CPU contention and the flake watch, not a slower merge.

## Disagree

1. "All 11 pass at HEAD alone" is wrong as stated. The merged notes themselves record page-measure-runtime failing alone on A's, B's and C's first runs. It should read "pass alone on rerun".
2. Q2's "serial after `run-fixtures.ts`, so no extra browser concurrency in core" (tagged B,C): I never claimed this, and it is not true across entries. `framework:verify:core` runs its entries with `--parallel`, so the library files' Chromium runs beside other entries' browsers whenever it runs. Serial holds only against its own fixtures. That removes the stated concurrency advantage of appending over a new script. I still pick append, on the approved wording alone.
