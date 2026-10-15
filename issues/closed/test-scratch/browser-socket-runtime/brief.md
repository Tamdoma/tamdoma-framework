# Brief: browser-socket-runtime

## What
Every browser runtime page-measure launches keeps all of its files inside the run's TMPDIR, while the browser and blepsis bind their Unix sockets through a short `$XDG_RUNTIME_DIR/pm-XXXXXX` symlink to that runtime dir. Chromium that blepsis launches itself keeps its own `TMPDIR=/tmp` (`blepsis/scripts/cdp-core.mjs:563-565`) and is outside this leaf. (B,D)
- page-measure (`.claude/skills/_shared/libraries/page-measure.mjs`, main 176e96f2d) mints its runtime this way, points Chrome `TMPDIR` and `BLEPSIS_RUNTIME_DIR` at the link, sets `CDP_PROFILE_DIR` to the real profile path on every blepsis op, and registers the real dir with browser-owner. (B,D)
- The `/tmp` fallback and the length budget in `makeRuntimeDir` (`page-measure.mjs:464-470`) are deleted.
- page-measure removes the link, then the runtime dir, on close and on every launch failure. It deletes broken `pm-*` links each time it mints a new one.
- The fixed `/tmp` browser and scratch paths move onto the same helper: `simple-banner.test.ts:31` (`/tmp/bc-sb-`), `page-measure-runtime.test.ts:8` (`/tmp/bl.`), `scratch-writer-isolation.test.ts:73-74` (`/tmp/swi`), and `mpa-navigation/run.js:218` (`/tmp/mpa-br-`) with its `pkill -f` at :220-221.

## Why
Under a run root, page-measure's blepsis socket path is 113 bytes, over the 107-byte Unix socket limit, so every run-check browser falls back to `/tmp/page-measure-*` in RAM. 86 such profiles were left at once on 2026-10-14 (chart INTAKE.md). Chromium itself aborts when its `TMPDIR` passes 62 bytes (`Socket path too long`), so a longer run root would kill every browser. A symlink gives short socket paths while every byte stays under the run root's existing cleanup.

## Done-criteria
1. A page-measure launch with a `TMPDIR` long enough to overflow both sockets (at least 72 bytes) runs headless Chromium. Chromium's SingletonSocket and the blepsis socket sit under a `$XDG_RUNTIME_DIR/pm-*` path that is a symlink into a runtime dir under that `TMPDIR`, and nothing is created under `/tmp/page-measure-*`.
2. After `closeBrowser`, after each launch-failure path, and after a throw anywhere between minting the runtime and returning the browser, neither the `pm-*` link nor its runtime dir exists.
3. A page-measure launch deletes every broken `pm-*` symlink the user owns in `XDG_RUNTIME_DIR`, and leaves alone every `pm-*` symlink whose target exists and every `pm-*` entry that is not a symlink.
4. With `XDG_RUNTIME_DIR` unset or not a directory, a page-measure launch fails with an error naming `XDG_RUNTIME_DIR` and creates nothing under `/tmp`.
5. The browser-owner registry and the `TAMDOMA_BROWSER_DIR` tag hold the real runtime dir, never the link path; a launched Chromium's `--user-data-dir` argument is the real profile path; and a blepsis op called with the link through `bcOk` drives that same browser without launching another. (B,D)
6. After each of simple-banner, page-measure-runtime, scratch-writer-isolation and mpa-navigation runs, nothing exists under `/tmp/bc-sb-*`, `/tmp/bl.*`, `/tmp/swi` or `/tmp/mpa-br-*`, no `pm-*` link or runtime dir that run minted remains, and after mpa-navigation no process carries `--user-data-dir=<its profile>`. (D)
