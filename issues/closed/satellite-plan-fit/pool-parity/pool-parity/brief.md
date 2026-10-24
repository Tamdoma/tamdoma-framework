# Brief: pool-parity

## What
`build-pools` validates candidate pools before freeze in build mode, and `--check` validates frozen pools, both through page-draw-preview and dilutor-fit's eligibility, so each fails exactly when network-plan's draws would fail. It reports every independently checkable failure and the first failed dependent draw, with later dependent draws marked blocked. After all draws succeed it lists every page-level fit shortage. EMPTY and no-write behavior stay (A,B).

## Why
The check validates schema and totals through a copied model with citation need 0 (`build-pools.ts:338`, `:354`), so pools pass the check and then fail the plan (#282, #285).

## Done-criteria
1. Pools network-plan accepts pass the check.
2. A pool network-plan refuses for group capacity fails the check naming the same site, need and have, with later dependent sites blocked.
3. A page fit shortage fails naming page, subject, need and candidates, with every shortage listed.
4. For the cases in 1 to 3, the check's exit agrees with network-plan's exit on the same inputs.
5. A candidate pool that fails in build mode writes nothing.
6. EMPTY and no-write cases keep their results.
