# Sub-brief 2: integration fixtures + deps

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/browser-port

Prerequisite: sub-brief 1 landed ( `--port` flag + `applyPortOverride` exist in `scripts/`).

## 1. Goal

Plan D7 integration half: prove both done-criteria against a real headless Chromium, and restore `node_modules` so the full suite can run.

## 2. Acceptance criteria

1. Fixture A: launch `resolveChromeBinary()` headless (`--headless=new --remote-debugging-port=<free> --user-data-dir=<tmp> --no-first-run --no-default-browser-check --disable-gpu`), then `spawnSync node scripts/browser-core.mjs --port <N> list_tabs` with env `HOME=<tmp-home>`, `BROWSER_CORE_RUNTIME_DIR=<tmp>/runtime`, `BROWSER_CORE_QUIET=1` → exit 0; `<runtime>/DevToolsActivePort` exists, line 1 = `<N>`, line 2 starts `/devtools/browser/`.
2. Fixture A follow-up: `spawnSync node scripts/cdp-core.mjs list` with the same env, no flag → exit 0 (runtime port file discovered).
3. Fixture B: launch with `--remote-debugging-port=0`, poll for `<userDataDir>/DevToolsActivePort` (≤10s), then `spawnSync node scripts/cdp-core.mjs list` with `CDP_PORT_FILE=<that file>` + isolated HOME → exit 0.
4. `t.skip('Chrome binary not available on this host')` when `resolveChromeBinary()` throws — copy the pattern from `tests/integration/render.launch.test.mjs`.
5. `npm ci` run in `.claude/browser-core` so `pixelmatch`/`pngjs`/`jpeg-js` resolve.

## 3. Read-first

- `.claude/browser-core/tests/integration/render.launch.test.mjs` — skip pattern, spawnSync env pattern
- `.claude/browser-core/scripts/render.mjs` — `resolveChromeBinary` (:262), `buildChromeLaunchArgs` (:341), `waitForDevToolsActivePort` (:354) for the poll loop shape
- `.claude/browser-core/tests/unit/cdp-core-cli.test.mjs` — `childEnv` HOME-isolation pattern
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/browser-core/tests/integration/port-flag.test.mjs` only. No script changes expected; if a defect surfaces, return a mismatch with evidence.
- Free port: `net.createServer().listen(0)` → `address().port` → close (accepted race).
- Kill children in `finally` (`child.kill('SIGKILL')`), `rmSync` temp dirs.

## 5. Do-not

- No new dependencies; no Playwright. No changes outside `.claude/browser-core/`.
- Do not touch `scripts/` — a needed script change is a mismatch returned to B with evidence.
- Do not assert on tab-list contents beyond exit 0 (about:blank tab presence varies by Chrome version).
- Mismatch → return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. `cd .claude/browser-core && npm ci`.
2. Write `tests/integration/port-flag.test.mjs` (fixtures A, A-followup, B).
3. Run the changed-test command until green (chromium is at /usr/bin/chromium; `resolveChromeBinary` probes `chromium` on linux).

Advisory size: 1 file, under 20 turns.

## 7. Commands

```
cd .claude/browser-core && node --test --test-concurrency=1 tests/integration/port-flag.test.mjs
```

## 8. Done-when, evidence and report

Both fixtures pass (or skip with reason) with pasted output; `npm ci` result noted. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
