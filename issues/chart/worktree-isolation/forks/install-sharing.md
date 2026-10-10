# Install sharing

## Question
Q1. Installed package files are hardlinked across root and worktrees (one inode, link count 20). Copy backend with inode separation (F4a), or keep hardlinks and enforce read-only deps (F4b)?

### Carries
- binary-boundary Taken 3a: every installing test now installs into a fresh root per run, which on Bun's default backend hardlinks from the same global cache (csp-spine 64-66 ms warm, A 2026-10-10). boundary Taken 2a: worktrees move to ~/.akrogon/worktrees, same filesystem as ~/.bun cache.
- slots/map-B.md E9, M4.

## Findings
Sources: slots/sharing-{A,B,C}.md, sharing-merged.md, sharing-rebuttal-{B,C}.md (2026-10-10).
- better-than-training, inum listing (A,C): one sharp/package.json inode has 64 links across root, live worktrees, fixtures, 17 `.temp/proof-34b/*` installs, other repos and 7 personal repos. Real cache is `~/.cache/.bun/install/cache`. An orphan 1.3 GB `~/.bun/install/cache` exists (C).
- better-than-training, probes (B E6, C W2-W4): an in-place write through any link changes every install and the cache, `bun install` then reports no change, and fresh installs inherit the bytes. No corruption found (C 704/704 identical, B E8).
- No complete installed-byte sensor exists. Behavioral checks can catch some corruption (B rebuttal R7).
- Measured cost, kept separate (B rebuttal R5): A btrfs fixture probe hardlink 67-79 ms vs copyfile 111-116 ms, +17 MiB for 215 MB, link count 1 (reflink). B /tmp private-cache probe 19-21 vs 74-77 ms. C's 504 ms and 1.3 GB were tmpfs and are withdrawn (C rebuttal R1).
- chmod a-w on the cache is a guard against accidental direct writes, not immutability: `chmod u+w` through any link reopens it and re-closing keeps changed bytes (B rebuttal R1, scratch probe). It changes files in unrelated personal repos (B rebuttal R3).
- Copies taken from a read-only cache inherit 0444 (C W8, C rebuttal R1/R4), so chmod plus copyfile breaks legit local writes and needs chmod before copy (B rebuttal R2, C rebuttal R4).
- Per-leaf cache cost is the leaf's closure (CSP 209 entries, 211 MB), not 5 GB. Cold download cost unmeasured (B rebuttal R4).
- Cache identity should be set explicitly at every installing entry point, decided in outside-inputs (B rebuttal R6, C).
- better-than-training, A probe 2026-10-10: copyfile install of typescript under ~/.cache (btrfs), `btrfs filesystem du`: total 28.87 MiB, exclusive 0 B, shared 28.19 MiB. Copyfile on btrfs makes new file entries whose data blocks stay shared with the cache (reflink) until written. On tmpfs or ext4 it would be a full copy. Scratch removed.

## Taken
- 2a: no cache lock and no per-worktree cache. Cache identity is pinned explicitly in outside-inputs. Operator, 2026-10-10.
- 1a: repo `bunfig.toml` sets `[install] backend = "copyfile"`, covering the root checkout and every worktree. The shared fixture-install helper (binary-boundary 3a) passes `--backend=copyfile` for roots outside the repo. Existing hardlinked installs are recreated: root once, worktrees at their move (migration done-criterion). Operator asked whether this duplicates data; the btrfs probe above shows 0 B exclusive. Cost about 0.05 s per install. Operator, 2026-10-10.
- Foreclosed: 1b, 2b, 2c, isolated linker, symlink backend, global virtual store.
