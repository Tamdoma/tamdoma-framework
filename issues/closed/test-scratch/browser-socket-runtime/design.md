# Design: browser-socket-runtime

## Binding decisions, verbatim

### socket-location (issues/chart/test-scratch/forks/socket-location.md)
2026-10-14 operator: "1a | 2a"

1a. Only the blepsis socket dir goes under `XDG_RUNTIME_DIR` (`BLEPSIS_RUNTIME_DIR`). The profile and Chrome TMPDIR stay in the run TMPDIR (`CDP_PROFILE_DIR`). The /tmp fallback and the budget check are deleted.

Reason: 75 bytes leaves room for any run-root growth, so the RAM fallback can't come back. The profile stays under run-check's owned cleanup. A crash leaves only a few-byte socket dir in `XDG_RUNTIME_DIR` until logout.

Foreclosed: 1b's short name (4 bytes of slack, keeps the budget check), a leaf-level runtime dir (escapes the run root and needs akrogon plumbing).

Amended 2026-10-14 by chrome-temp 6a: Chrome TMPDIR moves into the short `XDG_RUNTIME_DIR` dir with the blepsis socket. The profile stays in the run TMPDIR.

### chrome-temp (issues/chart/test-scratch/forks/chrome-temp.md)
2026-10-14 operator: "6a - can we garbage collect that too without breaking anything? Analyze all garbage collection with all slot consultants. I don't want anything to break,but I want to keep the system clean at all times."

6a. Chrome TMPDIR goes into the same short `$XDG_RUNTIME_DIR/pm-XXXXXX` dir as the blepsis socket. The profile stays on disk in the run TMPDIR via `--user-data-dir` and `CDP_PROFILE_DIR`. Amends 1a.

Reason: Chromium's socket comes out at 69 bytes, so run-root length no longer matters. The short dir holds only small files (16 KB measured).

Foreclosed: 6b (10 bytes of slack keeps the browser tied to run-root length).

2026-10-14 operator: "o1 | q8 - whatever you recommend | q9 - o1 | a5 - yes", answering the GC round in slots/gc-merged.md.

O1. `$XDG_RUNTIME_DIR/pm-XXXXXX` is a short symlink to page-measure's runtime dir, which stays inside the run TMPDIR. Chrome TMPDIR and `BLEPSIS_RUNTIME_DIR` point at the link. The profile stays in the runtime dir with `CDP_PROFILE_DIR` set. browser-owner registers the real target, never the link (B). Create the target, then the link. closeBrowser and fail() remove the link, then the target. page-measure deletes broken `pm-*` links when it mints a new one, and tmp-sweep deletes them every 15 minutes (D). The fixed `/tmp` browser anchors (`simple-banner.test.ts:31`, `page-measure-runtime.test.ts:8`, `scratch-writer-isolation.test.ts:75`, `mpa-navigation/run.js:225` with its `pkill -f`) move onto the same helper in this leaf (D).

Reason: every byte stays under the run root's existing cleanup, so the reaper's `underTmp` rule and run-check's cleanup need no change. A broken link is safe to delete: its run root is gone. The one exception is akrogon reconcile removing a run root under a live orphan (gc-merged.md K9), and that run is already lost before the link goes (B, D). Proof: "Proof: short symlink into the run root" above.

Foreclosed: a real short dir with a liveness check (B, C and D designs). Each liveness signal can misjudge a live or dead browser.

The anchor line numbers in O1 are from 2026-10-14. On main 176e96f2d they are `scratch-writer-isolation.test.ts:73-74` and `mpa-navigation/run.js:218` with `pkill` at :220-221. (A)

### Carried operator constraint (INTAKE.md)
2026-10-13: "don't put any caps, it must not be the solution. The solution is killing idle processes, and figuring out how to make the tests better."

### Excluded
- scratch-guard 2a ("No guard test. Fix the known sites only.") belongs to scratch-lifetime. This leaf adds no guard test either.
- The tmp-sweep broken-link line in O1 is the operator's file `~/.local/bin/tmp-sweep`, a chart Pending step, not leaf work.
- The akrogon wrapper and reconcile gaps (K4, K9) are deferred by the operator to a later akrogon chart ("q9 - o1").

### Standing design
/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Each done-criterion is proven by the cheapest test at the real boundary, which is a real headless Chromium launch through page-measure, as `page-measure.test.ts` already does. No mocked browser or mocked socket.
- Criteria 2 to 4 are edge cases written at charting. Each gets one test, and each shows one deliberate break turning it red (for example, removing the target before the link, or not sweeping).
- Delete the expectations that pin the old fallback, with the reason that the fallback no longer exists: the `page-measure-runtime.test.ts` "runtime socket fits with an N-character TMPDIR" cases (:6-34) are rewritten for the link, and any test that expects `/tmp/page-measure-*`.
- Criterion 6 is checked by running each of the four files and listing the named `/tmp` prefixes and `pm-*` links before and after. It adds no guard test. (D)
- No new machinery. Tests use the repo's existing runner and temp-dir setup.
- No live or outside call. Local Chromium and blepsis only.

## Leaf architecture

### Owned surfaces
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` and its types `index.d.mts`: the runtime helper, plus the exact-argument browser stop shared with the reaper. (D)
- `.claude/skills/_shared/libraries/browser-owner/reaper.mjs`: only to import the shared exact-argument match instead of keeping its own copy (`cmdlineArgs` :80-86, `killPid` :88-92, `killByDirs` :128-137). Its `underTmp` rule (:29-30) and removal loop stay as they are. Its comment at :26-28 names the old fallback; updating that one comment is allowed. (D)
- `.claude/skills/_shared/libraries/page-measure.mjs`: `bc` (:313-329), `bcTransient` (:355-365) and `bcOk` (:375), `launchBrowser` (:400-451, env at :407), `makeRuntimeDir` (:464-470), `launchIsolatedBrowser` with its `fail` closure and retry loop (:472-513), `closeBrowser` (:515-520), and `page-measure.d.mts` if a signature changes. (B,D)
- `.claude/skills/_shared/libraries/page-measure-runtime.test.ts`, `page-measure.test.ts` (new cases for criteria 1-5).
- `.claude/skills/dev-build-emdash/test/simple-banner.test.ts:17-33`.
- `.claude/hooks/tests/scratch-writer-isolation.test.ts:70-76` (the `/tmp/swi` scratch parent only).
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js:213-234`.

### Helper interface (in browser-owner/index.mjs)
```js
/** Throws naming XDG_RUNTIME_DIR when it is unset or not a directory,
 * before creating anything. Then removes broken pm-* symlinks the user owns
 * in XDG_RUNTIME_DIR, mints mkdtemp(<tmpdir()>/<prefix>), then the symlink
 * $XDG_RUNTIME_DIR/pm-XXXXXX -> that dir. */
export function mintBrowserRuntime(prefix: string): { link: string; dir: string }

/** Removes the link, then the dir. */
export function removeBrowserRuntime(runtime: { link: string; dir: string }): void

/** Kills every process whose cmdline holds --user-data-dir=<profileDir> as an
 * exact argument, the same rule the reaper uses. No pkill or pgrep. */
export function stopBrowsersByProfile(profileDir: string): void
```
- Names may change in review, but there is one definition of each step. page-measure and the four anchor sites call it. None keeps its own copy.
- The link name is minted with a random 6-character suffix, created with `symlinkSync`, and retried on `EEXIST`. The link is never a real dir.
- The broken-link sweep touches only entries that match `pm-*`, are owned by the user, are symlinks (`lstat`), and whose target `stat` gives `ENOENT`. It never follows or removes a real dir.
- No `/tmp` fallback and no length check. Socket length now depends only on `XDG_RUNTIME_DIR`.

### page-measure
- `runtime = mintBrowserRuntime('page-measure-')`. The profile is `join(runtime.dir, 'browser-profile')`, the real path.
- `launchBrowser` takes the runtime pair. Chromium gets `TMPDIR: runtime.link`, `...browserEnvTags(runtime.dir)` and `--user-data-dir=<real profile>`, and its `DevToolsActivePort` is read from the real profile. (A)
- `bc(runtimeDir, args)` keeps its string signature and sets both `BLEPSIS_RUNTIME_DIR: runtimeDir` and `CDP_PROFILE_DIR: join(realpathSync(runtimeDir), 'browser-profile')` for every op, so `bcTransient`, `bcOk` and every existing caller that passes the link (`motion-probe.mjs`, `playback-probe.mjs`, `playback-probe.test.ts`) keep working unchanged. No ambient `CDP_PROFILE_DIR` is set in page-measure's own process. `bc` keeps its never-reject contract: when the link's target is gone, it resolves a non-zero status whose stderr names the missing target, without spawning blepsis. (B,D)
- Pitfall, measured: blepsis re-checks the pin on each op (`cdp-core.mjs:414`, `pin.profile_dir !== resolveProfileDir()`). With `CDP_PROFILE_DIR` unset or different, `blepsis --port` fails with `incompatible_override` and the next op launches a headful Chrome outside akrogon.slice (socket-location.md proof). Both variables are always set together. (D)
- `launchIsolatedBrowser` removes the runtime on every throw after minting, not only through `fail()`. Today a throw from `launchBrowser` (`mkdirSync`, spawn) or from the first launch at :498 leaks the dir. (A)
- The retry loop (:499-504) removes the real profile `join(runtime.dir, 'browser-profile')`, not a path through the link. (A)
- `closeBrowser` runs `removeBrowserRuntime` in a `finally` after `bc stop` and `stopBrowser`, so a throw in either still removes the files.
- The returned `runtimeDir` field keeps meaning the path blepsis ops use (the link), so existing callers of `bcOk(browser.runtimeDir, ...)` keep working. The real dir travels alongside it.

### Anchor sites
- simple-banner: always mints its own runtime with `mintBrowserRuntime('bc-sb-')`, never reuses an inherited `BLEPSIS_RUNTIME_DIR`. It sets `BLEPSIS_RUNTIME_DIR` to the link and `CDP_PROFILE_DIR` to `<dir>/browser-profile` together for its children, and its teardown restores the parent's previous values of both and removes the runtime through `removeBrowserRuntime`. Setting one of the pair with `??=` would pair a foreign runtime with this profile, the measured split-path failure. (B)
- page-measure-runtime.test.ts: the fake long `TMPDIR` root comes from `os.tmpdir()`, not `/tmp`. The cases assert the socket path under the link stays under 107 bytes for any `TMPDIR` length.
- scratch-writer-isolation: `scratchParent` is a runtime link from the helper. Nested roots under it keep short socket paths, and the helper removes it after the file. Today `/tmp/swi` is never removed.
- mpa-navigation: the gate env gets `BLEPSIS_RUNTIME_DIR: <link>`, `CDP_PROFILE_DIR: <dir>/browser-profile` and `...browserEnvTags(dir)`. `killRunBrowser` becomes `stopBrowsersByProfile(<dir>/browser-profile)` and then `removeBrowserRuntime`, in the existing `finally` (:231-234). blepsis launches its own Chrome detached (`blepsis/scripts/cdp-core.mjs:628`) (D), and `blepsis stop` stops daemons only (`:2641-2690`), so a stop by exact profile argument is still needed.

### Exclusions
- No blepsis change. blepsis already reads `BLEPSIS_RUNTIME_DIR` and `CDP_PROFILE_DIR` (`cdp-core.mjs:68`, `:300`). blepsis's own `TMPDIR=/tmp` for the browsers it launches (`chromeSpawnEnv`, `cdp-core.mjs:563-565`) stays, and its leftover `/tmp/.org.chromium.Chromium.*` files are the tmp-sweep Pending step. (B,D)
- The reaper's `underTmp` rule, its registry and its removal loop are unchanged.
- No change to run-check, akrogon, or tmp-sweep.
- Other temp-dir leak sites are scratch-lifetime's.
