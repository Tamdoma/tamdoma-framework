# Implementation report: playback-to-core

Base: `349c15739` → head `1a9e863f6` (leaf branch `playback-to-core`, 9 commits). Refreshes: branch already on top of `origin/main` at pass open and before proof (0 behind). Mode: delegated (4 workers across 2 waves + 2 inline A repairs).

## Done-criteria → evidence

1. **hooks:selftest no longer launches a browser** — `playback-probe.test.ts` moved out of the `bun test ./.claude/hooks/tests` glob to `kit/scripts/lib/` (D1). Guard test `playback-lane.test.ts` scans selftest files for browser-launch imports: green (`verify-run1.log:9184`).
2. **Own core member, once, green on leaf head** — `test:playback-probe` added once to `framework:verify:core` (parallel member; `verify-run1.log:1374-1383` shows it running as its own lane, 5/5); `playback-lane.test.ts` green.
3. **Missing binary → named reason, normal exit, cleanup** — `playback-launch-failure.test.ts` child-runs the proof with `CDP_BROWSER_BINARY` missing in a private TMPDIR: asserts non-zero≠3, `BROWSER_UNAVAILABLE` + binary path + launch error, zero `playback-*`/`page-measure-*` leftovers. Green standalone ×3 and inside core (`verify-run1.log` fails once only on the pre-fix version; post-fix reruns green).
4. **Type-checked by cheap checks** — both test files appended to `skills:typecheck`; `bun run skills:typecheck` exit 0 (post-repair); `bun run framework:verify:cheap` green.

## Changed files and reasons

- `page-measure.mjs` — `BrowserUnavailableError` (name, `binary`, `diagnostic`); `launchBrowser` captures bounded stderr tail and returns diagnostics; `launchIsolatedBrowser` throws on all failure modes after identical cleanup. Header + docstring updated. (W1-U1, `07d905e0e`)
- `page-measure.d.mts` — `BrowserUnavailableError` + `activateTab`/`bcOk`/`navigateTab`/`openBlankTab` declarations; stale "exits 3" comment corrected. (`07d905e0e`)
- `playback-probe.mjs`, `motion-probe.mjs` — one header line each (exit 3 → non-zero). (`07d905e0e`)
- `kit/scripts/lib/playback-probe.test.ts` — moved via `git mv` (92% similarity); imports/fixture path fixed; both launches inside try with `if (browser)` cleanup; strict-tsc casts. (`21f690925`)
- `kit/scripts/lib/playback-probe.d.mts` — declaration surface. (`a36056d02`)
- `package.json` — `test:playback-probe` script, one `framework:verify:core` member, two `skills:typecheck` paths. (`93a455183`)
- `playback-probe.test.ts` — `const b` rebind for closure narrowing (strict tsc repair). (`c90254962`)
- `verify-aliases.test.ts` — `heavyLanes` + `test:playback-probe`; name no longer says "six" (A correction citing brief criterion 2). (`78040bd45`)
- `playback-launch-failure.test.ts` — private child `TMPDIR` + proof-prefix scan + unused-import fix (A corrections; see below). (`16dd3c421`, `ca7be56ca`)
- `playback-lane.test.ts`, `playback-launch-failure.test.ts` — planned tests committed red at planning (`ad12461aa`).
- Removed stray `.pyc` staged by accident (`1a9e863f6`).

## Commands run (blocking = `checks`)

| Command | Result | Wall |
|---|---|---|
| `akrogon run-check parity` | pass 23/0 | ~1 s |
| `akrogon run-check contracts` | ok (pre-existing warns) | ~2 s |
| `akrogon run-check test` | pass | ~3 s |
| `akrogon run-check test_changed` | pass | ~3 s |
| `akrogon run-check cheap` | pass | ~4 min |
| `bun run hooks:selftest` run 1 | 3663/7 fail | 340 s |
| `akrogon run-check verify` (incl. selftest + core) | selftest 3670/0; core red only on pre-fix planned test | ~14 min |
| `bun run hooks:selftest` retry (TMPDIR=/tmp) | **3670/0 pass** | 276 s |
| `bun run test:playback-probe` ×3 | 5/5 pass | ~31-45 s |
| `bun run skills:typecheck` | exit 0 | ~25 s |
| `bun test verify-aliases.test.ts` | 17/0 | 0.1 s |
| `bun test page-measure.test.ts` (worker) | 5/5 | ~20 s |

## Comparison record

`implementation/compare-selftest-1.md` — selftest run-1 reds: 1 new-caused (verify-aliases, corrected at `78040bd45`), 6 inconsistent (green on retry + green inside run-check verify). No base run required. First-run core attempt hung on `verify-motion-coverage.js` under the long scratch TMPDIR (operator-identified; killed; not a leaf defect — merge gate uses `TMPDIR=/tmp/akr-*`).

## Worker returns folded

- U1 `6d2d2d053` → `07d905e0e`: page-measure typed error, all contract smokes verified (configured-miss, PATH-miss, ENOENT, exit-1 binary).
- U2 `11f31de75` → `21f690925`: move + launch-inside-cleanup; real-Chromium run 4/4 in worker worktree.
- U3 `330776acc` → `a36056d02`: `.d.mts`, tsc clean.
- U4 `e20ae2099` → `93a455183`: package.json wiring; surfaced strict-tsc narrowing defect → A repaired `c90254962`.

## Known limitations / unverified

- `blepsisMissing` throw path exercised by code review only (blepsis is installed here); message carries `BLEPSIS_INSTALL` per contract.
- `verify:core` full rerun post-fix not repeated — the only red was this leaf's planned test, re-verified green standalone ×3 post-fix; merge gate will run it.
- `motion-probe.mjs` CLI inherits the typed throw unchanged (stderr contract preserved); its missing-browser self-test case was not re-run end-to-end.
- No unverified done-criteria.
