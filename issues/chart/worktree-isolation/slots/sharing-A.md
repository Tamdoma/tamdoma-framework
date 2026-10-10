# Install sharing, slot A, 2026-10-10

## Q1
Pick: copy backend, set once in the repo bunfig `[install] backend = "copyfile"`, and passed as `--backend=copyfile` (or a fixture bunfig) by every test-owned install root from binary-boundary 3a, since a child bun with another cwd ignores the repo bunfig. On this host (btrfs, /home/ivan) copyfile produces reflinked copy-on-write files: separate inodes, shared extents until written.
Measured 2026-10-10, Bun 1.4.2, csp-spine site lockfile (163 packages, 215 MB apparent), warm cache, scratch dir:
- hardlink: 67-79 ms, astro/package.json link count 100 (shared with cache, checkouts and fixtures)
- copyfile: 111-116 ms, link count 1, disk used grew 17 MiB for 215 MB apparent (reflink)
Reason: a write to one installed file (postinstall, a patch, a test, an editor save, a tool writing into a package dir) changes that file only in that checkout. With hardlinks the same write changes it in the global cache and in every checkout and fixture at once (root sharp/package.json link count 64 today). The class "one write changes every checkout" is removed by construction, which read-only enforcement only guards.
Cost: about +40 ms per fresh install of this size; on a non-CoW filesystem copyfile does a real copy (more disk and time), so the guarantee holds everywhere but the speed holds only on btrfs/xfs/APFS-like filesystems.
Rejected:
- Hardlinks plus read-only deps (F4b): chmod on shared inodes is itself shared, a writer can unlink-and-replace or chmod back, and tools legitimately write inside node_modules (.cache, .vite, .astro exist in the root node_modules today). It guards the hazard, does not remove it.
- Isolated linker alone: changes layout, not inode sharing.
- Status quo: unlinked corruption of the cache stays invisible to every check, because every checkout reads the same corrupted byte and agrees.
Evidence: better-than-training, measurements above; `stat` root node_modules/sharp/package.json 64 links 2026-10-10; df -T btrfs; repo bunfig.toml has no [install] section; Bun docs list backends hardlink (Linux default), copyfile, symlink, clonefile (observed via --backend flag accepting copyfile).
Pitfalls: a fixture install forgetting the flag falls back to hardlinks → the shared fixture-install helper from 3a sets it once. Existing hardlinked installs stay hardlinked until reinstalled → migration (worktree move) reinstalls with the new backend; root reinstall is an operator step. Systems view: the shared stock is the cache inode set; writes are an unseen inflow to every checkout at once; the check sensor cannot see it because all copies agree. Separate inodes turn that into a local change the leaf's own checks can see.
Fork does not ask: whether the ancestor guard (2a) should also refuse when a leaf's node_modules files have link count > 1 (a sensor for a missed reinstall).
