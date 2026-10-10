# Fork notes: install sharing, slot C, 2026-10-10

Blind. Read: fork install-sharing.md, map-B.md E9/M4, map-merged.md, forks outside-inputs.md and migration.md, akrogon src/config.ts, framework issues/config.yaml. Probes: read-only stat over live checkouts and both caches; scratch installs under the session scratchpad on /tmp (tmpfs) with the warm global cache and `--ignore-scripts`; a write-through probe with its own `BUN_INSTALL_CACHE_DIR` under the scratchpad. Global cache file count unchanged before and after (168896). All scratch removed. Bun 1.4.2, btrfs home, tmpfs /tmp.

## What shares bytes today (practitioner, 2026-10-10)
- Bun uses `~/.cache/.bun/install/cache` here, not `~/.bun/install/cache`: XDG_CACHE_HOME=/home/ivan/.cache is set and `bun pm cache` prints the .cache path. That cache: 5.3 GB, 6069 entries, 169k files, modes 644 (owner-writable) for 164623 files.
- Backend is hardlink (Bun default on Linux; `--backend` is the only knob, no env or bunfig key found in the binary strings or docs). Every installed file in the framework root is the cache inode: root `node_modules/sharp/package.json` is inode 2633475 with 64 links, and the cache entry `sharp@0.35.4@@@1/package.json` is that same inode. Root histogram: 55035 files, 2252 with one link (post-install writes and downloaded binaries), 37540 with 43 links, up to 65 links. Cache histogram: 3713 files at 100 links, 2564 at 99.
- The 64 links of that one inode (find -inum): the framework root, all 13 live worktrees, 6 leaves' fixed fixture installs (mpa-navigation, emdash-kit/site), 17 untracked `.temp/proof-34b/*` consumer installs inside the root, one leaf's `.temp/proj`, akrogon-repos/framework's worktree, tamdoma/website twice, and 7 unrelated personal repos. One in-place write anywhere in that set changes every one of them and the cache.
- /tmp is tmpfs: a hardlink install there silently copies (scratch install: 55007 files, 0 with links>1, 1.3 GB). So the /tmp base builds already run on private bytes; the store at ~/.akrogon is btrfs and will hardlink.
- A second, orphan cache exists at `~/.bun/install/cache`: 1.3 GB, 838 entries, every file link count 1, all created 2026-10-10 01:37 by a process without XDG_CACHE_HOME (not identified; akrogon src has no env scrubbing for it). Cache identity is an environment input: an install under a scrubbed env links to different inodes.

## What can write a shared file, and whether it has
- In-place write (append, editor with in-place save, a script using writeFileSync on the path): propagates to every link and the cache (probe W2). `bun install` afterwards reports "no changes" and a fresh install elsewhere inherits the bytes (W3, W4). Rename-style writes (sed -i, most editors by default) break the link and stay local (W5).
- `bun patch`: docs state it "re-creates an unlinked clone of the package in node_modules" and warn that editing without it "might end up editing the package globally in the cache" (bun.com/docs/pm/cli/patch, fetched 2026-10-10). Safe by construction; no patchedDependencies in package.json.
- Lifecycle scripts: trustedDependencies are bun, ffmpeg-static, ffprobe-static (package.json:228-232); esbuild has an install script and is not trusted. Those three create new files (the ffmpeg binary has link count 1 in every leaf, B E9), they do not rewrite shipped files.
- Bundler caches: root `node_modules/.vite` (1.2 MB, 2026-10-09), `.cache`, `.astro` are new files, unshared. They are implicit inputs (outside-inputs fork), not shared bytes.
- Tests: C8's rename moves a directory entry; directories are never hardlinked. The fixed fixture installers hardlink from the same cache, so the fixture sites share the stock too.
- Has a write happened: no evidence. 704 shared root files sampled (every 25th) against the orphan cache's independent extraction: 636 byte-identical, 0 different, 68 without a counterpart. No file in the live cache with links>1 has an mtime more than a day after its package directory.

## Q1 pick: keep hardlinks and make the shared stock itself read-only (F4b, enforced at the inode, not by convention)
After the setup install, akrogon runs `find <cache> -type f -perm /222 -exec chmod a-w {} +` on the cache `bun pm cache` names. Mode is an inode attribute, so one chmod covers every link in every checkout, fixture and repo at once (probe W6: chmod in A made D and the cache 444, and a write from D failed with EACCES). Hardlink installs from a read-only cache still work (W7) and copyfile copies inherit 444 (W8). Directories stay writable, so postinstall downloads, `.vite` and `.bin` keep working. Reason: it removes the class at the stock. The sensor becomes the failed write at the writer, with the path named, instead of a downstream check that cannot see a changed byte. Cost: one find over 169k files at setup (sub-second, `-perm` filters already-done files), and any tool that rewrites a shipped file in place now fails loudly, which is the point. Install speed and disk stay as today (warm install 1.4 s, zero extra disk).

### Rejected
- F4a copyfile per leaf: 504 ms on tmpfs for 55k files, same as the hardlink fallback, and 1.3 GB per leaf unless btrfs reflinks (Bun docs say copyfile uses copy_file_range; reflink on btrfs is model-tier, the man page fetch failed, unmeasured here because a btrfs scratch sits outside the allowed dirs). It separates new leaves only: the 64 existing links in 10 repos and 17 proof dirs keep writing into the cache, and a corrupted cache inode is copied into every new leaf (W4 shape). It does not guard the stock.
- Read-only by convention (code rule, no chmod): a convention cannot stop an editor or a script; B's M4b already says so.
- Ignore (M4c): one inode, 64 links, across unrelated repos; rejected by B's E9 and the inum listing above.
- Mount node_modules read-only (bind mount, ro) around checks: covers only inside the wrapper; same two-sensor problem placement rejected.
- `chattr +i`: needs root; chmod gives the same guard for the owner's own tools.
- Separate cache per leaf (`BUN_INSTALL_CACHE_DIR`): cold downloads per leaf, 5 GB each, slower merges.

### Evidence
- Practitioner probes W1-W8, 2026-10-10, scratch cache on tmpfs, `is-odd`: shared inode across A, B and cache (links 3); append in A visible in B and cache; reinstall "no changes"; fresh D inherits; sed -i breaks the link; chmod propagates; hardlink and copyfile installs from a 444 cache succeed.
- Practitioner timings, 2026-10-10, framework lockfile (619 packages, 55007 files), warm cache, `--ignore-scripts`, tmpfs: hardlink (copy fallback) 588 then 511 ms; copyfile 504 then 508 ms; symlink 94 ms (0 files, per-file symlinks, not a candidate: every leaf would point at the shared inode by name).
- Practitioner stats, 2026-10-10: link histograms, inum listing, cache modes, two caches, as above. akrogon setup wrapper flock + `bun install --frozen-lockfile` (issues/config.yaml:4, akrogon config.ts:257-260).
- Better-than-training, bun.com/docs/pm/global-cache fetched 2026-10-10: hardlink is the Linux default, "the contents of the package only exist in a single location on disk"; copyfile is "the fallback used when any of the above fail" and uses copy_file_range; clonefile is copy-on-write on macOS only; no bunfig backend key.
- Better-than-training, bun.com/docs/pm/cli/patch fetched 2026-10-10: quoted above.

### Systems view
- S1 cache inodes: inflow is extraction on install and any in-place write through any link; outflow is only `bun pm cache rm`. Removing a checkout's node_modules unlinks a name, not the bytes. Nothing today measures S1's content: `--frozen-lockfile` verifies tarball integrity at download, never installed bytes (W3).
- S2 links per checkout: 64 and rising with every leaf, fixture and proof dir; each is a write path into S1.
- S3 the orphan cache: a second S1 with no links, 1.3 GB, created by an env difference. Inflow whenever a process lacks XDG_CACHE_HOME; no outflow.
- Balancing loop today: none. A corrupted byte is read as truth by every check in every repo and survives reinstalls; the only repair is a cache wipe plus reinstall everywhere. The read-only stock turns the inflow itself into the sensor (EACCES at the cause), which is the shortest loop available.
- Reinforcing loop after the pick: every leaf that installs makes the shared bytes read-only for all, so protection grows with use instead of exposure.

### Pitfalls
- A leaf can `chmod u+w` a shared file and reopen the inode for everyone. Removed by: the setup chmod runs on every leaf install (re-closes), and `bun patch` is the documented route for local edits.
- Two caches: chmod the one `bun pm cache` prints under the same env akrogon uses for checks; if a check runs with a scrubbed env it installs from the other cache. Removed by: akrogon passes through XDG_CACHE_HOME and BUN_INSTALL_CACHE_DIR explicitly (outside-inputs fork) and names the cache in the run report.
- A trusted postinstall that rewrites one of its own shipped files in place now fails. Correct, since it would have corrupted every install; name the package in the setup error.
- Cross-project side effect: the chmod also makes personal repos' node_modules files read-only. Same stock, same protection; state it in the operator-facing doc.
- Hardlink is impossible into tmpfs, so base builds in /tmp are private copies and will stay so after moving the store only if the store stays on btrfs; placement 2a puts it there.

### Questions the fork does not ask
- Does Bun's copyfile reflink on btrfs? If yes, copyfile in the ~/.akrogon store costs nothing and gives inode independence on top of the read-only stock. Measure in the store at migration, not here.
- Should akrogon prune the 17 `.temp/proof-34b/*` installs inside the root and the orphan `~/.bun/install/cache`? They are links and bytes with no owner (migration Q2 shape).
- Should the run report record the cache path and a sample inode so a future "same bytes?" question is answerable from logs?
