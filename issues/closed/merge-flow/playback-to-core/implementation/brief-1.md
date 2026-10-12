# Brief 1 — page-measure typed launch error (plan W1-U1, D2/D3/D8)

## 1. Goal

`page-measure.mjs` `launchIsolatedBrowser()` throws a typed `BrowserUnavailableError` instead of calling `process.exit(3)`, carrying the binary path and the launch diagnostic. Same cleanup, same stderr notes, `BROWSER_UNAVAILABLE` token preserved. Plan D2, D3, D8.

## 2. Acceptance criteria

1. `launchIsolatedBrowser()` never calls `process.exit`/`process.exit(3)`; on any failure it `rmSync`s the runtime dir (with the existing `page-measure: runtime removed` stderr line) and throws `BrowserUnavailableError`.
2. Error class: `export class BrowserUnavailableError extends Error` with `name = 'BrowserUnavailableError'`, fields `binary` (string|null) and `diagnostic` (string); message starts `BROWSER_UNAVAILABLE` and contains the binary description and the launch error.
3. Diagnostics: configured-override-missing → `CDP_BROWSER_BINARY=<path>` (or `CHROME_PATH=<path>`) + "does not exist"; bare PATH-probe miss → names the probed binaries (existing name list); spawn/exit/timeout of a resolved binary → resolved path + child stderr tail and/or exit code/timeout.
4. `launchBrowser()` captures the spawned browser's stderr (spawn stdio `['ignore','pipe','pipe']` or `'pipe'` with stdin ignored; bounded buffer, e.g. last ~8 KB) and reports it in the failure diagnostic; blepsis-missing keeps the `BLEPSIS_INSTALL` text inside the thrown error.
5. Comments fixed in the same edit: `page-measure.mjs` header ("exit code 3" line) + `launchIsolatedBrowser` docstring; `playback-probe.mjs` header line 37 and `motion-probe.mjs` header line 25 ("exit 3 BROWSER_UNAVAILABLE" → non-zero exit wording); `page-measure.d.mts` `launchIsolatedBrowser` comment.
6. `page-measure.d.mts` gains exported declarations `activateTab`, `bcOk`, `navigateTab`, `openBlankTab` (signatures below), `BrowserUnavailableError`, and corrected `launchIsolatedBrowser` comment. No `any`.
7. Success path unchanged: same stderr `page-measure: runtime ...` lines, same return shape.
8. Downstream contract held: uncaught throw prints `BROWSER_UNAVAILABLE ...` on stderr, exit 1 — `page-measure.test.ts:37`, `review-variants.mjs` missing-browser self-test, `run-fixtures.ts` missing-browser case all assert substring + non-zero only.

## 3. Read-first

- `.claude/skills/_shared/libraries/page-measure.mjs` (`resolveBrowserBinary` ~:241, `bc`/`bcOk` ~:255, `launchBrowser` ~:284, `makeRuntimeDir` ~:330, `launchIsolatedBrowser` ~:339, `closeBrowser` ~:359)
- `.claude/skills/_shared/libraries/page-measure.d.mts` (declaration style to copy)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs:34-47,730-760` (CLI caller pattern)
- `.claude/skills/_shared/libraries/page-measure.test.ts:36-58` (missing-browser contract test)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns: `.claude/skills/_shared/libraries/page-measure.mjs`, `page-measure.d.mts`, and exactly the two header comment lines in `kit/scripts/lib/playback-probe.mjs` and `kit/scripts/lib/motion-probe.mjs`.

Suggested minimal shape (judgment allowed, keep one code path):
- `launchBrowser(binary, runtimeDir)` returns success `{ child, port, blepsisMissing: false }` | `{ blepsisMissing: true }` | failure `{ diagnostic: string }`; capture stderr via pipe + bounded tail buffer; on spawn `'error'` event or early `exit`/`close`, record code + stderr tail; on `portFile` deadline, `timeout after ${LAUNCH_TIMEOUT_MS} ms` (+ stderr tail if any).
- `launchIsolatedBrowser()`: compute `const requested = process.env.CDP_BROWSER_BINARY?.trim() || process.env.CHROME_PATH?.trim()` for the error; `binary = resolveBrowserBinary(process.env)`; on any failure → `rmSync(runtimeDir)` + stderr removed line + `throw new BrowserUnavailableError(...)`. Message e.g. `BROWSER_UNAVAILABLE: CDP_BROWSER_BINARY=/nonexistent/x does not exist` / `BROWSER_UNAVAILABLE: no browser binary resolved (probed google-chrome-stable, google-chrome, chromium, chromium-browser, brave-browser, microsoft-edge on PATH)` / `BROWSER_UNAVAILABLE: /usr/bin/chromium exited 1 during launch: <stderr tail>`. blepsis-missing message includes `BLEPSIS_INSTALL`.
- `.d.mts` additions matching the .mjs exports:
  `export function activateTab(port: number, targetPrefix: string): Promise<void>;`
  `export function bcOk(runtimeDir: string, args: string[]): Promise<string>;`
  `export function navigateTab(browser: IsolatedBrowser, target: string, url: string): Promise<void>;`
  `export function openBlankTab(browser: IsolatedBrowser): Promise<string>;`
  `export class BrowserUnavailableError extends Error { binary: string | null; diagnostic: string; constructor(binary: string | null, diagnostic: string); }` (shape up to implementer, must match the .mjs class).

## 5. Do-not, reasons and exceptions

- No changes to any `.test.ts`/test behavior — tests are locked post-planning; a red test is a mismatch return.
- Do not drop or rename the `BROWSER_UNAVAILABLE` token or the `BLEPSIS_INSTALL` text — three callers substring-assert them; the exception is none.
- Do not change `resolveBrowserBinary`'s exported signature or other exports' signatures — shared library; exception: internal `launchBrowser` may change (private).
- Do not swallow launch errors into `null` returns — the typed throw is the point of this leaf.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. Read the read-first files; edit `page-measure.mjs` (class, stderr capture, throws, header/docstring). AC 1-4,7.
2. Edit `page-measure.d.mts`. AC 6.
3. Fix the two header comment lines in `playback-probe.mjs` and `motion-probe.mjs`. AC 5.
4. Run install + commands (section 7). Verify `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts` (missing-browser test at :37 must stay green; real-chrome tests run if `CHROME_PATH`/chromium exists, else skip).

Advisory size: ~3 files, under 15 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
AKROGON_BASE=349c15739585da00e78163c615d080cc279e940f bun run hooks:parity && bun run contracts:verify
```

Self-verification (run, paste output): `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts`, plus a missing-binary smoke: `CDP_BROWSER_BINARY=/nonexistent/x bun -e 'import("./.claude/skills/_shared/libraries/page-measure.mjs").then(m=>m.launchIsolatedBrowser()).catch(e=>{console.error(e.name,e.message);process.exit(1)})'` (expect `BrowserUnavailableError` + path in message, exit 1).

## 8. Done-when, evidence and report

Commit message `fix(page-measure): throw BrowserUnavailableError instead of exit(3)` (no `Test-Change` trailer needed — no test files touched). Paste: changed files/reasons, command outputs, missing-binary smoke output, limitations.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
