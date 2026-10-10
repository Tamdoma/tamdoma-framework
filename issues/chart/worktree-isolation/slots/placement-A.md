# Placement fork notes, slot A, 2026-10-10

Blind: B and C notes not read.

## Probes (better-than-training, 2026-10-10, scratch under $CLAUDE_JOB_DIR/tmp, removed)
- P1 barrier: an empty node_modules plus package.json between leaf and root does not stop the walk; the leaf still resolved the root package (Bun).
- P2 symlinked store: real leaf dir outside, `repo/issues/worktrees` a symlink to it. Bun (`createRequire(import.meta.url)` and `require`, run by symlink path and from a symlinked cwd) and Node `require` did not reach repo/node_modules; import.meta.dir reported the real path. `rg --files` and `find` at the repo root did not descend into the symlink.
- P3 Bun auto-install: with no node_modules in any ancestor and auto-install on, Bun fetched the public npm package `foo` instead of failing. framework bunfig.toml sets no [install] auto. Leaves normally have node_modules after setup, so this triggers only for an uninstalled or deleted install.

## Systems view
- Stocks: S1 root node_modules contents. Inflows: every root install (manual, door probes, setup wrapper when a configured check runs at the root, a new dependency in package.json). Outflow: none. It only grows. S2 live worktrees (13 in framework). S3 stopped leaves and base-red holds. S4 written rules ("do not install at the root").
- Balancing loop B1: check -> defect -> repair -> check. Goal: works in a clean checkout of the commit. Sensor: the check run in the leaf worktree. Today the sensor reads "clean checkout + S1", so it errs both ways: false red (C8 today) and false green (a leaf borrowing a root package it never declared). Every option that keeps leaves under the root keeps the sensor biased and needs a second balancing loop to hold S1 at a safe level (a rule or guard on root installs). That loop has no outflow to work with and depends on people and agents remembering, so it erodes. I broke it today.
- Reinforcing R1 (bad): false red -> base-red hold -> repo merge turn held -> queue grows -> bigger batches and longer-lived leaves -> more drift and more reds.
- Reinforcing R2 (bad): false green -> undeclared dependency merges -> consumer breaks -> fix leaves -> more load.
- Fixing the sensor (leaf env = clean checkout) cuts R1 and R2 at the source. Adding a canary turns isolation itself into a measured target: akrogon preflight plants a sentinel package above where leaves live and proves a fresh leaf cannot resolve it, so a regression is caught before any seat runs.

## Q2 pick
Store outside every checkout (2a), plus the canary in akrogon preflight, plus checks run with auto-install disabled (P3). Reason: it removes S1's influence without any rule to keep; one location for seats, merges and base runs, so base-red verdicts stop disagreeing with seat runs. Cost: one migration and a docs/scripts sweep.
Symlinked store (N3) is the same physical move with `issues/worktrees/<slug>` kept as a path. It gives the "does not move" experience and P2 shows it isolates. Cost: one more moving part, since recorded paths, git worktree paths and process cwd (getcwd returns the real path) disagree; akrogon compares recorded paths (next.ts recorded-path mismatch refusal). Worth it only if in-repo paths matter to the operator.

## Rejected
- N1 keep root node_modules empty: the root runs hooks and scripts that need deps; the rule is the one that failed.
- N2 barrier: P1, does not work.
- N4 move the main checkout into a container (bare layout): moves every path you and tools use, larger than moving leaves.
- N5 copy per check: doubles disk and install time per check.
- N6 resolver interception: unproven for imports, createRequire and child runtimes.
- N7 isolated linker: root direct deps stay visible.
- N8 hermetic tests only: needed (missing-dep-proof fork) but leaves the class.

## Pitfalls
- Auto-install fetch from npm when a leaf lacks node_modules: removed by running checks with auto-install disabled (bunfig `[install] auto = "disable"` or `--no-install`), a done-criterion.
- Canary must test the real resolution chain on canonical paths, not a path-name rule.
- Recorded-path mismatch if N3 is chosen: akrogon must record and compare canonical paths.

## Questions the fork does not ask
- Do base-red reruns (now under /tmp) move into the same store so all three runs share one environment?
