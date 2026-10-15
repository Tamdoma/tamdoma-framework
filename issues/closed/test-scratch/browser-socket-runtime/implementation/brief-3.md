# Brief U3: page-measure launches through the pm- link

Worktree: `/home/ivan/.akrogon/worktrees/framework/browser-socket-runtime-u3` (detached at lane HEAD, which already carries the browser-owner helpers). Leaf: browser-socket-runtime, plan decision D3.

## 1. Goal

`page-measure.mjs` mints `{link, dir}` via `mintBrowserRuntime`, launches Chromium and blepsis ops through the link, keeps the profile and every registered path on the real dir, and removes the pair on every exit path. `page-measure.d.mts` gains `realDir` on `IsolatedBrowser`.

## 2. Acceptance criteria

1. `makeRuntimeDir` and its `/tmp` fallback + length budget are deleted; `launchIsolatedBrowser` starts `const runtime = mintBrowserRuntime('page-measure-')`. Any `XDG_RUNTIME_DIR` throw propagates unwrapped.
2. `launchBrowser(binary, runtime)` takes the pair: profile is `join(runtime.dir, 'browser-profile')`; spawn env is `{ ...process.env, TMPDIR: runtime.link, ...browserEnvTags(runtime.dir) }` with `DBUS_SESSION_BUS_ADDRESS` still deleted; `--user-data-dir=` the real profile; `DevToolsActivePort` read from the real profile.
3. `bc(runtimeDir, args)` keeps its string signature and sets `BLEPSIS_RUNTIME_DIR: runtimeDir` plus `CDP_PROFILE_DIR: join(realpathSync(runtimeDir), 'browser-profile')` on every spawn; when `realpathSync` fails (dead link) it resolves `{ status: 1, stdout: '', stderr: <message naming the missing target path> }` without spawning — the never-reject contract and `spawnError` handling stay.
4. `launchIsolatedBrowser` wraps everything after the mint in a catch that calls `removeBrowserRuntime(runtime)` then rethrows — this covers `fail()`, launchBrowser throws, and post-launch `pageList`/`closePageTarget` throws (on a post-launch throw also stop `launched.child` first). The transient-retry loop removes `join(runtime.dir, 'browser-profile')`. Return `{ runtimeDir: runtime.link, realDir: runtime.dir, binaryPath, port, child }`.
5. `closeBrowser` runs `bc stop` + `stopBrowser` then `removeBrowserRuntime({ link: browser.runtimeDir, dir: browser.realDir })` in a `finally`, so a stop throw still removes the files.
6. `page-measure.d.mts`: `IsolatedBrowser` gains `realDir: string`.
7. The planned tests go green: `bun test ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts` (5 tests), `bun test --test-name-pattern 'launch registers the real dir|dead runtime link' ./.claude/skills/_shared/libraries/page-measure.test.ts` (2 tests), and `bun test ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts` stays green.

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs` — `bc` :313-329, `bcTransient`/`bcOk` :355-379, `launchBrowser` :400-451, `makeRuntimeDir`+comment :460-470, `launchIsolatedBrowser` :472-513, `closeBrowser` :515-520.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — the helpers it now exports (read its tail).
- `.claude/skills/_shared/libraries/page-measure-runtime.test.ts` + the two new cases in `page-measure.test.ts` — read them; they are the contract. They are red now by design.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `page-measure.mjs`, `page-measure.d.mts` only. Consumes from `browser-owner/index.mjs` (on HEAD): `mintBrowserRuntime(prefix) → {link, dir}`, `removeBrowserRuntime({link,dir})`; `browserEnvTags(dir)` already exists. `IsolatedBrowser` gains `realDir: string` — `runtimeDir` keeps meaning the path blepsis ops use (the link), so `bcOk` callers and `openCaseBrowser`/`closeCaseBrowser` object spreads stay unchanged.

## 5. Do-not

- Do not edit any `.test.ts` file, `browser-owner/*`, `reaper.mjs`, or the anchor sites (`simple-banner.test.ts`, `scratch-writer-isolation.test.ts`, `mpa-navigation/run.js`) — other units own them. `page-measure-lifecycle.test.ts` still references the old single-dir shape and is expected to fail until the U5 consumer update; do not fix it, note it under Unverified criteria.
- Do not keep any `/tmp` fallback, length budget, or a second copy of mint/remove logic.
- Do not change `bcOk`'s throw shape or `TRANSIENT_RETRY_OPS`.
- A planned test that is wrong or stays red when the code is right is a mismatch returned to A, never a test fix.

## 6. Ordered steps

1. Read the listed surfaces.
2. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
3. Implement D3; commit (`feat(page-measure):`; no `Test-Change` trailer — no test file touched).
4. Run the three commands in §7; paste tails. If `page-measure-runtime` tests are flaky-slow rather than wrong, report wall time.

Size: 2 files, ~15 turns (each `bun test` counts as a turn).

## 7. Commands

- `bun test ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts`
- `bun test --test-name-pattern 'launch registers the real dir|dead runtime link' ./.claude/skills/_shared/libraries/page-measure.test.ts`
- `bun test ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts`

## 8. Done-when, evidence and report

Commit on the worktree HEAD; return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
