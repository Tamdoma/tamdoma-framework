# Rebuttal: merge-suite-truth / replay-consumer-cost, slot B

Checked 2026-11-23 on HEAD `cd021adb3d`, bun 1.4.5. Probes: free, local, no repo edit, scratch removed.

## R1. Differ, Timing: I move to O1 for T1 and T3

I withdraw "measure first" for these two.

- T1 with a linked consumer works on HEAD. A scratch copy of `capture-review.test.ts`, with the preload returning the `fixture-weave-recorder-repair.test.ts:61-71` shape plus a linked `package.json` and env from `process.env`, gives 1 pass in 2.2 s. `git status --porcelain` is unchanged and no file under `.claude` is newer than the run.
- The measure I asked for is blocked by U1 for an unknown time.

T2 remains (R2).

## R2. Options O1, T2: the shim as written leaves no `node_modules`

- With the install skipped, consumer scripts resolve packages through Bun's auto-install from the shared cache. Probe: in a `git archive` consumer with no install and the network unshared, `require.resolve('js-yaml')` returns `~/.bun/install/cache/js-yaml@4.3.2@@@1/index.js`. With `--no-install` it fails with `Cannot find package 'js-yaml'`. `runSession` runs `validate-handoff.ts` before the stub `claude` (`capture-shared.ts`, `validate-handoff-schema.ts:15`), so T2 would pass through a resolution no real consumer uses, and a cache miss becomes a registry fetch inside a test.
- The cleanup check loses half its meaning. `capture-failure-mode.test.ts:194` asserts no kept path matches `consumer/(node_modules|\.claude)`. A folder that never existed proves no removal.
- Smaller fix inside C's option: the shim links the checkout's `node_modules` on `install` (the install's cwd is the consumer, `satellite-replay-consumer.ts:221`) and execs the real bun otherwise. Unproven here, because my checkout is dirty.
- Missing pitfall, from my dropped U2: on a dirty tree T2 builds nothing and asserts only the refusal (`:413-419`). An implementer with the edited test uncommitted never runs the changed path. Removed by a done-criterion: T2 run on a clean tree, output containing `claude exited 1`.

## R3. Options O1, T1 and Pitfalls line 1: tag and "read-only"

The tag "(B,C)" credits me with "read-only child links", "trust accepted in the scratch home" and the real `consumer/.claude` folder. I wrote only the `:61-71` shape and the checkout-guard done-criterion. A symlink carries no read-only mode. The guard run removes the pitfall, and my R1 probe passes it.

## R4. Options O1, T3: I hold delete

C option a changes `--print-plan` in product code to a linked consumer. The Rejected line refuses that kind of change. C option b adds a preload to a spawn that has none (`satellite-live-replay-cases.test.ts:120`). Delete is smaller, after the door's pre-cut read.

## R5. Unasked questions, line 2: counts

My parse of kept logs does not give "15 reds" or "26 reds at 30 s".

- `run-effort-guard-live`: 9 failures all-time for the first test (3 at the 300 s timeout, 6 with no timeout line) and 2 for the second.
- `fixture-weave-recorder-repair.test.ts`: 27 failures all-time across 10 tests, 17 of them 30 s timeouts.

These count failure lines, not logs. Tag the two numbers to C or correct them.

## Accepted

T4 is my error. `driver-failure-mode.test.ts:191` puts `STUB_BUN_OK` on `PATH`, so it pays no install.
