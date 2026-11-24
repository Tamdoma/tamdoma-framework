# Report: replay-install-link

## Base / head

- Prior base `cd021adb3d`, prior head `39cb235dd9`; refresh rebased onto `origin/main` `c49b7f2f4a` (AKROGON_BASE refreshed) → committed head `49d70762bdf885adb6c81775324852dbc4fb0830`, clean tree.

## Changed files and reasons

- `.claude/hooks/tests/_linked-install-helper.ts` (new, commit `922adc5b82` rebased): `writeLinkedInstallShim(folder)` writes executable `bun` shim — `install` links `<checkout>/node_modules` into cwd and exits 0 (`exit 1` on `ln` failure so it is loud), anything else execs `process.execPath`. Both paths embedded quoted.
- `.claude/hooks/tests/capture-review.test.ts` (`ea1b2d18b2`): shim folder `scratch/bin` first on the driver spawn `PATH`; `BUN_INSTALL_CACHE_DIR`, `homedir` and the load comment removed.
- `.claude/hooks/tests/capture-failure-mode.test.ts` (`c3ce4834f1`): `writeLinkedInstallShim(bin)` inside `prepareRoots`' existing `bin`; `realBunCache`, `BUN_INSTALL_CACHE_DIR` spread and cache comments removed; header names both shims.
- `.claude/hooks/tests/satellite-live-replay-cases.test.ts` (`49d70762bd`): shim under `<scratch>/bin` (removed by `afterAll`) first on the print-plan spawn `PATH`; stale selftest-in-core comment removed.

Delegated: U1 worker `6991ba5b` → `922adc5b82`; wave 2 workers `2851209`, `2ae2a44`, `5818120` → `ea1b2d18b2`, `c3ce4834f1`, `49d70762bd`. Reports: `implementation/worker-report-{1,2,3,4}.md`. Spawn-PATH audit: every `createReplayConsumer` path in the three files goes through a spawn env whose `PATH` prefixes the shim folder (T1 `spawnSync` env, T2 `prepareRoots` `bin`, T3 `Bun.spawnSync` env); no other spawn in the files reaches it.

## Done-criteria evidence (head `49d70762bd`, worktree clean)

Decoy: `bun` shim logging `"$@"` to `<decoy>/log` and execing real bun, first on outer `PATH`; tests launched by absolute `/home/ivan/.bun/bin/bun`. Marker `mktemp` per run. Script `/tmp/replay-link-proof.iMCpkM/run-proof.sh`, decoy `/tmp/replay-link-decoy.bd32M8`.

- C1+C2 T1: `akrogon run-check --name c123-t1-capture-review` → `check c123-t1-capture-review: 0 implementation/check-c123-t1-capture-review-1795466157349-2837278.log`. 1 pass 2.5 s; decoy-install-lines=0, log empty; find-newer empty; js-yaml present; status unchanged.
- C1+C2+C3 T2: `akrogon run-check --name c123-t2-capture-failure` → `check c123-t2-capture-failure: 0 implementation/check-c123-t2-capture-failure-1795466169233-2843859.log`. `clean-tree: yes` printed before the run (`git status --porcelain` empty); 3 pass 1.9 s — the clean branch ran, so the test's own `claude exited 1` assertions executed (bun prints no child output on pass); decoy-install-lines=0; find-newer empty; js-yaml present; status unchanged.
- C1+C2 T3: `akrogon run-check --name c123-t3-live-replay` → `check c123-t3-live-replay: 0 implementation/check-c123-t3-live-replay-1795466176466-2858310.log`. 8 pass 4.3 s; decoy-install-lines=0; find-newer empty; js-yaml present; status unchanged.
- C1 base side: P-decoy record in `issues/chart/merge-suite-truth/forks/replay-consumer-cost.md` — on HEAD `cd021adb3d` (leaf base at probe time) the same T3 decoy run logged `install --frozen-lockfile`; with the shim ahead of the decoy, nothing logged.
- C4 (four installs/verify removed): proven by C1 — decoy recorded zero `install` lines across the three files' spawns (T1 1, T2 2, T3 1 all shimmed).
- `akrogon verify` on `49d70762bd`: `verify leaf 49d70762bdf885adb6c81775324852dbc4fb0830: green` (wall ≈ minutes; receipt under `~/.akrogon/verify-passes/`).

Each proof <1 min. Rerun trigger: edits to helper or the three test files.

## Known limitations

- The shim links `node_modules` for any argv starting `install` (flags ignored) — matches the locked interface; only `bun install ...` first-arg calls reach it.
- `ln` failure exits 1; `createReplayConsumer` then throws its real install-failure error (deliberate loud failure).
- P-decoy/P-shim-all probe limits: probes ran scratch copies; the leaf's own evidence above covers the landed files.

## Unverified criteria

None.
