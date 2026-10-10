# Brief 1: page-measure full-id usage, runtime-dir logging, version floor + tests

## 1. Goal

Implement plan.md D1-D7 for leaf `page-measure-full-id`: `page-measure.mjs` asserts the 32-hex target id blepsis 8f3ec8e prints, logs its runtime dir and teardown to stderr, and gains `page-measure-full-id.test.ts` proving ops run without `pages.json` and the refusal names 8f3ec8e.

## 2. Acceptance criteria

1. `openBlankTab` throws an `Error` naming `8f3ec8e` when `blepsis open_tab` output yields a non-32-hex id (e.g. old 8-char prefix).
2. `launchIsolatedBrowser` writes `page-measure: runtime <dir>` to stderr right after `makeRuntimeDir()`; every `rmSync(runtimeDir)` site (two failure paths + `closeBrowser`) writes `page-measure: runtime removed <dir>` to stderr.
3. New test file passes: full-id ops (navigate, eval, stop) succeed with `pages.json` deleted before each op; a spawned child shows both log lines naming `browser.runtimeDir`; a PATH-shadowed stub `blepsis` printing an 8-hex id makes `openBlankTab` throw naming `8f3ec8e`.
4. Deliberate breaks shown once each (record output, revert): removing the 32-hex assert turns the refusal test red; removing the log lines turns the log test red.
5. No edits to `verify-script-execution.js` or the fixture stub (plan D4). No signature or export changes.

## 3. Read first

- `.claude/skills/_shared/libraries/page-measure.mjs` — `openBlankTab` :382-387, `launchIsolatedBrowser`/`makeRuntimeDir`/`closeBrowser` :296-330, `bc`/`bcOk` :253-269.
- `.claude/skills/_shared/libraries/page-measure.test.ts` — Chrome gating (`CHROME_PATH` → `/usr/bin/chromium`), `serveStatic` fixture use, spawned `-e` child pattern.
- `.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts` — in-process `browser.runtimeDir` use and cleanup assertions.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Plan (binding facts copied here; file at `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-gate/page-measure-full-id/plan.md` if needed).

## 4. Change list and interfaces

Owned paths (edit/create only these):

- `.claude/skills/_shared/libraries/page-measure.mjs` — in `openBlankTab`, after `opened.match(/Opened new tab: (\S+)/)[1]`, assert `/^[0-9A-F]{32}$/i.test(target)` and throw `Error` with message containing `8f3ec8e`, the observed id, and the existing `BLEPSIS_INSTALL` constant (e.g. `blepsis open_tab returned a short target id "<id>"; page-measure requires blepsis >= 8f3ec8e (full target ids).` + install line). Add the two stderr writes. One header comment line: requires blepsis >= 8f3ec8e.
- `.claude/skills/_shared/libraries/page-measure-full-id.test.ts` — new, three tests:
  - T1 (real Chrome + PATH blepsis, same gate as page-measure.test.ts): `launchIsolatedBrowser` → `openBlankTab` → assert 32-hex id → `rmSync(join(browser.runtimeDir, 'pages.json'), {force:true})` before each of `navigateTab` (to a `serveStatic` fixture page), `evalOnPage(target,'JSON.stringify(1+1)')`, `closePage`; `closeBrowser` in finally.
  - T2 (spawned `process.execPath -e` child like the BROWSER_UNAVAILABLE test): child runs launch → `openBlankTab` → `closeBrowser` and prints `browser.runtimeDir` to stdout; parent asserts child stderr contains `page-measure: runtime <dir>` and `page-measure: runtime removed <dir>` with that dir.
  - T3 (spawned child, no Chrome): prepend a shim dir to PATH containing an executable `blepsis` (writeFileSync then `chmodSync(..., 0o755)` — lesson: writeFile produces 0644, spawn fails EACCES) whose `open_tab` prints `Opened new tab: ABCD1234  about:blank` and which exits 0 silently on `list_tabs`; child calls `openBlankTab({ runtimeDir: <existing tmp dir>, port: 0 })` — the throw precedes `activateTab`, so `port`/`child` are never touched; parent asserts non-zero/throws output naming `8f3ec8e`.

Interfaces unchanged: all exports stay as-is; `browser` object shape `{runtimeDir, binaryPath, port, child}` unchanged.

This unit is wave 1, sole unit, no prerequisites, no shared worker resource.

## 5. Do-not

- Do not edit `verify-script-execution.js`, `fixtures/script-execution-gate/bin/blepsis*` or any caller — scope is the two owned paths; a conflict returns a mismatch, exception: none.
- Do not log on stdout — callers parse it; stderr only.
- Do not touch blepsis, `activateTab`, `bc`, or change export signatures.
- Do not add config flags, fallbacks, or retries — refusal is the designed behavior.
- Restated: exclusions exist to keep the diff to one file's behavior change plus its test; any scope need returns a mismatch to A.

## 6. Ordered steps

1. Write test file (criteria 1-3), shim chmod 0755.
2. Run `bun test ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts` — T1/T2 should already pass on unmodified code except logging lines fail (expected red on T2); T3 red. Record which are red.
3. Edit `page-measure.mjs` (assert + two stderr writes + comment line).
4. Rerun the file: all green.
5. Deliberate breaks (criterion 4): comment out the 32-hex assert → T3 red, record; comment out log writes → T2 red, record; restore.
6. Run section-7 command.
7. Commit one commit on the detached worktree; fill report below.

Advisory size: 2 files, ~30 turns.

## 7. Commands

```
AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188 sh -c 'bun run hooks:parity && bun run contracts:verify'
```

First, in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` (needed once if node_modules absent). Also run and paste `bun test ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts` results as development evidence (note: `bun test` needs the `./` prefix).

## 8. Done-when

All 5 acceptance criteria hold, section-7 command green, one commit containing only the two owned files, report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
