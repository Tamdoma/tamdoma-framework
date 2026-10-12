# Review A — playback-to-core check.review

Base: `349c15739` → reviewed head `1a9e863f6` (10 files, +231/−47, 10 commits incl. planning-era test commit `ad12461aa`).

## Evidence inspected

- Full `git diff $BASE...HEAD` read: `page-measure.mjs/.d.mts`, `playback-probe.test.ts` (rename verified — old path absent, new file 92% similar), `playback-probe.d.mts`, `playback-launch-failure.test.ts`, `playback-lane.test.ts`, `verify-aliases.test.ts`, `motion-probe.mjs`/`playback-probe.mjs` header lines, `package.json`.
- `implementation/report.md`, `compare-selftest-1.md`, plan.md decisions D1–D9, design binding Q2 2a.
- Live greps: only `playback-lane.test.ts` (its own regex list) matches `launchIsolatedBrowser|page-measure|@playwright` under `.claude/hooks/tests/*.test.ts` — the selftest glob is browser-free.
- `git status` clean; all worker worktrees removed.

## Criteria vs. diff

1. **Selftest launches no browser** — file moved out of the glob; the lane guard `playback-lane.test.ts` scans every sibling for `page-measure.mjs`/`launchIsolatedBrowser`/`@playwright/test` imports. `runMotionProbe` callers in selftest pass `browser: null` — no launch vector left.
2. **Own core member, once** — `test:playback-probe` appended to `framework:verify:core` only; rest-a/rest-b/fast/selftest untouched. `verify-aliases` closure test (each script reached exactly once) green post-correction.
3. **Missing binary → named reason, normal exit, cleanup** — `BrowserUnavailableError` carries `binary` + `diagnostic`; every failure path names the resolved path or the configured var value plus the launch error (ENOENT/exit code+stderr tail/timeout/PATH-probe names/blepsis install). `launch-launch-failure.test.ts` proves at the real boundary (env, no mock): non-zero≠3 exit, `BROWSER_UNAVAILABLE`, binary path, launch error, private-TMPDIR cleanup.
4. **Type-checked by cheap checks** — both test paths in `skills:typecheck` (runs under `framework:verify:cheap`); `playback-probe.d.mts` + extended `page-measure.d.mts` cover the test's full import surface.

## Checks run during review

None re-run — `akrogon run-check verify` (run 1, this leaf) ran the canonical merge command: selftest 3670/0; every core lane green except this leaf's own planned test in its pre-fix shape, re-verified green standalone ×3 post-fix. `compare-selftest-1.md` records the earlier red run's dispositions (1 new-caused + corrected, 6 inconsistent) — complete and consistent with `verify-run1.log`.

## Contract checks

- `BROWSER_UNAVAILABLE` token + non-zero exit preserved for `review-variants.mjs`, `run-fixtures.ts`, `page-measure.test.ts` missing-browser consumers (all assert substring + non-zero, none asserts code 3 — verified live).
- `motion-probe.mjs`/`playback-probe.mjs` CLIs: throw propagates uncaught → exit 1; header comments updated to match.
- `IsolatedBrowser` return shape unchanged; `resolveBrowserBinary` signature unchanged; `launchBrowser` is module-private.
- `bc` pin-failure path now returns a real diagnostic instead of the old `break`-to-null — strictly more information.
- Design exclusions held: no new runner (bun test + spawnSync), no `allowJs`, no launch mock, probe logic untouched.

## Docs

No `AREA.md` or doc page in the diff; documented behavior unchanged (grep: no `playback`/`BROWSER_UNAVAILABLE`/`exit 3` references in `docs/`, `README.md`, `AREA.md`s, `CLAUDE.md`).

## Nits

- N1: `playback-probe.d.mts` header comment says the importer is `hooks/tests/playback-probe.test.ts` — the file moved; comment is stale. Evidence to promote: none — a wrong comment with zero behavioral consequence today.
- N2: `playback-lane.test.ts` regex list can't catch a future novel browser launcher that bypasses `page-measure.mjs` (e.g. direct `playwright` import is covered, raw `node:child_process` spawn of Chrome is not). Deferred: no such import exists today; promoting would need a real offender.
- N3: `playback-probe.d.mts` `browser: unknown` is looser than `IsolatedBrowser` — deliberate per brief 3 (avoids cross-declaration .mjs import); `validatePlaybackMap` remains the runtime enforcer.

## Verdict: ready

No Fixes. All four done-criteria proven by tests at the real boundary, checks green, contracts preserved, report accurate.
