# Browser socket location

## Question
Q1. Under a run root, page-measure's blepsis socket path is 113 bytes, over the 107-byte Unix socket limit (`.claude/skills/_shared/libraries/page-measure.mjs:363-372`), so every run-check browser falls back to `/tmp/page-measure-*` (RAM). Where should the socket go?
- 1a: only the blepsis socket dir goes under `XDG_RUNTIME_DIR`. The profile and Chrome TMPDIR stay in the run TMPDIR. The fallback and budget check are deleted.
- 1b: shorten page-measure's runtime dir name (`pm-XXXXXX`) so the whole runtime fits under the run root (103 bytes).

### Carries
- 2026-10-13 operator: "don't put any caps, it must not be the solution."
- akrogon O1 taken: producers fixed at source, alongside the disk move (795e769) and the 2 h tmp-sweep.
- Related: [scratch-guard](scratch-guard.md).

## Findings
- Only blepsis's socket overflows. `browser-core-<32hex>.sock` is 51 bytes (D, slots/rebuttal-D.md). Chrome's SingletonSocket is 103 bytes under a run root today (D).
- blepsis reads the socket dir from `BLEPSIS_RUNTIME_DIR` (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:68-70,174`) and the profile from `CDP_PROFILE_DIR` (`cdp-core.mjs:299-301`). No blepsis change is needed (B, D: slots/rebuttal-B.md R2, slots/rebuttal-D.md). C's claim that a blepsis split is needed (slots/rebuttal-C.md) is refuted by the proof below.
- 1b leaves 4 bytes of slack and keeps the budget check (D). C now backs 1b (slots/rebuttal-C.md). C's leaf-level option was dropped by B, C and D because it escapes the run root.
- Framework run-check passes `XDG_RUNTIME_DIR` to tests (`issues/config.yaml` pass_env).

### Proof: 1a env split, 2026-10-14
- Identity: local user ivan (uid 1000), no credentials. blepsis 0.1.0, Chromium 154.0.8037.97 Arch Linux.
- Command:
  ```bash
  R=/var/tmp/akr-1000/0000/proof000/run-proof0   # 42 bytes, same shape as a real run root
  RT=$(mktemp -d $XDG_RUNTIME_DIR/pm-XXXXXX)
  TMPDIR=$R chromium --headless=new --remote-debugging-port=0 --user-data-dir=$R/browser-profile ...
  BLEPSIS_RUNTIME_DIR=$RT CDP_PROFILE_DIR=$R/browser-profile blepsis --port $PORT list_tabs
  blepsis open_tab about:blank; blepsis eval <id> 'navigator.userAgent.includes("Headless")'
  ```
- Result: the `--port` pin succeeded, open_tab and eval ran on the pinned headless Chromium (eval `true`, tab listed by that Chromium's `/json/list`). Sockets: blepsis `/run/user/1000/pm-YzxXDZ/browser-core-<32hex>.sock` is 75 bytes. Chrome `.../run-proof0/org.chromium.Chromium.dBvGxn/SingletonSocket` is 87 bytes.
- Failed first attempt, kept as a pitfall: with `BLEPSIS_RUNTIME_DIR` set and `CDP_PROFILE_DIR` unset, `blepsis --port` failed with `incompatible_override` (no DevToolsActivePort at `$RT/browser-profile`). The next `open_tab` then launched its own headful Google Chrome in `$RT/browser-profile`, scoped to `app.slice`, outside akrogon.slice. The leaf must set both variables.
- Cleanup: `blepsis stop` exit 0, Chromium killed, both dirs removed and checked absent. The stray Chrome from the failed attempt (PID 2181512, profile `/run/user/1000/pm-9EN42B/browser-profile`) was stopped by verified PID and its dir removed.
- Limits: this ran outside page-measure and outside run-check's env. It doesn't prove page-measure's launch and close code, or what a crashed run leaves in `XDG_RUNTIME_DIR`.

### Proof: Chrome's own socket, 2026-10-14
- Same identity and versions as above. Chromium launched with `TMPDIR` of 62, 64 and 72 bytes under the 42-byte proof root.
- Result: at 62 bytes the SingletonSocket is 107 bytes and Chromium runs. At 64 and 72 bytes Chromium aborts at launch with `FATAL:chrome/browser/process_singleton_posix.cc:313] Socket path too long`. D's "only blepsis's socket overflows" holds for Google Chrome (shorter `com.google.Chrome.` prefix), not Chromium.
- Consequence: with Chrome TMPDIR = page-measure's runtime dir (run root plus `/page-measure-XXXXXX`, 62 bytes), Chromium sits exactly at the limit. Any longer run root kills the browser.
- Variant measured: Chrome `TMPDIR` set to the short `$XDG_RUNTIME_DIR/pm-XXXXXX` dir, profile on disk via `--user-data-dir` and `CDP_PROFILE_DIR`. Pin, open_tab and screenshot worked. Chrome SingletonSocket 69 bytes, blepsis socket 75 bytes. The short dir held 16 KB, the disk profile 3.0 MB. After Chrome exited the short dir still held the singleton dir and blepsis files until removed. Both dirs removed and checked absent.
- Limits: one blank-page session. Doesn't measure Chrome temp use on heavy pages.

## Taken
2026-10-14 operator: "1a | 2a"

1a. Only the blepsis socket dir goes under `XDG_RUNTIME_DIR` (`BLEPSIS_RUNTIME_DIR`). The profile and Chrome TMPDIR stay in the run TMPDIR (`CDP_PROFILE_DIR`). The /tmp fallback and the budget check are deleted.

Reason: 75 bytes leaves room for any run-root growth, so the RAM fallback can't come back. The profile stays under run-check's owned cleanup. A crash leaves only a few-byte socket dir in `XDG_RUNTIME_DIR` until logout.

Foreclosed: 1b's short name (4 bytes of slack, keeps the budget check), a leaf-level runtime dir (escapes the run root and needs akrogon plumbing).

Amended 2026-10-14 by [chrome-temp](chrome-temp.md) 6a: Chrome TMPDIR moves into the short `XDG_RUNTIME_DIR` dir with the blepsis socket. The profile stays in the run TMPDIR.
