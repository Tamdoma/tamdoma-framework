# Final-shape check: merge-suite-truth / verify-load, slot B

Checked 2026-11-23 on HEAD `cd021adb3d`, bun 1.4.5, akrogon release `079d4447d9`. Two defects. The Q2 and Q5 cites hold.

## D1. Q3: the done-criterion cannot pass with the two named spawns

The P-851 command stays red after `capture-audit.ts:196` and `:313` change to `process.execPath`.

- The child of `:196` spawns `"bun"` again at `build-slice-technical-pack.ts:65` with no `env`, so it inherits the parent's env. The test's hand-built consumer has `env: {}` (`backlink-capture-seeds.test.ts:24`), so that env is `BUN_OPTIONS` only, with no `PATH`.
- Proof (free, local, no edit): `bwrap --dev-bind / / --ro-bind /dev/null /usr/bin/bun /usr/bin/env -i BUN_OPTIONS=--preload=<trap> <copied bun> build-slice-technical-pack.ts <scratch root>`. This is the `:196` spawn as it would run after the fix. Result: exit 1, `TypeError: undefined is not an object (evaluating 'mapper.stderr.trim')` at `build-slice-technical-pack.ts:69`. With the system bun visible the same command exits 0.
- The chain ends there. `build-page-inventory.ts` run the same way exits 0 with `outcome: merged`.
- P-851 does not observe `:313`. `backlink-capture-seeds.test.ts` calls `seedTechPack` only. `promotePriorRun` is not exported and runs only in the paid capture driver (`capture-audit.ts:627-633`), where `createReplayConsumer` copies `process.env` with `PATH` kept (`STRIPPED_ENV_VARS`, `satellite-replay-consumer.ts:63`). So `:313` does not fail by the #851 mechanism on HEAD, and no kept or one-time proof in the shape covers it. Its child has the same inherited spawn at `promote-deliverable.ts:37`.
- This corrects my own R4. I wrote that the class exists only at `:196` and `:313`. The class is every `"bun"` spawn reached under an env with no `PATH`, which includes children that inherit it.

Change needed: the leaf names `capture-audit.ts:196` and `build-slice-technical-pack.ts:65` as the pair P-851 proves. `:313` and `promote-deliverable.ts:37` are either dropped from the leaf or kept as same-class changes with the report stating no proof runs them.

## D2. Q1: a third test dies with `materializeFramework` and is not named

`verify-history-free.test.ts` test `scratch marker writes preserve the installed source marker` calls `materializeFramework` directly (`:143`). It tests only that helper (review F2), so it must be deleted with it or the file stops compiling. The shape names one deleted test in that file and says the door reads "both deleted test bodies" against their leaf briefs. The door's read should include this one.

No other defect: the two Q1 history readers are the only ones in the `test:satellite-content` paths, and B R1, R2, R3 and R5 are stated as written.
