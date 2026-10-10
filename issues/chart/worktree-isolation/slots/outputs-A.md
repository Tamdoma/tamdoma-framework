# Fork notes: outputs, slot A, 2026-10-10

## Stock
- du 2026-10-10: selected-check/.temp 21 GB (ten `size-fit-*` dirs at 2.9 GB), root .temp 7.7 GB (proof-34b 7.8 GB apparent), other worktrees 32-239 MB, emdash-offer-join-u7 1.3 GB.
- size-fit: makeSizeFitCopy (.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts:19-30) does `mkdtemp(<repo>/.temp/size-fit-)` and copies the whole `.claude` tree; removal is the test's afterAll (slot-render-fit.test.ts:105-108). A killed or timed-out run skips afterAll, leaving 2.9 GB. Ten leftovers = ten killed runs.
- Inflow: tests and proofs writing under `<repo>/.temp` (20+ test files grep), by mkdtemp or fixed names. Outflow: in-process afterAll or rmSync only; worktree removal (migration 2a) for leaves; nothing for the root checkout.
- Class: same as base reruns, cleanup lives in the process that can be killed.

## Pick: akrogon gives each check run its own output root and removes it after the run
The check wrapper (outside-inputs 1a) sets TMPDIR to a fresh per-run dir under the leaf scratch and removes it when the command exits, whatever the exit. Tests write their scratch under os.tmpdir(), not `<repo>/.temp`. Where a test needs repo-relative resolution (size-fit copies rely on repo-paths markers), it copies into os.tmpdir() the markers it needs. Migration 2a's reconciler removes a per-run dir whose run is gone. Reason: the outflow moves out of the killable process into the runner, for every test at once. Cost: one dir create/remove in the wrapper; a framework change moving `.temp` writers to os.tmpdir() (20+ files, mechanical), and the leaf scratch is tmpfs, so large copies use RAM: size-fit's 2.9 GB copy would need to shrink (copy only what the fixture reads) or the per-run root sits in the store on btrfs.

## Rejected
- Per-leaf cap: deletes evidence by size, not by ownership.
- Keep until worktree removal: 21 GB inside one live leaf today.
- Fix size-fit only: next writer repeats it.

## Pitfalls
- Outputs a seat must keep as evidence (logs): written to the leaf folder, as base-run does.
- Root checkout .temp: not a leaf; the root's checks use the same wrapper, so the same per-run root applies; proof-34b is a one-time delete.
