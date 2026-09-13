# Repair brief 1: review findings F1, F2, N1, N2

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/browser-port
Reviewed head: 12541c437. Source: review-A.md findings.

## 1. Goal

Repair the four recorded findings without weakening any criterion or test.

## 2. Acceptance criteria

1. **F1** — `node scripts/browser-core.mjs --port 1 list_tabs` exits non-zero and prints the `BrowserCoreError` envelope on stderr: an `Error:` line plus `JSON.stringify(e.toJSON())` containing `"code":"port_unreachable"`, matching `cdp-core.mjs`'s catch behavior. Fix the adapter `main().catch`: `if (e instanceof BrowserCoreError)` → message + `e.toJSON()`; else existing stack path.
2. **F2** — `render.parity.test.mjs` and `render.pipeline.test.mjs` skip only when the harness throws its fixture-resolution error (`Unable to locate parity fixtures`); any other import failure (missing pixelmatch/pngjs, syntax error) must propagate and fail. Minimal fix: in the catch, rethrow unless `err.message` includes `Unable to locate parity fixtures`. Do not edit `tests/helpers/render-harness.mjs`.
3. **N1** — `cdp-core.mjs --port N <cmd>` validates the command word before fetching. Replace the current rejection-list check with a positive set: port-valid commands = `NEEDS_TARGET` ∪ `{list, ls, open}`; anything else (`stop`, meta, `help`, `_daemon`, unknown words) exits 1 with the `--port cannot be used with <cmd>` message before any fetch. Verify: `--port 1 bogus_cmd` exits 1 with no port file written (check `BROWSER_CORE_RUNTIME_DIR` stays empty).
4. **N2** — `cliEnv()` in `port-override.test.mjs` no longer leaks a tmp dir per call: hoist one `mkdtempSync` per file (or per test) with `rmSync` cleanup in `after`/finally.
5. All existing tests still pass; new/updated assertions cover F1 (adapter stderr JSON), F2 (a non-fixture import failure still fails — e.g. assert the catch rethrows on a different message via a unit-level check or code inspection note), N1 (no fetch before command validation — assert no file written on `bogus_cmd`).

## 3. Read-first

- `.claude/browser-core/scripts/browser-core.mjs` — `main().catch` tail
- `.claude/browser-core/scripts/cdp-core.mjs` — `--port` parse block in `main()`, `NEEDS_TARGET`, error-print pattern at file tail (`e instanceof BrowserCoreError` → `Error:` + `toJSON()`)
- `.claude/browser-core/tests/integration/render.{parity,pipeline}.test.mjs` — current try/catch dynamic import
- `.claude/browser-core/tests/helpers/render-harness.mjs` :21 — the exact throw message
- `.claude/browser-core/tests/unit/port-override.test.mjs` — `cliEnv()`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `scripts/browser-core.mjs`: `main().catch` BrowserCoreError branch.
- `scripts/cdp-core.mjs`: positive command-set check before `applyPortOverride`.
- `tests/integration/render.parity.test.mjs`, `render.pipeline.test.mjs`: narrow the catch.
- `tests/unit/port-override.test.mjs`: cliEnv cleanup + new assertions for F1/N1.

## 5. Do-not

- Do not weaken or delete any existing assertion; do not touch the harness, other scripts, or files outside `.claude/browser-core/`.
- Do not change the `--port` semantics, error codes, or discovery order — only the defects named.
- Mismatch → return evidence to B; exception is a revised brief from B.

## 6. Ordered steps

1. Reproduce F1: `node scripts/browser-core.mjs --port 1 list_tabs` → note raw stack. Fix catch; re-run → JSON envelope.
2. N1: reorder validation in cdp-core `main()`; verify `--port 1 bogus_cmd` writes nothing.
3. F2: narrow both catches; verify suite still skips cleanly and a simulated non-fixture error would propagate (inspection + comment-free code).
4. N2 + new test assertions; run changed tests.

Advisory size: 4 files, under 20 turns.

## 7. Commands

```
cd .claude/browser-core && node --test --test-concurrency=1 tests/unit/port-override.test.mjs tests/integration/render.parity.test.mjs tests/integration/render.pipeline.test.mjs tests/integration/render.launch.test.mjs tests/integration/port-flag.test.mjs
node scripts/browser-core.mjs --port 1 list_tabs; echo "exit=$?"   # expect JSON envelope, non-zero
BROWSER_CORE_RUNTIME_DIR=$(mktemp -d) node scripts/cdp-core.mjs --port 1 bogus_cmd; echo "exit=$?"  # expect usage error, empty dir
```

## 8. Done-when, evidence and report

All four findings repaired with pasted command output. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
