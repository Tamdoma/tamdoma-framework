# Brief 3 — playback-probe.d.mts declaration (plan W1-U3, D7)

## 1. Goal

Create `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.d.mts` — the type surface for `playback-probe.mjs`, in the same style as `page-measure.d.mts`, so the moved playback test compiles under the repo's inline strict tsc (`skills:typecheck`). Plan D7. No `allowJs` anywhere.

## 2. Acceptance criteria

1. File exists beside `playback-probe.mjs`, first-line comment `// Type surface for playback-probe.mjs (sibling). <one-line who imports it>` matching `page-measure.d.mts` style.
2. Exports cover exactly the names consumers import: `validatePlaybackMap`, `TOGGLE_POINT_EXPR`, `PAUSE_PERSIST_EXPR`, `runPlaybackProbe` (verify against `.claude/hooks/tests/playback-probe.test.ts` current imports and `playback-probe.mjs` `export` lines).
3. Types: `PlaybackProbeMap`/`PlaybackProbeRecord` interfaces (map: `schema`, `artifact: {path, sha256}`, `items` array; record: `schema: string`, `artifact: {path: string; sha256: string}`, `items: Record<string, unknown>[]`, index signature allowed), signatures:
   `validatePlaybackMap(map: unknown): string[]`
   `TOGGLE_POINT_EXPR(sel: string): string`
   `PAUSE_PERSIST_EXPR(sel: string): string`
   `runPlaybackProbe(browser: unknown, url: string, map: PlaybackProbeMap, requests?: unknown): Promise<PlaybackProbeRecord>`
   (`browser: unknown` is deliberate — avoids a cross-declaration .mjs import; the test only passes it through.)
4. No `any`, no `@ts-*`, no stub bodies — declarations only.
5. `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun <the .d.mts>` passes.

## 3. Read-first

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` (`export` lines: `validatePlaybackMap` ~:283, `TOGGLE_POINT_EXPR` ~:117, `PAUSE_PERSIST_EXPR` ~:147, `runPlaybackProbe` ~:700)
- `.claude/skills/_shared/libraries/page-measure.d.mts` (style to copy)
- `.claude/hooks/tests/playback-probe.test.ts` (imports the moved test will keep: `PAUSE_PERSIST_EXPR, TOGGLE_POINT_EXPR, runPlaybackProbe`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.d.mts` (new file only).

Prerequisite landed before you: none (wave 1). Do not create or edit any other file.

## 5. Do-not, reasons and exceptions

- Do not touch `playback-probe.mjs`, the test file, `package.json`, or `motion-probe.mjs` — other units own them; no exception.
- Do not enable `allowJs`/`checkJs` or type the .mjs body — the design's declaration-only approach; no exception.
- Keep `browser: unknown` — tightening to `IsolatedBrowser` needs a cross-.mjs import that adds a maintenance surface for zero consumer benefit.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. Read `playback-probe.mjs` exports and the test's imports; write the `.d.mts`.
2. Run commands (section 7) + self-verify the tsc line in AC 5.
3. Commit `types(playback-probe): declaration surface for moved test` (no `Test-Change` trailer — `.d.mts` matches no test-file rule).

Advisory size: 1 file, under 8 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
AKROGON_BASE=349c15739585da00e78163c615d080cc279e940f bun run hooks:parity && bun run contracts:verify
```

Self-verify: `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.d.mts`

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
