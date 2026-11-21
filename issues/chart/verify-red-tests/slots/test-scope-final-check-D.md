# Final-shape check: test-scope, slot D, 2026-11-20

Checked on main `a8273211f1`. Paths are under `.claude/`. One defect, one correction.

## D1. Defect: proof (i) cannot pass reliably for `capture-failure-mode.test.ts`

`runCapturePair` in `hooks/tests/capture-failure-mode.test.ts` samples `worktreeDirty()` once (`git status --porcelain` on the real checkout). It then spawns the driver with `cwd: repoRoot`. The driver makes its own check in `createReplayConsumer` and throws `DirtyWorktreeError` (`workflow/scripts/lib/context-acceptance-consumer.ts`). The case `VERIFY_CAPTURE.name + ' keeps failure evidence at caller and default holders'` asserts one of two branches from the sample: `dirty-worktree`, or `claude exited 1` with kept evidence.

A writer that creates and removes untracked files during the run changes the state between the sample and the driver's check. The test then asserts the wrong branch and fails. Removing the `gitWatch` snapshot does not remove this second whole-checkout read.

Options:

- O1 word proof (i) per file: untracked and ignored writers for `driver-failure-mode.test.ts` and `recorder-proof-isolation.test.ts`, an ignored-path writer only for `capture-failure-mode.test.ts`. Record the `worktreeDirty` race as a known residual in the leaf design.
- O2 remove the race too. That changes what the case proves and widens the leaf.
- Pick O1.

I did not check whether the driver's dirty check counts ignored files. The leaf must confirm that before it relies on the ignored-path writer.

## C1. Correction: proof (ii) already exists

`hooks/tests/run-with-checkout-guard.test.ts` holds cases for a tracked write, a new untracked file, a new `.spec/` file, a new ignored file, and `hooks:selftest runs under the checkout guard`. The leaf observes (ii) by running that file. It needs no new planted-write test.

## No defect

- Q1 file and function names.
- Q2 proof lines.
- Staleness by hash. The driver records `sha256(gitShowAtRevision(manifest.revision, stage.gateRel))`, so a live-file hash compares like for like.
- Leaf list. The two leaves share no file.
