# Plan: playback-to-core

## Scope

Locked by `design.md` (gate-speed Taken 2a). Debate off (`debate: no`); this plan is direct synthesis from brief + design + live surfaces. The design's binding decisions stand verbatim; nothing here reopens scope.

## Decisions

- D1 — Move `.claude/hooks/tests/playback-probe.test.ts` to `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`, beside the probe library it exercises (the `_shared/libraries/*.test.ts` beside-lib precedent). The fixture `mockup-video/` stays in `.claude/hooks/tests/fixtures/` (shared with `media-intake-spine.test.ts`, `driver-failure-mode.test.ts`); the moved test resolves it via `import.meta.dir` + `../../../../../hooks/tests/fixtures/mockup-video`. `hooks:selftest` (`bun test ./.claude/hooks/tests`) stops globbing it — the line-8 "exclusion" is the move itself, no flag needed.
- D2 — Launch failure becomes a thrown typed error. `page-measure.mjs` `launchIsolatedBrowser()` throws `BrowserUnavailableError` (name + message starts `BROWSER_UNAVAILABLE`, carries `.binary` and `.diagnostic`) instead of `process.exit(3)`, after the same runtime-dir cleanup and stderr notes. Downstream contracts preserved: every consumer asserts non-zero + `BROWSER_UNAVAILABLE` on stderr, none asserts code 3 (verified: `page-measure.test.ts:37`, `review-variants.mjs:592`, `run-fixtures.ts:3061`). Uncaught throw in a CLI still prints `BROWSER_UNAVAILABLE...` on stderr, exits 1.
- D3 — `launchBrowser()` captures the spawned browser's stderr (spawn stdio `['ignore','pipe','pipe']`, bounded buffer, drained) and returns a diagnostic string (spawn error, exit code + stderr tail, or launch timeout) that `launchIsolatedBrowser` puts in the error. For a resolved-missing binary the diagnostic is `CDP_BROWSER_BINARY/CHROME_PATH=<path> not found on disk`; for a bare PATH-probe miss it names the probed names.
- D4 — Moved test hardening: launch calls move inside the cleanup scope so a launch throw still runs `server.close()` + `rmSync(root)`; `closeBrowser` guarded (`if (browser)`), matching the `playback-probe.mjs`/`motion-probe.mjs` CLI shape.
- D5 — New script `test:playback-probe`: `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts`. Added once to `framework:verify:core` as its own `--parallel` member (not inside rest-a/rest-b): `core` already runs `--no-exit-on-error`, so a launch failure fails only this member and the other lanes finish — "the other tests keep running".
- D6 — Typecheck home = `skills:typecheck` (runs in `framework:verify:cheap`, the leaf's cheap check): append the two moved/new test paths to its inline `tsc` arg list. This is the "tsconfig include" of the design — `tsconfig.skills.json`/`tsconfig.tests.json` exist but no script invokes them (dead config, verified by grep); widening either would newly check every skill file, far outside this leaf.
- D7 — Declarations: new `playback-probe.d.mts` beside `playback-probe.mjs` (surface types only — `runPlaybackProbe`, `TOGGLE_POINT_EXPR`, `PAUSE_PERSIST_EXPR`, `validatePlaybackMap`, `browser` param `unknown`; no `allowJs` anywhere, matching design). Extend `page-measure.d.mts` with the ops the test imports (`activateTab`, `bcOk`, `navigateTab`, `openBlankTab`), `BrowserUnavailableError`, and correct `launchIsolatedBrowser`'s stale "exits 3" note. `evalOnPage` stays `Promise<unknown>` and the moved test casts its results (`as Record<string, unknown>`) — no `any` in a linted file.
- D8 — Stale contract comments updated in the same edit as the behavior change: `page-measure.mjs` header + `launchIsolatedBrowser` docstring, `playback-probe.mjs:37` and `motion-probe.mjs:25` "exit 3" notes, `page-measure.d.mts` comment, `review-variants.mjs:22` header. CLI stderr contract unchanged (`BROWSER_UNAVAILABLE` still printed), so no behavioral edit in either CLI.
- D9 — New tests (this pass, red before product code):
  - T1 `.claude/hooks/tests/playback-lane.test.ts` — scans `hooks/tests/*.test.ts` (minus itself) for real-browser imports (`page-measure`, `launchIsolatedBrowser`, `playwright`, `playback-probe.mjs`, `motion-probe.mjs`) and asserts `test:playback-probe` is a script, appears exactly once in `framework:verify:core`, and is absent from `framework:verify:fast`/`rest-a`/`rest-b`. Proves criteria 1 + the placement half of 2. Verified live: only `playback-probe.test.ts` launches a browser under selftest today (`motion-probe-reasons.test.ts` calls `runMotionProbe(null, ...)` — no launch).
  - T2 `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` — spawns `bun test ./<moved playback file>` with `CDP_BROWSER_BINARY=/nonexistent/...`; asserts non-zero exit, combined output contains `BROWSER_UNAVAILABLE` + the binary path, and no `playback-control-*`/`playback-persist-*`/`page-measure-*` dirs remain in `os.tmpdir()` afterward. Proves criterion 3 at the real boundary (no launch mock, per design).

## Read-first for implementers

- `brief.md`, `design.md`, `issues/chart/merge-flow/forks/gate-speed.md` (Q2 2a)
- `.claude/skills/_shared/libraries/page-measure.mjs` (`resolveBrowserBinary` :241, `launchBrowser` :284-317, `launchIsolatedBrowser` :339-357), `page-measure.d.mts`
- `.claude/hooks/tests/playback-probe.test.ts` (the file being moved), fixtures `.claude/hooks/tests/fixtures/mockup-video/`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` + `motion-probe.mjs` (CLI + headers), `review-variants.mjs:18-25,590-600`
- `package.json` `hooks:selftest` (:8), `framework:verify:cheap`, `framework:verify:core`, `skills:typecheck`
- `learnings/LESSONS.md` — 2026-09-13 (`bun test` path needs `./` prefix), 2026-09-26 (`--isolate` is the authoritative selftest signal)

## Interfaces

- `class BrowserUnavailableError extends Error { name = 'BrowserUnavailableError'; binary: string | null; diagnostic: string }` — thrown by `launchIsolatedBrowser()`; message `BROWSER_UNAVAILABLE: <binary description>: <diagnostic>` (+ install hint when blepsis is the missing piece).
- `launchBrowser(binary, runtimeDir)` internal result gains `diagnostic?: string` on failure paths (spawn error, non-zero exit + stderr tail, timeout); return type stays `{ child, port, blepsisMissing } | null`.
- `playback-probe.d.mts`: `runPlaybackProbe(browser: unknown, url: string, map: PlaybackProbeMap, requests?: unknown): Promise<PlaybackProbeRecord>`; `TOGGLE_POINT_EXPR(sel: string): string`; `PAUSE_PERSIST_EXPR(sel: string): string`; `validatePlaybackMap(map: unknown): string[]`. (`browser: unknown` avoids an .mjs→.d.mts cross-declaration dependency; implementer may tighten to `IsolatedBrowser` if the import resolves cleanly under `moduleResolution bundler`.)

## Waves

Wave 1 (3 units, disjoint paths):
- W1-U1 `page-measure.mjs` launch path + `page-measure.d.mts` + contract-comment fixes in `playback-probe.mjs`/`motion-probe.mjs`/`review-variants.mjs` headers (D2, D3, D8). Owns those five files.
- W1-U2 test move: `playback-probe.test.ts` → `kit/scripts/lib/playback-probe.test.ts` with fixed relative imports + fixture path + launch-inside-cleanup-scope + `unknown`-result casts (D1, D4, D7 test side). Owns old + new test file.
- W1-U3 `playback-probe.d.mts` (D7). Owns the declaration.

Wave 2 (1 unit — prerequisites landed):
- W2-U1 `package.json`: `test:playback-probe` script, core-list entry, `skills:typecheck` append (D5, D6). Depends on W1-U2/W1-U3 paths existing so the committed tree stays runnable/checkable. Shared resource: none (T2's child run uses its own tmpdirs).

## Checklist → done-criteria

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. selftest launches no browser | `bun run hooks:selftest` (T1 inside asserts no browser imports) | a browser import returning to the fast lane | minutes | any edit under `.claude/hooks/tests/` or selftest script |
| 2. own core member, once, green on leaf head | `bun run test:playback-probe` (green); T1 asserts single core membership; `bun run framework:verify:core` runs it in parallel | script missing/mis-grepped, double-run via rest globs | minutes (proof), ~5+ min (core) | `package.json` or moved test edits |
| 3. missing binary → named reason, normal exit, cleanup | `bun run test:playback-probe` (T2 inside) | `process.exit` regressions, error text without the binary, leaked server/scratch | seconds–1 min | `page-measure.mjs` or moved test edits |
| 4. type-checked by cheap checks | `bun run skills:typecheck` (inside `bun run framework:verify:cheap`) | broken imports, undeclared surfaces, stale `.d.mts` | seconds–1 min | test/`.d.mts`/library surface edits |

No `merge_checks` requirement added; the brief names none. Not a slow-run leaf — no restart boundaries needed. Checks run at synthesis: `cheap` + `selftest` (leaf `checks` list covers the rest; `test`/`test_changed` re-run cheap members and `parity`/`contracts` are unrelated to these paths).

## Doc impact

No agent or human doc names the test's location, the selftest membership, or exit code 3 (grepped `docs/`, `.claude/README.md`, `AREA.md`, SKILL.md, kit docs, CLAUDE.md). Header comments in the edited source files are corrected inline (D8). No separate doc edit.

## Open limitation

`motion-probe.mjs` shares the same `launchIsolatedBrowser` import; it inherits the typed throw with zero edits — its `--self-test` missing-browser path keeps working (stderr contract preserved). Not a gap, noted so review doesn't expect a motion-probe change.

## Planned-test red evidence (2026-10-11, leaf head 349c15739)

- T1 `bun test ./.claude/hooks/tests/playback-lane.test.ts` → 3 intended reds: `no hooks selftest file imports the browser launcher` (offender: `playback-probe.test.ts` importing `page-measure.mjs`/`launchIsolatedBrowser`), `the playback proof is its own framework:verify:core member, once` (`test:playback-probe script missing`), `the playback test lives beside the probe library` (moved path absent). Same 3 reds inside `bun run hooks:selftest`.
- T2 `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` → red: child `bun test` on the moved path exits 1 with `Test filter ... had no matches`, so the `BROWSER_UNAVAILABLE`/binary-name assertions fail. Post-move this child exercises the real `process.exit(3)` → exit-3 assertion turns the intended red.
- `bun run framework:verify:cheap` → green at leaf head.
- `bun run hooks:selftest` → 3666 pass / 8 fail in 281 s: the 3 T1 reds plus 5 environmental/HEAD failures on untouched paths — `csp-spine.test.ts` ×2 (`SITEMAP_FINALIZER_STALE` preflight halt in `deploy-core.ts`), `verify-offer-tracking.ts --self-test` (scratch ENOENT `operator-invariant.schema.yaml`), `apply-change-routes.test.ts` (pinned `apply-change-routes-*` leak), `unit-outcome-consumers.test.ts` (scratch path ENOENT). None touched by this leaf; flagged for merge-time `--compare`, not repaired here.
- Hygiene: selftest leaves an untracked `.claude/skills/test-bsf-scripts-batch/SKILL.md` scratch fixture in the worktree — pre-existing test residue, not part of this leaf's commits.
