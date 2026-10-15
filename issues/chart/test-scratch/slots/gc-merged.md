# GC merged (A, from gc-B.md, gc-C.md, gc-D.md)

Tags name the slots whose own lines agree. A's new measurement is in forks/chrome-temp.md "Proof: short symlink into the run root".

## Agreed facts

- K1. The reaper skips `$XDG_RUNTIME_DIR/pm-*` because `underTmp` covers only `tmpdir()` and `/tmp` (`reaper.mjs:26-30,171`). (A,B,C,D)
- K2. The reaper runs in the same cgroup as the test. A whole-scope stop kills it before it cleans, so a short dir outside the run root survives. B saw live reapers 189007, 649620, 653420 and 657418 in their pane scope. (B,C,D)
- K3. `Linger=yes`, so logout does not clear `/run/user/1000`. Only reboot does. (B,D)
- K4. run-check's `finally` doesn't run when the wrapper itself gets SIGTERM or SIGKILL. D measured Bun: `exit=143 marker=none`. reconcile removes the run root later, on a `next` pass. (B,C,D)
- K5. tmp-sweep's leaf loop (`tmp-sweep:29-33`) deletes any non-`run-*` entry whose newest file is 2 h old, with no liveness check. A seat-shell test that builds scratch and only reads it for 2 h can lose it. It has never been observed to bite. (B,C,D)
- K6. tmp-sweep's `/tmp/*` loop skips any entry holding a socket file (`:7`). A dead blepsis leaves its socket file, so killed `/tmp/bc-sb-*` and `/tmp/bl.*` dirs are never swept. (B,D)
- K7. `/tmp/.org.chromium.Chromium.*`: 88 files, oldest 2026-10-13 17:09, about 22 MB of RAM. None is open (A: `fuser` on all 88 printed nothing). The source is blepsis's own launches, which force `TMPDIR=/tmp` (`blepsis/scripts/cdp-core.mjs:557-564`). The bash glob `/tmp/*` skips dot files, so nothing removes them. (D, checked by A)
- K8. `mpa-navigation/run.js:227-240` pattern-kills with `pkill -f` on its profile path before removing it. (B,D)
- K9. reconcile treats a dead `.owner` pid as "run over" and can remove a run root under a live orphaned descendant (`src/reconcile.ts:110-112,429-432`). (B,C)

## The pm-* question

The slots proposed three designs:
- B: an ownership contract spanning both dirs, with an akrogon manifest, process-start identity and quiescence before delete. (B)
- C: register both dirs with the reaper, delete exact registered dirs, plus a tmp-sweep backstop at 24 h gated by three liveness checks. (C)
- D: widen `underTmp` to the short root, plus a tmp-sweep rule that deletes when no path appears in `/proc/net/unix` and the newest file is over 15 min old, plus a run-check SIGTERM handler. (D)

A's measured alternative, G1: `pm-XXXXXX` is a short symlink to page-measure's runtime dir inside the run root, not a real dir. Chrome TMPDIR and `BLEPSIS_RUNTIME_DIR` point at the link.
- Both sockets bind at the short path (75 bytes), and every byte lives in the run root. The real path was 84 bytes, which would abort Chromium if used directly.
- The existing paths (closeBrowser, fail, the reaper's `underTmp`, run-check finally, reconcile) already delete the bytes. The reaper needs no change.
- After SIGKILL plus run-root removal, only a broken link is left (170 bytes for two). A broken link is always dead: a live run's target still exists. `find $XDG_RUNTIME_DIR -maxdepth 1 -name 'pm-*' -xtype l` found 0 while live and 2 after.
- Collector: page-measure deletes broken `pm-*` links each time it mints a new one. There's no liveness guess, no age and no owner protocol.
- Order rule: create the target, then the link. Remove the link before the target in closeBrowser.

## Other items for the operator

- O-K5 (tmp-sweep 2 h leaf rule): outside this chart. Leaf temp is on disk since 795e769, so the RAM reason for 2 h is gone.
- O-K7 (Chromium dot files): outside this chart (tmp-sweep or blepsis).
- O-K4/K9 (wrapper signals, reconcile race): akrogon. run-units already owns run-scope stop.
- O-K6/K8 (fixed /tmp browser anchors, pkill): fit L2 if they move onto L1's helper.

## Rebuttal ask

Disagreements only. Does G1 break anything your design protects? Is any K line wrong? Is any item misplaced?
