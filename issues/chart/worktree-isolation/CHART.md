# Chart: worktree-isolation

## Destination
A leaf worktree's checks give the same result as a clean standalone checkout of the same commit; nothing outside the worktree can change a leaf's check result.

Route: lifecycle, debate no (operator 1a, 2026-10-10)

## Ownership and destinations (akrogon red-base-wait door, operator approved 2026-10-10)
- This chart solely owns: the store `~/.akrogon/worktrees/<repo>/<slug>` for every registered repo, the ancestor guard, migration and reconciler, the `akrogon base-run` verb, and the `worktree_root` line in both framework and akrogon issues/config.yaml.
- Leaves changing akrogon code (store, guard, reconciler, base-run, config default, akrogon config line) hand off to /home/ivan/Work/infra/akrogon issues/open/. Framework-only leaves (bunfig copyfile, binary boundary, fixture installs, run roots, sensor, framework config line) hand off to framework issues/open/.
- red-base-wait depends on base-run: caller supplies baseline commit, exact command, args and scope; fresh run every time, no reuse; returns log path and completion status. Per-test comparison and known-red judgment stay with the seat.
- main-health-from-framework is held as superseded. Do not build against held.yaml, `--red-on-base`, `hold-fix` or `unhold`.

## Forks taken
- [Boundary](forks/boundary.md): 1a root influence removed; 2a outside store `~/.akrogon/worktrees/<repo>/<slug>` with ancestor guard at every check; 3a temporary unblock done
- [Binary boundary](forks/binary-boundary.md): 1a exact-path load plus binary inside the canonical package; 2a C8 copies real source into a test-owned root; 3a every installing test uses a fresh root per run
- [Migration](forks/migration.md): 1a remove clean worktree, dispatch recreates at the store; 2a reconciler each pass removes unneeded clean reachable worktrees, reports the rest
- [Install sharing](forks/install-sharing.md): 1a copyfile backend in repo bunfig and the fixture-install helper; 2a no cache lock, cache identity pinned in outside-inputs
- [Outside inputs](forks/outside-inputs.md): 1a constructed check env from a declared list plus guard; 2a per-leaf .env file written at dispatch; 3a tool path and version recorded per attempt
- [Base rerun](forks/base-rerun.md): 1a akrogon base-run verb owns create, run, record and removal
- [Outputs](forks/outputs.md): 1a+2a strict: every run deletes its scratch, only logs and named evidence kept in the leaf folder, sensor fails on new leftovers
- [Disk stock](forks/disk-stock.md): 1a recording consumers deleted after each capture; 2a worktrees sparse without issues/; 3a one root .temp sweep

## Open forks

## Split (operator ok 2026-10-10)
akrogon issue worktree-isolation (akrogon issues/open/):
- check-env first. worktree-store (blocked-by check-env): store path, `~` expansion, default worktree_root, ancestor guard at create, check and merge check, stack build in store, sparse checkout without issues/.
- check-env: owns withSetup, run-check and the env: schema; constructed env for the whole check command, env and global-bunfig guard, per-run TMPDIR root in leaf scratch removed after the run, leafTemp root moved to ~/.akrogon/scratch, tool path and version per merge attempt.
- leaf-env-file (blocked-by check-env): per-leaf 0600 .env written at dispatch.
- worktree-reconciler (blocked-by worktree-store, check-env, base-run): reconciler and migration of old worktrees, dead run-root sweep, AKROGON_LEAF_TEMP_ROOT in akrogon tests.
- base-run (blocked-by worktree-store, check-env, leaf-env-file): the verb and the skill text swap to one command line.
framework issue worktree-isolation (framework issues/open/):
- copyfile-install: bunfig copyfile, shared fixture-install helper, fresh root per installing test.
- root-influence: optimizer exact-path load, C8 rewrite, detectRepoRoot refusal.
- check-scratch: writers to run roots, path-security guidance, leftover sensor.
- recording-consumers: one builder, delete after, archive without issues/.
Operator steps on main (door runs on approval): S1 framework issues/config.yaml worktree_root, setup copyfile, env list (after worktree-store, check-env, copyfile-install). S2 akrogon issues/config.yaml worktree_root (after worktree-store). S3 root reinstall copyfile (after copyfile-install). S4 root .temp sweep (after recording-consumers).
Needs sheet: empty (no keys, accounts or approvals).
Proofs: forks/proofs.md P1-P11.

## Fog
None.

## Off route
None yet.

Handed off 2026-10-10
