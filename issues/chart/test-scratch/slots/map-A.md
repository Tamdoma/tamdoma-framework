# Map, slot A (written before reading B, C, D)

## Producers (from the akrogon overnight and GC rounds, not a fresh framework walk)
- bunx installs land in TMPDIR each run, including a 134 MB workerd per install (overnight-C.md:9). Source fix: wrangler as a pinned devDependency, run from node_modules/.bin.
- Scratch repos (csp-spine-* about 216 MB each) are left when createScratchRepo callers skip cleanup() or the runner is killed (temp-gc-C.md G5). Source fix: one helper that registers the root for removal in afterAll and on process exit.
- Build trees site-* (913 MB) and cfm-* (774 MB). B rejects sharing one writable tree (temp-gc-rebuttal-B.md R4). Reflink copies keep isolation and cut the bytes.
- page-measure profiles: 86 dirs, 7.6 GiB. Removed only in closeBrowser (page-measure.mjs:392-396). The socket path is 113 bytes under a run root, so it falls back to /tmp (o1-review-D.md). Source fix: socket under XDG_RUNTIME_DIR or a short id, with the profile under TMPDIR.
- Fixed /tmp paths (/tmp/swi) ignore TMPDIR, so no run-root cleanup covers them.

## Forks
- F1 Socket location: XDG_RUNTIME_DIR (short and per-user, but tmpfs, and a socket is tiny) vs a shorter id under TMPDIR (stays in the run root, but may still overflow on long roots).
- F2 Scratch helper: one shared helper (one rule, all call sites change) vs fixing each site (smaller diffs, but the class comes back).
- F3 Build trees: reflink copies vs immutable shared base plus a writable overlay. Depends on whether the tests mutate their inputs.

## Split (lean)
Independent leaves: wrangler-local, scratch-helper, page-measure-socket, fixed-tmp-paths. Build reuse waits on the F3 answer. browser-dies-with-run may already cover killed page-measure profiles; check for overlap.
