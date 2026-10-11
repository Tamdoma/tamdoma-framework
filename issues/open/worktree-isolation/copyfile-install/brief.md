# Brief: copyfile-install

## What
Every framework install copies files instead of hardlinking them into Bun's shared cache, and every test that installs or removes packages does it in a fresh root it creates for that run and deletes after.
- Repo `bunfig.toml` gains `[install] backend = "copyfile"`, covering the root checkout and every worktree.
- One shared fixture-install helper creates a fresh root, installs with `--backend=copyfile`, adding `--frozen-lockfile` only when the fixture has a `bun.lock` (hero-small-h1, action-activation and version-migration have none and keep a plain copyfile install), and removes the root after the run (B).
- C8's sibling installers move to that helper: csp-spine (its test and live-worker-proof), the emdash-kit and declared-surfaces e2e specs, and the mpa-navigation, hero-small-h1, action-activation, lead-trigger, version-migration and motion-probe run.js fixtures. The "skip if node_modules exists" pattern and the fixed fixture node_modules folders go away.

## Why
A hardlinked install shares inodes with the cache, so a test that writes, renames or deletes inside node_modules changes every other install on the machine. Fixed fixture folders keep a stale install across runs and let one run see another run's packages. On btrfs a copyfile install reflinks most files: a small install showed 0 B exclusive (P5), and the full framework lockfile showed 76.13 MiB exclusive of 1.20 GiB, written at install time (P7) (B).

## Done-criteria
1. An install in the repo, run with `--backend=copyfile` (the flag `setup` in issues/config.yaml carries), produces files with link count 1 (not hardlinked to the cache). bunfig.toml carries no `[install] backend` key because bun 1.4.2 ignores it.
2. Each converted fixture installs into a root created for that run, outside every checkout, and that root is absent after the run, on success and on failure.
3. No converted fixture keeps a node_modules folder inside the repo between runs, and none skips its install because a folder already exists.
4. The added time per converted fixture is measured against its current warm run (csp-spine baseline 64-66 ms) and recorded in the implementation report. A fixture found slow is reported to the operator with 3b (lockfile-fingerprint reinstall) as the fallback for that fixture only.
