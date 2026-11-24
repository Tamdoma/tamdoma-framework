# Leaf draft review: merge-suite-truth, slot B

Checked 2026-11-23 on HEAD `cd021adb3d`, bun 1.4.5. Probes: free, local, no checkout edit, scratch removed. Four disagreements. None changes a mechanism.

## D1. replay-install-link, criterion 1: the proof cannot show that no install ran

The criterion says "no `bun install` copy runs in them". The proof is "the three tests pass" plus a read of the `PATH` line. Both hold when the shim is never reached.

- The tests pass with real installs too. T2: 1 pass in 2.4 s with two real installs, 1 pass in 1.7 s with the shim (my final-shape check).
- A broken shim is silent. Probe: a `bun` file without the exec bit, first on `PATH`, then `Bun.spawnSync(["bun","--version"], { env: process.env })`. Result: the real bun answers `1.4.5`. A wrong mode, or the folder added to the wrong env object, gives a green test that still copies 1.5 GB.

Change: the criterion 1 proof adds one report observation per test, with no file edit, so T2's clean tree holds. Start the test by absolute bun path with a decoy folder first on the outer `PATH`. The decoy `bun` appends its arguments to a log and execs the real bun. The decoy log must hold no `install` line.

Probe on T3's driver command:
- HEAD, no shim: exit 0, decoy log holds `install --frozen-lockfile`.
- Link shim ahead of the decoy: exit 0, no decoy log written.

So the observation is red on the base and green on the taken shape.

## D2. history-free-without-rerun, `readiness.yaml`: the proof command names a file that does not exist

`command:` reads `bun .claude/workflow/scripts/schema-producer-gate.ts`. `ls` fails on that path. The gate is `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` (`GATE` in `verify-history-free.test.ts`).

Change: correct the path in `readiness.yaml`. The design's Leaf architecture line names the script without a folder and can take the same path.

## D3. history-free-without-rerun, design: the "Open for the plan" on the marker is already answered

The design leaves open "whether the gate needs the marker committed or only present on disk". Probe: scratch repo as the design describes it, gate run by absolute path with that repo as cwd, three env cases each.

| Marker | With `origin/HEAD` | Without it | Blank `AKROGON_BASE` |
|---|---|---|---|
| on disk, not committed | exit 0, `skipped: true` | same | same |
| committed | exit 0, `skipped: true` | same | same |
| absent | exit 0, no `skipped` key | exit 1 `UsageError` | exit 1 `UsageError` |

The reason text is the same in all six skips: `installed consumer: .claude/installed-release is a regular file and no base was supplied`.

Change: replace the open line with the fact that the marker on disk is enough. The absent row shows the minimal repo keeps the test's strength: without the marker `expectSkip` fails in every case.

## D4. history-free-without-rerun, brief What: two file headers will describe deleted tests

The brief orders a header rewrite only for `verify-history-free.test.ts`. The other two headers list the deleted proofs as items:

- `chrome-label-context.test.ts`, header item (b): "contexts for batches and routes that write no chrome copy are byte-for-byte the base build's output".
- `writer-contract-context.test.ts`, header item (c), second half: "the untouched routes and a prose-less batch stay byte-for-byte the base build's output".

Change: What adds that each of the two headers drops the item for its deleted test. The surfaces are already owned.

## No disagreement

- **seed-test-caller-env.** The criterion's exact command, run in place on HEAD, gives 0 pass 1 fail at `backlink-capture-seeds.test.ts:29`. A scratch copy with the env change passes with all four keys that `createReplayConsumer` strips set to junk values (1 pass, 5 expects), so the unstripped env changes nothing. The tag crediting me with "the seed chain reads no env key" is correct.
- **replay-install-link, criterion 3.** A leaf worktree can be clean after a commit. The one live worktree (`mockup-content-syncs-every-string`) shows only four modified tracked code files, no lifecycle files.
- **Pins.** No file outside the owned surfaces names the deleted tests, and only `package.json` names `test:satellite-content`. `selftest-timings.json` lists T2 and T3 only as ordering hints for `bun test --timings`.
