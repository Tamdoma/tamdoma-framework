# Brief: replay-install-link

## What

Add `.claude/hooks/tests/_linked-install-helper.ts`, exporting one function that writes an executable `bun` shim into a given folder. On `install` the shim links the checkout's `node_modules` (target path quoted) into its working folder and exits 0. Every other call execs `process.execPath` with the same arguments. Three tests put that folder first on the `PATH` of the driver spawn that reaches `createReplayConsumer`:

- T1 `capture-review.test.ts` "satellite record keeps the prior fixture when the verifier exits nonzero". Its preload stays as it is.
- T2 `capture-failure-mode.test.ts` "capture-verify.ts --case record keeps failure evidence at caller and default holders", through `prepareRoots`' existing `bin`.
- T3 `satellite-live-replay-cases.test.ts` "print-plan builds the recorded research inputs before planning".

Delete the load comments at T1 and T3 that describe the install, and the `BUN_INSTALL_CACHE_DIR` plumbing that fed the real install at T1 and T2 (`homedir`, `realBunCache` and their comments, with imports only they use), since no install reads the cache once the shim runs (C). The 300 s and 480 s limits stay.

## Why

#849's failing log shows T1 and T3 timing out beside the nested rerun in `hooks:selftest`. Each of the four real installs these tests run (T2 runs two) writes 71,728 files and 1.5 GB of `node_modules` as copies into the tmpfs run folder, about 6 GB per merge verify, shared as RAM and I/O pressure with every neighbour test. No assertion in the three tests reads `node_modules` or the lockfile. `git archive`, `tar`, `git init`, trust, every driver step and cleanup stay real.

## Done-criteria

1. T1, T2 and T3 pass with their consumers' `node_modules` a link to the checkout's, and no `bun install` copy runs in them. Proof: the three tests pass, and in the leaf report each test is run once by absolute bun path with a decoy folder first on the outer `PATH`, whose `bun` appends its arguments to a log and execs the real bun; the decoy log holds no `install` line for any of the three. On the base the same run logs `install --frozen-lockfile` (B,C; B probed both on T3's driver).
2. The checkout is untouched by the three runs. Proof, in the leaf report: before each run a marker file is taken, and after it `find node_modules -newer <marker> -not -type l` in the checkout prints nothing, `node_modules/js-yaml/package.json` exists and `git status --porcelain` is unchanged.
3. T2's clean-tree branch runs. Proof, in the leaf report: `git status --porcelain` is empty right before `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` passes.
4. Structural cost removed: four `bun install --frozen-lockfile` copies per merge verify. Proof: criterion 1.
