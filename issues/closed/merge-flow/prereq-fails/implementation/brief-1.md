# Brief 1 — run-fixtures Chrome prerequisite fails MISSING_PREREQ (plan D2)

## 1. Goal

The `run-fixtures.ts` case "rendered-review prep captures real pages through headless chrome" must fail with a named prerequisite when no Chrome/Chrome-family browser is resolvable, instead of returning `'pass'`. Plan decision D2 of leaf `prereq-fails`.

## 2. Numbered acceptance criteria

1. `page-measure.mjs` exports `resolveBrowserBinary(env)` (the existing private function at ~:240); `page-measure.d.mts` declares it as `(env: Record<string, string | undefined>) => string | null`. No other change to either file.
2. `run-fixtures.ts` imports `resolveBrowserBinary` from `../../_shared/libraries/page-measure.mjs` and in the chrome case replaces the inline four-name `which` probe with `const chromeBinary = resolveBrowserBinary(process.env)`. The `find((name) => spawnSync('which'...))` list and the `if (chromeBinary === undefined) return 'pass'` line are removed; on `null` the case calls `fail(...)` with a message containing `MISSING_PREREQ(headless Chrome)`, where it is looked up (`CDP_BROWSER_BINARY`/`CHROME_PATH` env then PATH names) and how to provide it (install a browser or set CHROME_PATH).
3. `run-fixtures.ts` accepts `--only <substring>`: inside `run()` (and the `--selfcheck` list may stay unfiltered), cases whose `name` does not include the substring are not executed and appear in output as `SKIP <name>` rather than `PASS`. Implement by a filtering `capture` wrapper — do not change the `CaseResult` type or `fail`/`printResults` signatures.
4. With Chrome present, `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'` exits 0 and prints `PASS rendered-review prep captures real pages through headless chrome`.
5. With no Chrome resolvable the same command exits non-zero and the output contains `MISSING_PREREQ(headless Chrome)`.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — chrome case ~:3043-3046; `capture`/`fail`/`CaseResult`/`printResults` ~:78-115; `run()` and the tail `:3659-3677`; `--selfcheck`/`--integration` flag parsing ~:64-72.
- `.claude/skills/_shared/libraries/page-measure.mjs` — `resolveBrowserBinary` :240-248 and `probePath` :236-239 (just add `export`).
- `.claude/skills/_shared/libraries/page-measure.d.mts` — export list.
- Pattern to copy for the MISSING_PREREQ message shape: `BROWSER_UNAVAILABLE` handling in `page-measure.mjs` :340-356.
- `.claude/hooks/tests/prereq-fails.test.ts` (read only — it is the acceptance proof; do NOT edit it) — the chrome assertions at its first and sixth tests.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths (edit ONLY these):
- `.claude/skills/_shared/libraries/page-measure.mjs` — one-word `export` added.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — declaration line for `resolveBrowserBinary`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — import, chrome-case rewrite, `--only` filter wrapper.

Prerequisites landing first: none. Shared test resource: none. Consumed output: none.

Exact failure message (copy verbatim):
`MISSING_PREREQ(headless Chrome): browser binary not found via CDP_BROWSER_BINARY or CHROME_PATH env, then PATH lookup of google-chrome-stable / google-chrome / chromium / chromium-browser / brave-browser / microsoft-edge. Provide it: install one of those browsers or set CHROME_PATH to a Chrome binary path`

`--only` parsing: read the value after `--only` in `Bun.argv` (the file already reads `Bun.argv` for `--selfcheck`/`--integration`). A clean way that keeps every existing `capture(...)` call site untouched:

```ts
const ONLY = (() => { const i = Bun.argv.indexOf('--only'); return i === -1 ? null : (Bun.argv[i + 1] ?? ''); })();
const captureCase = (name: string, fn: () => unknown | Promise<unknown>): Promise<CaseResult> =>
  ONLY !== null && !name.includes(ONLY)
    ? Promise.resolve({ name: 'SKIP ' + name, status: 'pass' })
    : capture(name, fn);
```

then replace `capture(` call sites inside `run()` with `captureCase(` (the `results.push(await capture(...))` pattern stays identical; do not touch `expectHalt` cases unless they should also filter — simplest correct behavior: filter only `capture` calls, leaving `expectHalt` and multi-result pushes running. If a name can't reach the filter cheaply, it may keep `capture`). The final `SKIP`-printed rows must read `SKIP <name>` — printing `SKIP ` + name as the case name achieves that with zero `printResults` changes.

## 5. Do-not, reasons and exceptions

- Do NOT edit `.claude/hooks/tests/prereq-fails.test.ts` or any other `*.test.*` file besides `run-fixtures.ts`: tests are locked after planning; a red planned test is a mismatch returned to A, not a test fix.
- Do NOT add a `CaseResult.status` variant, restructure `printResults`, or add a new helper module: smallest diff inside the listed files.
- Do NOT touch `prepare-rendered-review.ts`, `satellite-site-capture.ts`, or the lighthouse `process.exit(0)` skip at run-fixtures.ts ~:70-72: it is a routing skip that must stay (brief criterion 4).
- Do NOT change `resolveBrowserBinary`'s logic or candidate list: it is shared with the live capture path.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing it.

Restated: locked tests stay locked, no interface or type-shape changes beyond the listed export, no edits outside the three owned files, no touching the lighthouse routing skip; any conflict → mismatch, unless A revises this brief.

## 6. Ordered steps

1. Read the three source files and `prereq-fails.test.ts` chrome assertions (criteria 4-5).
2. Add `export` to `resolveBrowserBinary` in `page-measure.mjs`; add the declaration to `page-measure.d.mts`.
3. In `run-fixtures.ts`: add the import, the `ONLY` parse + `captureCase` wrapper near `capture`, swap `capture(` → `captureCase(` inside `run()`, and rewrite the chrome case's probe branch to use `resolveBrowserBinary(process.env)` + `fail(<verbatim message>)` on `null`.
4. Run `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'` — expect PASS + exit 0 (Chrome is installed at /usr/bin/chromium and /usr/bin/google-chrome-stable). This is the acceptance evidence for criteria 2-4.
5. Verify no-other-cases-ran evidence: output lines for other cases read `SKIP <name>` and total run time is seconds, not minutes.
6. Run the section 7 command; commit.

Advisory size: 3 files, under 14 turns.

## 7. Commands

```sh
akrogon run-check --name 'test_changed' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

with `AKROGON_BASE=83e0a1a21c774425d61b92464c2feeb393702383` in the environment. Install deps first with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree if `node_modules` is absent. Also run the step-4 command above as your unit proof.

## 8. Done-when, evidence and report

All five acceptance criteria hold with pasted command output (the step-4 run's PASS line and exit code, the SKIP lines, and the `test_changed` result). Your commit must end with a `Test-Change:` trailer block — `run-fixtures.ts` matches the test-path rule, and `page-measure.mjs` does not. Final commit trailers:

```
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts brief prereq-fails criterion 1: chrome case returns pass when its browser prerequisite is missing — the proof requires it to fail naming the prerequisite and how to provide it; also adds --only so the proof runs this case alone
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
