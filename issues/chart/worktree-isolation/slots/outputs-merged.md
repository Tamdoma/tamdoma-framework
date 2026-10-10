# Outputs merged notes, 2026-10-10

Sources: slots/outputs-{A,B,C}.md.

## Stock
- selected-check/.temp: 17.5 GiB apparent, 49.5 MiB exclusive on btrfs; size-fit copies reflink, 0 B exclusive each (C btrfs du). The "21 GB" is apparent size (C). Sizes vary 1.2-2.9 GB apparent (B E4). One copy carries 2.5 GB of dev-build-astro test tree present at copy time (B E5).
- Root .temp/proof-34b: 6.54 GiB exclusive, operator proof roots cited by tracked recordings and reviews, not check output (C, B E6).
- /tmp is tmpfs: a copy there is real RAM (A,C).

## Flows (A,B,C)
- Inflow: tests writing under `<repo>/.temp` (C: 44 files, 5 unbounded mkdtemp sites: size-fit-copy.ts:20, csp-spine.test.ts:172, verification-gates.test.ts:41,:703, verify-network.ts:1266; fixed subdirs elsewhere). 294 test files already use os.tmpdir().
- Outflow: in-process afterAll only. Killed runs skip it; leftover times match red size-fit runs (C).
- Fixed shared subdirs let two runs delete each other's tree (B E8, C P2).

## Pick (A,B,C): checks write scratch under an akrogon-owned root, never the worktree
Where slots differ:
1. Owner unit. C: the existing per-leaf TMPDIR scratch (next.ts:413) with its existing outflows (emptied at dispatch with no live tab next.ts:400, removeLeafTemp, migration 2a reconciler); writers move to mkdtemp under os.tmpdir(). A, B: a fresh per-run root the check runner creates and removes after every run.
2. Scratch filesystem. C: move the leafTemp root from /tmp to `~/.akrogon/scratch/...` on btrfs so copies reflink. B: persistent suitable storage. A: same concern.
3. Sensor. C P6: selftest fails when the worktree's `.temp` gained entries during the run.

## Rejected (A,B,C)
Per-leaf cap; keep until worktree removal; wipe `.temp` at check start; TMPDIR change without moving writers (B O5).

## Pitfalls
- Evidence a reviewer needs goes to the leaf folder before scratch removal (B D3, A).
- size-fit copies only the closure it needs (B R6).
- Per-slot TMPDIR so peer seats never share scratch (C Q-c).
- Root proof-34b is operator-owned evidence, not this fork (C Q-b).
