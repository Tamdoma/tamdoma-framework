# Brief: parallel-selftest

## What
hooks:selftest runs with `--parallel=N`, N below the core count, chosen from one `--timings` run. The change is kept only if the leaf measures a shorter full framework:verify with no shared-state failures. Otherwise the leaf ends with the measurement recorded and selftest unchanged.

## Why
hooks:selftest runs about 3600 tests in one sequential lane before core starts, about 180 s of every leaf check and every merge. Consumes check-scratch (scratch roots owned per run, so parallel tests do not share checkout state) and playback-to-core (the only real-browser test leaves selftest, so higher load cannot flake it).

## Done-criteria
1. hooks:selftest with the chosen N passes three consecutive times on the leaf head.
2. The change is committed only when full merge verification gets faster with no shared-state failures, measured before and after on the same machine and revision. Otherwise the leaf ends with the measurement recorded and selftest unchanged. (B,C)
3. A deliberately failing selftest case still makes hooks:selftest exit non-zero under --parallel, and the other cases still run.
