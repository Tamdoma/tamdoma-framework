# Plan: browser-socket-runtime

Debate is off (`debate: "no"`); synthesis derived directly from brief and design.

## Context

`launchIsolatedBrowser` (`page-measure.mjs`) mints one `mkdtemp` dir under `os.tmpdir()` and passes it to blepsis as `BLEPSIS_RUNTIME_DIR` and to Chromium as `TMPDIR`. Two kernel limits collide: the blepsis daemon's unix socket (`<runtime>/browser-core-<id>.sock`, ~51-byte tail) needs the whole path ≤107 bytes, and Chromium's `SingletonSocket` under `TMPDIR` aborts past ~69 bytes. Under an akrogon run root (`TMPDIR` ~113 bytes) `makeRuntimeDir` falls back to `/tmp/page-measure-*`, leaking RAM profiles (86 observed 2026-10-14) and escaping run-root cleanup. Locked design: the real runtime dir stays under `TMPDIR` (run-root cleanup covers it); a short symlink `$XDG_RUNTIME_DIR/pm-XXXXXX` → that dir is what Chromium and blepsis see. The `/tmp` fallback and the length budget die.

Live evidence confirming the design's surface map (this pass): `bc` at :313 sets only `BLEPSIS_RUNTIME_DIR`; `launchBrowser` at :400-451; `makeRuntimeDir` at :464-470; `launchIsolatedBrowser` with `fail` and retry at :472-513; `closeBrowser` at :515-520. blepsis reads `BLEPSIS_RUNTIME_DIR` (cdp-core.mjs:68) and `CDP_PROFILE_DIR` (:299-300) and re-checks the pin's `profile_dir` on every op (:414). The reaper's exact-argument kill lives at reaper.mjs:80-137; mpa's `pkill -f` at run.js:220-221.

## Decisions

- D1. `browser-owner/index.mjs` gains the runtime pair helpers verbatim from the design: `mintBrowserRuntime(prefix)` → `{link, dir}` (throw naming `XDG_RUNTIME_DIR` when unset or not a directory before creating anything; sweep broken user-owned `pm-*` symlinks — `lstat` is-symlink, `stat` gives `ENOENT`, `pm-*` name; then `mkdtempSync(join(tmpdir(), prefix))`, then `symlinkSync(dir, join(xdg, 'pm-'+rand6))` with `EEXIST` retry), `removeBrowserRuntime({link,dir})` (unlink link, then `rmSync(dir)`), `stopBrowsersByProfile(profileDir)` (scan `/proc` for exact `--user-data-dir=<profileDir>` argument, SIGKILL; no pkill/pgrep). `index.d.mts` gains the three signatures.
- D2. `reaper.mjs` imports the shared exact-argument stop instead of its own `cmdlineArgs`/`killPid`/`killByDirs` copies; its `underTmp` rule and removal loop are untouched. Its :26-28 comment naming the `/tmp` fallback is updated to the link scheme (allowed by design).
- D3. `page-measure.mjs` rewires to the pair: `runtime = mintBrowserRuntime('page-measure-')`; profile = `join(runtime.dir, 'browser-profile')` (real path). `launchBrowser(binary, runtime)` gets `TMPDIR: runtime.link`, `...browserEnvTags(runtime.dir)`, `--user-data-dir=<real profile>`; `DevToolsActivePort` read from the real profile. `bc(runtimeDir, args)` keeps its string signature and sets `BLEPSIS_RUNTIME_DIR: runtimeDir` plus `CDP_PROFILE_DIR: join(realpathSync(runtimeDir), 'browser-profile')` on every op; a dead link resolves `{status:1, stderr: <names the missing target>}` without spawning (never-reject contract kept). `launchIsolatedBrowser` removes the pair on every throw after minting (today a `launchBrowser`/`pageList` throw leaks the dir); the retry loop removes `join(runtime.dir,'browser-profile')`; returned object is `{runtimeDir: runtime.link, realDir: runtime.dir, ...}` — `runtimeDir` keeps meaning the blepsis op path so `bcOk` callers stay unchanged. `closeBrowser` runs `removeBrowserRuntime` in `finally` after `bc stop` + `stopBrowser`. `page-measure.d.mts` gains `realDir: string` on `IsolatedBrowser`. The `XDG_RUNTIME_DIR` throw propagates unwrapped.
- D4. Anchor migrations, one helper each:
  - `simple-banner.test.ts`: replaces `mkdtempSync("/tmp/bc-sb-")` + `??=` with `mintBrowserRuntime('bc-sb-')`; children get `BLEPSIS_RUNTIME_DIR=<link>` **and** `CDP_PROFILE_DIR=<dir>/browser-profile` set together (the measured split-path failure); teardown restores both parent values and `removeBrowserRuntime`.
  - `scratch-writer-isolation.test.ts`: `scratchParent` becomes the link from `mintBrowserRuntime('swi-')`; `mkdirSync` on it stays (resolves to the real dir); `removeBrowserRuntime` after the run (today `/tmp/swi` is never removed).
  - `mpa-navigation/run.js`: helper via `TAMDOMA_BROWSER_HELPER ?? <relative browser-owner/index.mjs>` (same pattern as `FIXTURE_INSTALL_HELPER`; run-meta.test.mjs already forwards it); `gateEnv` gets `BLEPSIS_RUNTIME_DIR=<link>`, `CDP_PROFILE_DIR=<dir>/browser-profile`, `...browserEnvTags(dir)`; `killRunBrowser` becomes `stopBrowsersByProfile(<dir>/browser-profile)` then `removeBrowserRuntime` in the existing `finally`.
- D5. Test consumers updated for the pair, no new behavior pinned: `page-measure-lifecycle.test.ts` uses `browser.realDir` for the profile path and the dir-gone assertion; `browser-owner.test.ts` `pageMeasureLane` records `realDir` (`ready.json` gains it), cleanup handles `{link,dir}`, `waitForDirGone` tracks the real dir only — the reaper does not remove the link (broken links are mint-time-swept, design O1), so no test may assert link removal on kill.
- D6. `page-measure-runtime.test.ts` rewritten for the link scheme: the three "N-character TMPDIR" cases pinning the old fallback become the criteria 1-4 cases (reason: the fallback no longer exists). The fake `TMPDIR` base derives from `os.tmpdir()`; `XDG_RUNTIME_DIR` is always a test-owned fake dir so the suite never sweeps the real `/run/user/1000`.
- D7. No doc file is affected: the runtime layout is library-internal; `docs/reference-index.md`, skill docs and `page-measure` callers carry no claim about `/tmp/page-measure-*` (the two stale comments are in code, D2 + `makeRuntimeDir`'s block comment which is deleted with it).

## Read-first

- `.claude/skills/_shared/libraries/page-measure.mjs` — `bc` :313-329, `bcTransient`/`bcOk` :355-379, `launchBrowser` :400-451, `makeRuntimeDir` :460-470, `launchIsolatedBrowser` :472-513, `closeBrowser` :515-520.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` + `index.d.mts` — `browserEnvTags`/registry (:80-104), reaper spawn.
- `.claude/skills/_shared/libraries/browser-owner/reaper.mjs` — `cmdlineArgs`/:80-86, `killPid`/:88-92, `killByDirs`/:128-137 (source of the shared stop rule), `underTmp` :29-30 (unchanged).
- `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs` — `resolveRuntimeDir` :67-70, `resolveProfileDir` :299-300, pin re-check :403-418, `chromeSpawnEnv` :557-565 (blepsis's own `/tmp` TMPDIR, excluded).
- `.claude/skills/_shared/libraries/page-measure-runtime.test.ts` (rewritten), `page-measure.test.ts` (new cases), `page-measure-lifecycle.test.ts`, `browser-owner/browser-owner.test.ts` (:150-260 lane pattern).
- `.claude/skills/dev-build-emdash/test/simple-banner.test.ts` :17-33, `.claude/hooks/tests/scratch-writer-isolation.test.ts` :68-76, `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` :188-234 + `run-meta.test.mjs` :42-44 (`TAMDOMA_BROWSER_HELPER`).
- `learnings/LESSONS.md` — `bun test` needs `./` prefix (2026-09-13); leaf artifacts live in the authoritative issues tree, not the worktree (2026-09-13).

## Needed interfaces

- `mintBrowserRuntime(prefix: string): { link: string; dir: string }` — throws naming `XDG_RUNTIME_DIR` before any create.
- `removeBrowserRuntime(runtime: { link: string; dir: string }): void` — link then dir.
- `stopBrowsersByProfile(profileDir: string): void` — exact `--user-data-dir=` argument match.
- `IsolatedBrowser` gains `realDir: string`; `runtimeDir` is the link (unchanged blepsis-op meaning).
- `bc(runtimeDir, args)` env: `BLEPSIS_RUNTIME_DIR=<arg>`, `CDP_PROFILE_DIR=<realpath(arg)>/browser-profile`.

## Checklist (waves)

Wave 0 (A, this pass — committed before product code):

- U0 test commit: rewrite `page-measure-runtime.test.ts` (criteria 1-4) and add the criterion-5 case + dead-link `bc` case to `page-measure.test.ts`.

Wave 1 (one unit):

- U1 runtime helpers — owns `browser-owner/index.mjs`, `browser-owner/index.d.mts`. D1. Depends on: U0.

Wave 2 (all need U1's exports; disjoint owned paths, no shared test resource):

- U2 reaper shared stop — owns `browser-owner/reaper.mjs` (import + comment). D2. Depends on: U1.
- U3 page-measure pair — owns `page-measure.mjs`, `page-measure.d.mts`. D3. Depends on: U1.
- U4 anchor migrations — owns `simple-banner.test.ts`, `scratch-writer-isolation.test.ts`, `mpa-navigation/run.js`. D4, D6(anchors). Depends on: U1.

Wave 3 (needs U3's `realDir` field):

- U5 test consumers — owns `page-measure-lifecycle.test.ts`, `browser-owner.test.ts`. D5. Depends on: U3.

Docs: none (D7).

## Done-criteria proof map

| # | Criterion | Proof (test : command) | Catches | Size | Rerun trigger |
|---|-----------|------------------------|---------|------|---------------|
| 1 | Long `TMPDIR` (≥72B) launches headless Chromium; SingletonSocket + blepsis socket under the `pm-*` link; nothing under `/tmp/page-measure-*` | `page-measure-runtime.test.ts` "long TMPDIR launches headless Chromium whose sockets bind under the pm- link" : `bun test ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts` | fallback return, link missing, profile under link, socket overflow | minutes (2 real launches) | page-measure, helper or blepsis runtime change |
| 2 | After `closeBrowser`, each launch-failure path, and any throw between mint and return, neither link nor dir exists | same file: "launch failure cleans both link and runtime dir" (sleeper binary + missing binary), "a throw between runtime mint and browser return cleans both link and runtime dir" + `page-measure.test.ts` "bcOk resolves non-zero without spawning on a dead runtime link"; success-side cleanup folded into criterion-1 assertions | `fail()` dropping only the dir, post-mint throw leaking the pair, `closeBrowser` skipping removal on op throw | minutes | same |
| 3 | Launch deletes every broken user-owned `pm-*` symlink; keeps live `pm-*` links and non-symlink `pm-*` entries | same file: "launch sweeps broken pm- links and keeps live links and non-symlink entries" (fake XDG with planted `pm-dead`/`pm-live`/`pm-dir`) | no sweep, sweep following to real dirs, name overreach | minutes | helper sweep change |
| 4 | `XDG_RUNTIME_DIR` unset or not a directory → error naming `XDG_RUNTIME_DIR`, nothing under `/tmp` | same file: "launch fails naming XDG_RUNTIME_DIR when it is unset or not a directory" (two child runs; `/tmp` glob compared) | silent `/tmp` fallback, mis-named error | minutes | helper validation change |
| 5 | Registry + `TAMDOMA_BROWSER_DIR` hold the real dir, never the link; `--user-data-dir` is the real profile; `bcOk` on the link drives that same browser | `page-measure.test.ts` "launch registers the real dir, pins the real profile and answers ops through the link" : `bun test --test-name-pattern 'launch registers the real dir' ./.claude/skills/_shared/libraries/page-measure.test.ts` (registry `.dirs` file is the durable record of the `TAMDOMA_BROWSER_DIR` tag, which environ-wipe makes racy to read) | link registered (reaper removes link, leaks dir), profile under link breaking `CDP_PROFILE_DIR` pinning, blepsis second browser | minutes | env-tag, `bc` env or profile path change |
| 6 | After simple-banner, page-measure-runtime, scratch-writer-isolation and mpa-navigation, no `/tmp/bc-sb-*`, `/tmp/bl.*`, `/tmp/swi`, `/tmp/mpa-br-*`, no minted `pm-*`/dir, no `--user-data-dir` process after mpa | run each existing command, list the four `/tmp` prefixes + `pm-*` links before/after; after mpa: `ps` for its profile. Commands: `bun test ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts`, the criterion-1 file's `bun test`, `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts`, `bun run test:mpa-navigation` | anchor still anchoring `/tmp`, teardown not removing the pair, pkill surviving | minutes-hours (mpa is a real build+gates run) | anchor or helper change |

Restart boundaries: none — every unit lands in one commit set; mpa-navigation is the only long proof and reruns standalone.

Observed red this pass (tests committed at 671ba1b1b before product code):

- `bun test ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts` — 5/5 fail: criterion 1 (`runtimeDir is not a pm- link: /tmp/page-measure-AyvFBI` — the /tmp fallback answered), criterion 2 failure path (`no pm- link was minted during the failing launch`), criterion 2 post-mint throw (leaked `/tmp/page-measure-fZjjZ1`), criterion 3 (`pm-dead00` survives in the XDG listing), criterion 4 (`error does not name XDG_RUNTIME_DIR: BROWSER_UNAVAILABLE ... no-such-browser` — the launch proceeds to the binary check instead of refusing).
- `bun test --test-name-pattern 'launch registers the real dir|dead runtime link' ./.claude/skills/_shared/libraries/page-measure.test.ts` — 2/2 fail: criterion 5 (`runtimeDir` is `page-measure-d9KEYV`, `browser.realDir` undefined) and the dead-link contract (error names the link path, not the missing target `real-runtime`).

## Blockers

None. `akrogon status` shows `env_names: []` and no `Missing:` lines. `XDG_RUNTIME_DIR` is already in `pass_env`, so run-check lanes carry it.

## Implementation notes

- 2026-10-15: criterion 2's failure-side proof needs a *visible* mint to go red pre-change — a plain "throws then nothing exists" passes today vacuously. The sleeper-binary child polls the fake XDG for the `pm-*` link during launch and reports `sawLink:false` today. The post-mint throw is produced by a child preload making the first `pageList` `fetch` reject (real launch, deterministic throw site); the test then kills the orphaned Chromium by exact `--user-data-dir=<tmpdir>/page-measure-*/browser-profile` match.
- 2026-10-15: `simple-banner`'s `??=` becomes explicit sets — pairing an inherited foreign `BLEPSIS_RUNTIME_DIR` with this profile is the measured split-path failure the design calls out.
