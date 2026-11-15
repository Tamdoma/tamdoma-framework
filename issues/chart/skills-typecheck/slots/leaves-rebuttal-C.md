# Rebuttal: backlog-and-leaves Q2, slot C

Disagreements only.

## Wrong fact

- E7 and the pitfalls call `verify-variant-parity.ts`, `cf-setup.ts` and `verify-secret-env-index-shared.ts` untested (D). All three have an existing runnable proof the fixes leaf can name. `package.json` has `test:variant-parity` running that file's own `--self-test` mode (5 self-test references in the file). `test:cf-workers-setup` runs the setup test folder, and its one test file names `setup-core`, which imports `cf-setup`. `validators:verify-secret-env-index` runs the wrapper that imports the shared file, which also has a `verify-secret-env-index-self-test.ts` sibling. Line-by-line diff reading is still fine, but it is not the only proof for these three. Evidence: source, `package.json` scripts and import grep, 2026-11-14.

## Attribution

- E4 tags the write-profile line numbers (edits at 60 and 419 to 534, errors at 142, 143, 171) as (B,C,D). C verified only that the emdash-routes worktree edits the file. The line numbers are B,D work. Evidence: source, my leaves notes vs merged E4, 2026-11-14.

## Disagreement held within the two-leaf shape

- If fixes run as units of one leaf (B,D), the unit cut should keep four units (cf-setup, `_shared`, satellite, rest), not D's U3 lumping satellite with the build and audit singles. The satellite files share domain types (`SatelliteNetworkConfig` appears in dilutor-opener's error; `predeploy-dilutor-swap` imports `dilutor-opener`) and their proofs are the satellite test scripts, while the rest are unrelated singles at 3 errors or fewer with per-file proofs. A mixed U3 is the one unit its worker and checker cannot focus. Evidence: measured import scan and error messages, my notes 2026-11-14; merged E7.

## Now agree with the other side

- Leaf count: agree with (B,D) on two leaves. My config-first leaf only exists to give parallel fix leaves one landed config; with fixes as units of one leaf, that leaf carries the config in its own diff and proves `tsc -p` exits 0 in its worktree, so the separate config leaf and the other three fix lifecycles buy nothing except a longer window before the switch. Six leaves withdrawn.
