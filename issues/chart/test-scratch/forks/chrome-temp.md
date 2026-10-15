# Chrome temp location

## Question
Q6. Chromium aborts when its SingletonSocket (`<TMPDIR>/org.chromium.Chromium.XXXXXX/SingletonSocket`) passes 107 bytes. Under 1a as taken, Chrome TMPDIR is page-measure's runtime dir under the run root, which is exactly 107 bytes today. Where should Chrome's TMPDIR go?
- 6a: Chrome TMPDIR goes into the same short `$XDG_RUNTIME_DIR/pm-XXXXXX` dir as the blepsis socket. The profile stays on disk in the run TMPDIR. Amends 1a.
- 6b: keep Chrome TMPDIR in the run TMPDIR, renaming page-measure's dir to `pm-XXXXXX` (97 bytes, 10 to spare).

### Carries
- [socket-location](socket-location.md) Taken 1a: "Only the blepsis socket dir goes under XDG_RUNTIME_DIR. The profile and Chrome TMPDIR stay in the run TMPDIR."
- 2026-10-13 operator: "don't put any caps, it must not be the solution."

## Findings
- See socket-location.md "Proof: Chrome's own socket": FATAL at 64- and 72-byte TMPDIRs. With 6a the sockets are 69 and 75 bytes, and the short dir holds 16 KB against a 3.0 MB disk profile for one blank-page session.

### Proof: short symlink into the run root, 2026-10-14
- Identity: local user ivan (uid 1000), no credentials. blepsis 0.1.0, Chromium 154.0.8037.97 Arch Linux.
- Command:
  ```bash
  R=/var/tmp/akr-1000/0000/proof000/run-proof0; T=$(mktemp -d $R/page-measure-XXXXXX)
  TT=$T/chrome-tmp-padding-xx                      # 84 bytes, would abort Chromium if used directly
  L=$(mktemp -u $XDG_RUNTIME_DIR/pm-XXXXXX); ln -s $TT $L   # 24 bytes
  TMPDIR=$L chromium --headless=new --remote-debugging-port=0 --user-data-dir=$R/browser-profile-sym about:blank
  BL=<second pm-XXXXXX link -> $T/blepsis-runtime-padding>
  BLEPSIS_RUNTIME_DIR=$BL CDP_PROFILE_DIR=$R/browser-profile-sym blepsis --port $PORT list_tabs; open_tab about:blank; eval <id> '1+1'
  ```
- Result: Chromium ran with SingletonSocket at `/run/user/1000/pm-AoQ1Po/org.chromium.Chromium.IRI6lU/SingletonSocket` and its files physically in the run root. blepsis pinned, opened a tab, eval returned 2. Its socket was bound at the 75-byte short path, and the socket, owner.json, pages.json, browser-pin.json and DevToolsActivePort sat in the run root. `/proc/net/unix` listed both short paths while live.
- Crash case: SIGKILL of the daemon and Chromium by verified PID, then `rm -rf` of the run root. Left in `XDG_RUNTIME_DIR`: 2 broken links, 170 bytes. `find $XDG_RUNTIME_DIR -maxdepth 1 -name 'pm-*' -xtype l` found 0 of them while live and both after the run root was gone.
- Cleanup: links removed only after checking each was a broken link, proof roots removed, no matching process left, no `pm-*` left.
- Note: the system Chromium loads policy extensions (the Claude extension opened an oauth tab in the headless proof browser). This is unrelated to the socket question.
- Limits: one blank-page session outside page-measure and run-check. Doesn't prove page-measure's code, or Chrome temp use on heavy pages.

## Taken
2026-10-14 operator: "6a - can we garbage collect that too without breaking anything? Analyze all garbage collection with all slot consultants. I don't want anything to break,but I want to keep the system clean at all times."

6a. Chrome TMPDIR goes into the same short `$XDG_RUNTIME_DIR/pm-XXXXXX` dir as the blepsis socket. The profile stays on disk in the run TMPDIR via `--user-data-dir` and `CDP_PROFILE_DIR`. Amends 1a.

Reason: Chromium's socket comes out at 69 bytes, so run-root length no longer matters. The short dir holds only small files (16 KB measured).

Foreclosed: 6b (10 bytes of slack keeps the browser tied to run-root length).

Carried condition: leftover `pm-*` dirs after a crash or SIGKILL must be collected without touching a live browser. The garbage-collection review with B, C and D settles how before handoff.

2026-10-14 operator: "o1 | q8 - whatever you recommend | q9 - o1 | a5 - yes", answering the GC round in slots/gc-merged.md.

O1. `$XDG_RUNTIME_DIR/pm-XXXXXX` is a short symlink to page-measure's runtime dir, which stays inside the run TMPDIR. Chrome TMPDIR and `BLEPSIS_RUNTIME_DIR` point at the link. The profile stays in the runtime dir with `CDP_PROFILE_DIR` set. browser-owner registers the real target, never the link (B). Create the target, then the link. closeBrowser and fail() remove the link, then the target. page-measure deletes broken `pm-*` links when it mints a new one, and tmp-sweep deletes them every 15 minutes (D). The fixed `/tmp` browser anchors (`simple-banner.test.ts:31`, `page-measure-runtime.test.ts:8`, `scratch-writer-isolation.test.ts:75`, `mpa-navigation/run.js:225` with its `pkill -f`) move onto the same helper in this leaf (D).

Reason: every byte stays under the run root's existing cleanup, so the reaper's `underTmp` rule and run-check's cleanup need no change. A broken link is safe to delete: its run root is gone. The one exception is akrogon reconcile removing a run root under a live orphan (gc-merged.md K9), and that run is already lost before the link goes (B, D). Proof: "Proof: short symlink into the run root" above.

Foreclosed: a real short dir with a liveness check (B, C and D designs). Each liveness signal can misjudge a live or dead browser.
