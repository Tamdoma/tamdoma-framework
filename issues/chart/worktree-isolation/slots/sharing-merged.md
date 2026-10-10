# Install sharing merged notes, 2026-10-10

Sources: slots/sharing-A.md, sharing-B.md, sharing-C.md.

## Facts (A,B,C)
- Backend is hardlink (Bun Linux default). Real cache path is `~/.cache/.bun/install/cache` (XDG), not `~/.bun/install/cache` (B E3, C).
- One inode is shared by the root, all live worktrees, fixed fixture installs, 17 `.temp/proof-34b/*` installs, other repos and 7 personal repos: sharp/package.json, 64 links (A, C inum listing). B: sharing is not universal (some root files link count 1).
- An in-place write through any link changes every install and the cache. `bun install` then reports no changes, and a fresh install inherits the bytes (B E6, C W2-W4). Rename-style saves detach (B E9, C W5).
- No evidence a shared file has been corrupted: 704 sampled root files byte-identical to an independent extraction (C), no in-place mutation found (B E8).
- No check can see a corrupted byte: every copy agrees, and `--frozen-lockfile` verifies tarballs, not installed files (A,B,C).
- An orphan second cache at `~/.bun/install/cache` (1.3 GB, created 01:37 by a process without XDG_CACHE_HOME). The cache path is an environment input (C).
- /tmp is tmpfs, so installs there already copy (C). The new store at ~/.akrogon is btrfs and would hardlink.
- Copyfile on btrfs reflinks: A measured disk +17 MiB for a 215 MB install, link count 1, 111-116 ms vs hardlink 67-79 ms. B measured copyfile 74-77 ms vs hardlink 19-21 ms (+56 ms, CSP fixture, private cache). C's tmpfs numbers do not apply to btrfs (C asked this question, A's df delta answers it).

## Options
- **F4a copyfile backend for setup and every fixture install (A,B).** Each install gets its own inodes, with legit local writes allowed. Cost about +40-56 ms per fixture install on btrfs and near zero disk.
  - Gap (B D2, C): the cache stays writable through every remaining hardlink (root, other repos, personal repos), so a poisoned cache byte is copied into every new leaf.
  - B fills it with a worktree-owned cache populated from lockfile-verified downloads. C rejects that: cold downloads and 5 GB per leaf.
- **F4b read-only cache, enforced on the inode (C).** After each setup install, akrogon runs `find <bun pm cache> -type f -perm /222 -exec chmod a-w {} +`. Mode is per inode, so every link everywhere becomes read-only at once (C W6). Installs still work (W7). Directories stay writable, so postinstall downloads, .vite and .bin keep working.
  - The failed write names the path at the cause: the sensor sits at the inflow.
  - Cost: one find, sub-second. No install-time or disk change.
  - Gap (A,B): `chmod u+w` by anyone reopens the inode for all (C re-closes on every setup). It also makes personal repos' files read-only (C: same stock, same protection).
- **Combination (A, new in merge):** read-only cache plus copyfile. The cache cannot be poisoned through old links, and leaves never share inodes with it. Cost is the sum.
- Rejected (A,B,C): read-only by convention, isolated linker, symlink backend, global virtual store, package allowlists, snapshots or retries. Rejected (C): per-leaf cache, chattr +i (needs root), ro bind mount.

## Where slots differ
1. Copyfile (A,B) vs read-only cache (C) vs both.
2. Cache ownership: worktree-owned verified cache (B D2) vs shared read-only cache (C).
3. Existing installs: recreate under the new policy during migration (B D3) vs chmod covers them in place with no reinstall (C).
4. Env: akrogon must pass XDG_CACHE_HOME and BUN_INSTALL_CACHE_DIR through, or installs switch caches (C, outside-inputs).

## Pitfalls
- Existing hardlinked installs keep sharing after a backend switch (B R2). chmod covers them in place (C).
- A child install drops the policy (A, B R3). The shared fixture-install helper from binary-boundary 3a sets it once.
- Cache and install disk grow with no outflow (B R5, C S3 orphan cache, `.temp/proof-34b`). This belongs to migration Q2.
- A trusted postinstall that rewrites a shipped file in place fails under read-only (C). That is correct, and the error names the package.
