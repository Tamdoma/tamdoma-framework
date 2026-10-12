# Brief 2 — move playback-probe.test.ts beside the probe library (plan W1-U2, D1/D4/D7)

## 1. Goal

`git mv` the real-browser playback test out of the `hooks:selftest` glob into `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/`, fix imports/fixture path, move browser launch inside the cleanup scope, and make it compile under the repo's strict inline tsc flags. Plan D1, D4, D7 test side.

## 2. Acceptance criteria

1. File moved (git history preserved via `git mv`) to `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`; old path gone.
2. Relative imports fixed: `../../../../_shared/libraries/static-http.mjs`, `../../../../_shared/libraries/page-measure.mjs`, `./playback-probe.mjs`.
3. `FIXTURES` resolves `.claude/hooks/tests/fixtures/mockup-video` via `import.meta.dir` (fixture stays shared — `media-intake-spine.test.ts` and `driver-failure-mode.test.ts` use it; do NOT move the fixture).
4. Launch inside cleanup scope in BOTH `withProbeSite` and the second test: `let browser: IsolatedBrowser | undefined` (or `| null`); `browser = await launchIsolatedBrowser()` inside `try`; `finally` does `if (browser) await closeBrowser(browser); await server.close(); rmSync(root, ...)`. Mirrors the `playback-probe.mjs` CLI pattern. A launch throw must still close the server and remove the scratch root.
5. Compiles under `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun <file>` (this needs `playback-probe.d.mts` from another unit, which does NOT exist in your worktree — so typecheck-readiness means: annotate/cast `evalOnPage` results (`Promise<unknown>`) to `Record<string, unknown>` and field types as needed; `runPlaybackProbe` returns `PlaybackProbeRecord` whose `items` is `Record<string, unknown>[]`; `browser` params stay inferred; `bcOk` returns `Promise<string>`; `server` is `StaticServer`; `point.x/y` numbers via `as`/field access on the cast object).
6. No test semantics, fixtures, names, timeouts, or expected values change beyond the listed edits. `import.meta.dir`-relative paths only.
7. Commit carries TWO `Test-Change:` trailers (section 8).

## 3. Read-first

- `.claude/hooks/tests/playback-probe.test.ts` (the file being moved — 4 tests, `withProbeSite` :21-50, inline server/browser :99-150)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs:40-50,730-760` (import style + `let browser` CLI pattern)
- `.claude/skills/_shared/libraries/page-measure.d.mts`, `static-http.d.mts` (types the moved file compiles against; NOTE your worktree's copy may lack `activateTab/bcOk/navigateTab/openBlankTab` — unit 1 adds them; write the imports as the final .d.mts will declare: `activateTab(port: number, targetPrefix: string)`, `bcOk(runtimeDir: string, args: string[]): Promise<string>`, `navigateTab(browser, target, url)`, `openBlankTab(browser): Promise<string>`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/playback-probe.test.ts` (delete via mv) and `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (add).

Interfaces consumed (from other units, do not create): `playback-probe.d.mts` will declare `runPlaybackProbe(browser: unknown, url: string, map: unknown, requests?: unknown): Promise<PlaybackProbeRecord>`, `TOGGLE_POINT_EXPR(sel: string): string`, `PAUSE_PERSIST_EXPR(sel: string): string`; `page-measure.d.mts` will declare the four ops above plus `BrowserUnavailableError`. Write the test against those shapes.

Prerequisite landed before you: none (wave 1, HEAD `ad12461aa`).

## 5. Do-not, reasons and exceptions

- No new tests, no deleted assertions, no changed expectations — tests are locked; a test you believe is wrong is a mismatch return.
- Do not move or copy the `mockup-video` fixture — shared resource; no exception.
- Do not edit `playback-probe.mjs`, `page-measure.mjs`, or any `.d.mts` — other units own them.
- Do not edit `package.json` — wave 2 owns it.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. `git mv .claude/hooks/tests/playback-probe.test.ts .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`
2. Rewrite the three imports (AC 2) and `FIXTURES` (AC 3).
3. Restructure both launch sites per AC 4 (copy the `let browser` pattern from `playback-probe.mjs:736`).
4. Type-align for strict tsc (AC 5): `const record = await probe(entry)` already `as Record<string, unknown>`; cast `evalOnPage` results, type `point`/`out`/`r` fields; keep all assertions identical.
5. Run commands (section 7) + self-verify `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (real browser run, ~1-3 min; green = AC 1-4 verified).
6. Commit with both trailers.

Advisory size: 1 file, under 12 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
AKROGON_BASE=349c15739585da00e78163c615d080cc279e940f bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Commit `test(playback-probe): move real-browser proof beside probe library` ending with trailers:

```
Test-Change: .claude/hooks/tests/playback-probe.test.ts moved beside playback-probe.mjs per plan D1; no expectation changed
Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts moved in from hooks/tests with fixed imports, fixture path, and launch-inside-cleanup-scope; no existing expectation changed
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
