# Outputs inside worktrees

## Question
Q1. Checks write large ignored outputs inside the worktree (selected-check/.temp: ten size-fit runs, 2.9 GB each, 21 GB). What owns and removes them while a leaf is alive: fresh run root deleted after each run (as binary-boundary 3a does for installs), a per-leaf cap, or keep until the worktree goes (migration 2a)?

### Carries
- migration Taken 2a (worktree removal when not needed). binary-boundary Taken 3a (fresh root per installing run). Root .temp/proof-34b 6.5 GB.
- slots/migration-C.md Q-a, Stock.

## Findings
Sources: slots/outputs-{A,B,C}.md, outputs-merged.md, outputs-rebuttal-{B,C}.md. better-than-training throughout (inspected code and measurements, 2026-10-10). No outside practitioner source: the question is this repo's own test layout.

- Real size (btrfs filesystem du, 2026-10-10): selected-check/.temp 17.54 GiB apparent, 49.5 MiB exclusive. All worktrees 26.35 GiB apparent, 7.30 GiB exclusive. Root .temp/proof-34b 6.54 GiB exclusive. The Question's 21 GB and migration's 31 GB were apparent sizes. size-fit copies reflink on btrfs (C).
- Exclusive bytes are not the whole cost: shared extents, metadata and later writes remain (B F3). Copies on tmpfs /tmp are real RAM (A,C).
- Inflow: 44 test files write under `<repo>/.temp`, 5 unbounded mkdtemp sites (size-fit-copy.ts:20, csp-spine.test.ts:172, verification-gates.test.ts:41,:703, verify-network.ts:1266). path-security.ts:98-108 tells scripts outputs "must target /.spec/ or /.temp/" (C R2).
- Outflow: in-process afterAll only. SIGKILL skips afterAll and any runner finally (C R1 probe).
- Fixed shared names let two runs delete each other's tree. A per-leaf or per-slot TMPDIR alone does not fix it, a unique parent per run does (B F2, B E8).
- Converged unit (A,B,C after rebuttals): a fresh per-run root the check runner creates and removes, placed inside the per-leaf scratch so the existing sweeps (next.ts:400, :731-735, migration 2a reconciler) back it up. B F1: those sweeps spare live leaves, so the reconciler also removes run roots whose recorded process is gone.
- Scratch root moves from tmpfs /tmp to home disk so copies reflink instead of taking RAM (A,B,C).
- Sensor: C keeps `git status --ignored` before and after the run as a done-criterion. B F4: it cannot attribute writes or catch create-then-delete, so it backs up writer-route tests and is not the sole proof.
- Out of scope: root proof-34b is operator-owned proof evidence, not check scratch; this fork authorises no deletion (B F5, C Q-b). Narrowing size-fit's copy is a speed concern, dropped (C R3).

## Taken 2026-10-10
Operator, verbatim: "We need to make sure that all of the leftovers are always cleaned up unless it's logs or something that we will need in the future. So even this is too big. I don't want any gigabytes to be on the disc for no reason. I want the repo to be clean and up to date."

Read as 1a and 2a, with the strict rule:
- Default is delete. Each check run gets a fresh run root inside the per-leaf scratch, removed at run end. The reconciler removes run roots whose process is gone. The scratch root moves off tmpfs to the home disk.
- Kept set is explicit: logs and named evidence go to `<leaf>/implementation/` before removal. Nothing else survives a run.
- The 5 mkdtemp sites and the fixed-name writers move to the run root. The path-security.ts:98-108 guidance stops pointing outputs at `/.temp/`.
- Sensor (done-criterion): a run that leaves new ignored entries in the checkout fails, naming them, with node_modules and committed fixtures excluded. Writer-route tests sit beside it (B F4).

Moved to new forks: root .temp/proof-34b (recording workspace, 6.5 GiB) and the per-worktree copy of issues/closed (about 0.4 GiB each). See forks/disk-stock.md.
