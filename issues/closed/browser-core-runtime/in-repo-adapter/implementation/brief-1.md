# Brief 1: daemon ownership + live getWsUrl in cdp-core.mjs

## 1. Goal

Implement plan decisions D3, D4, D5, D6 in `.claude/browser-core/scripts/cdp-core.mjs` of the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/in-repo-adapter`: per-daemon owner records, a connect/stop ownership gate that refuses foreign and unowned daemons without killing them, and `getWsUrl` returning the live `/json/version` `webSocketDebuggerUrl` instead of the port file's stale line 2.

## 2. Numbered acceptance criteria

1. `runDaemon` writes `RUNTIME_DIR/browser-core-<targetId>.owner.json` (mode `0o600`) containing `{adapter_path, pid, started_at}` before `server.listen(sp)`; `adapter_path` is `fileURLToPath(import.meta.url)`. The file is deleted in the `shutdown()` `.finally` block (next to the existing `unlinkSync(sp)`) and by `stopDaemons` after a successful `stop`.
2. `daemonOwnership(targetId)` returns `'owned' | 'foreign' | 'unowned'`: `owned` when the record's `adapter_path` equals this module's path; `unowned` when the record is missing, unreadable, or malformed; `foreign` otherwise.
3. `getOrStartTabDaemon` on successful socket connect: `owned` returns the connection; `foreign`/`unowned` destroys it and throws `BrowserCoreError` `code: 'daemon_foreign'`, `retryable: false`, `context: {targetId, owner}` where `owner` is the recorded `adapter_path` or `null`. The daemon is never sent a command and never killed. On connect failure, socket AND owner file are unlinked before respawn.
4. `stopDaemons` applies the same gate before sending `stop`: foreign/unowned writes an error line for that target, sets `hadFailure`, and leaves the daemon running; a dead socket unlinks socket + owner file.
5. `getWsUrl` returns the probed `webSocketDebuggerUrl` verbatim after validating it is a non-empty string that `new URL` parses with `ws:`/`wss:` protocol; missing/malformed pushes `{path, port, reason: 'missing_ws_url'}` to `dead` and continues. Port-file line 2 is never returned.
6. `getOrStartTabDaemon`, `stopDaemons`, `daemonOwnership` are exported.
7. New `tests/unit/daemon-ownership.test.mjs` proves: legacy unowned live socket → `daemon_foreign` and the fake server still accepts connections after; foreign record → `daemon_foreign` with `context.owner` and server still alive; owned record → connect succeeds; `stopDaemons` against foreign/unowned records → error reported, fake server never receives `stop`, still alive.
8. `tests/unit/discovery.test.mjs` gains: stale-UUID case (port file line 2 `STALE-UUID`, stub `/json/version` answers `LIVE-UUID` → returned URL contains `LIVE-UUID`, never `STALE-UUID`); missing `webSocketDebuggerUrl` → `ChromeNotFoundError` with `missing_ws_url` in `dead_candidates`.

## 3. Read-first list

- `.claude/browser-core/scripts/cdp-core.mjs` — :28-33 imports, :64-72 `RUNTIME_DIR`/`PAGES_CACHE`, :94-98 `sockPath`, :104-128 `BrowserCoreError`, :292-324 `probeCdpVersion`, :326-353 `getWsUrl`, :364-397 `applyPortOverride` (existing wsUrl validation to mirror), :1894-1990 `runDaemon` + `shutdown()`, :2209-2232 `getOrStartTabDaemon`, :2286-2310 `stopDaemons`, :2556-2558 direct-invocation check
- `.claude/browser-core/tests/unit/discovery.test.mjs` — `loadCore` cache-bust, `startStub`, `saveEnv`/`restoreEnv` patterns to copy
- `.claude/browser-core/tests/unit/runtime-dir.test.mjs` — `BROWSER_CORE_RUNTIME_DIR` env pattern
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `cdp-core.mjs`: add `fileURLToPath` to the `node:url` import (already imports `pathToFileURL` from it); add `ownerPath(targetId)` helper beside `sockPath`; add `daemonOwnership`; write/unlink owner file in `runDaemon`; gate in `getOrStartTabDaemon` and `stopDaemons`; rewrite the `getWsUrl` probe branch; export the three functions.
- Owner record shape: `{adapter_path: string, pid: number, started_at: string}` — `adapter_path` = `fileURLToPath(import.meta.url)` resolved once at module top.
- `daemonOwnership(targetId): 'owned' | 'foreign' | 'unowned'`.
- New test file `tests/unit/daemon-ownership.test.mjs`; edits to `tests/unit/discovery.test.mjs`.
- Test seam for ownership: `process.argv[1]` is irrelevant — ownership compares `fileURLToPath(import.meta.url)` of `cdp-core.mjs`, so a test writes a record with that exact path for `owned`, any other absolute path for `foreign`, and no record for `unowned`. A fake `net.Server` listening at `sockPath(targetId)` stands in for a live daemon; `connectToSocket` succeeds against it.

## 5. Do-not, reasons and exceptions

- Do not touch `pages.json` — it is a page-list cache rewritten by `list`/`open`, not the daemon registry; the owner file is per-daemon.
- Do not add adoption, migration, or kill paths for foreign/unowned daemons — the criterion is refusal without adopt-or-kill.
- Do not change `probeCdpVersion`, `applyPortOverride`, `devToolsCandidatePaths`, or the `DevToolsActivePort` write format — sibling leaf `dedicated-profile` owns those.
- Do not edit docs, package.json, fixtures, or delete install scripts — that is brief 2.
- Do not weaken or skip the negative tests — they are the mandatory evidence for criteria 3, 4, 5.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist because the refusal semantics and the sibling-leaf boundary are the locked design; violating either silently produces a wrong or conflicting implementation.

## 6. Ordered steps

1. Write `tests/unit/daemon-ownership.test.mjs` and the two new `discovery.test.mjs` cases first; run them, paste the red output → criteria 7, 8.
2. `cdp-core.mjs`: `ownerPath` + `daemonOwnership` + owner write in `runDaemon` + unlink in `shutdown().finally` → criteria 1, 2.
3. `cdp-core.mjs`: gates in `getOrStartTabDaemon` and `stopDaemons` + exports → criteria 3, 4, 6.
4. `cdp-core.mjs`: `getWsUrl` live-URL return → criterion 5.
5. Run the changed-test command; paste green output → all criteria.

Advisory size: about 3 files and under 20 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/in-repo-adapter/.claude/browser-core && node --test tests/unit/daemon-ownership.test.mjs tests/unit/discovery.test.mjs
```

## 8. Done-when, evidence and report

All eight criteria hold; red-then-green output pasted for the new tests; `node --test` on both files green. Note any limitation (e.g. legacy daemons cannot be stopped via CLI — that is intended, plan D10).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
