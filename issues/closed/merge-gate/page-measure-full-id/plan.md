# Plan: page-measure-full-id

Debate off (`debate: "no"`); direct synthesis from brief + locked design (load-flakes Taken 3a/7) + live surfaces.

## Read first

- `.claude/skills/_shared/libraries/page-measure.mjs` — the only edited source; `openBlankTab` (:382-387), `launchIsolatedBrowser`/`makeRuntimeDir`/`closeBrowser` (:296-330), `bc`/`bcOk` (:253-269).
- `.claude/skills/_shared/libraries/page-measure.test.ts` — Chrome gating (`CHROME_PATH` → `/usr/bin/chromium`), `serveStatic` fixture, spawned `-e` child pattern.
- `.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts` — in-process use of `browser.runtimeDir`, cleanup assertions.
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` — id parse `Opened new tab:\s+(\S+)` (~:351), stub `bin/blepsis` PATH shadowing in `selfTest`.
- `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs` — `open_tab` print (:95).
- `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs` — read-only reference: `FULL_TARGET_ID` (:2793), `resolveFullTargetId`/`resolveCachedPrefix` (:2796-2825), `open_tab` print (:2890). Installed blepsis is at 8f3ec8e on this machine (`~/.local/bin/blepsis` symlink).
- `issues/chart/merge-gate/forks/load-flakes.md` — taken decisions and the recorded live proof.
- `learnings/LESSONS.md` — shim-exec-bit (2026-09-13 ×2), bun-test-dot-slash-path (2026-09-13).

## Decisions

- **D1 — enforcement point.** `openBlankTab` keeps the `Opened new tab: (\S+)` parse, then asserts `/^[0-9A-F]{32}$/i` on the id. On mismatch it throws `Error` naming the floor: `blepsis open_tab returned a short target id "<id>"; page-measure requires blepsis >= 8f3ec8e (full target ids)` plus `BLEPSIS_INSTALL`. `openBlankTab` is the only `open_tab` call site (`openPage`, `captureAnchor`, `measureOnce` funnel through it), so one check covers every caller. No signature changes.
- **D2 — version floor is structural.** Blepsis exposes no version probe; a short id *is* the pre-8f3ec8e signature. The thrown message names 8f3ec8e, satisfying done-criterion 3.
- **D3 — runtime-dir trail on stderr.** Write `page-measure: runtime <dir>` immediately after `makeRuntimeDir()` in `launchIsolatedBrowser` (before browser launch, so failure exits still have the line), and `page-measure: runtime removed <dir>` after every `rmSync(runtimeDir)`: the two `launchIsolatedBrowser` failure paths and `closeBrowser`. Stderr, not stdout — callers parse stdout; `BROWSER_UNAVAILABLE` already uses stderr. Add one header-comment line: requires blepsis ≥ 8f3ec8e.
- **D4 — no edits to `verify-script-execution.js` or its stub.** Its `(\S+)` parse is format-agnostic and no caller checks id format; the design's conditional ("prints a full-format id *if* any caller checks the format") is unmet. Criterion 4 is proven by rerunning the unchanged gate. Flagged for review: the stub still prints `stubtab1`, a shape real blepsis no longer emits.
- **D5 — tests in a new file.** `.claude/skills/_shared/libraries/page-measure-full-id.test.ts`, one concern per file like `page-measure-lifecycle.test.ts`/`page-measure-runtime.test.ts`. Three tests, Chrome-gated like the sibling except the refusal test which needs no Chrome:
  - `T1 full-id ops run without pages.json` (real Chrome + PATH blepsis): `launchIsolatedBrowser` → `openBlankTab` → assert id matches 32-hex → `rmSync(join(browser.runtimeDir,'pages.json'))` before *each* subsequent op → `navigateTab` to a `serveStatic` fixture → `evalOnPage` returns a value → `closePage`; `closeBrowser` in `finally`. Deleting before every op proves no op used the cache even though full-id resolution refreshes it.
  - `T2 runtime and teardown are logged` (spawned child, real Chrome): child runs launch → `openBlankTab` → `closeBrowser`, prints `browser.runtimeDir` to stdout; parent asserts both stderr lines name that dir.
  - `T3 short id is refused` (spawned child, no Chrome): PATH shadowed by a shim `blepsis` (chmod 0755) whose `open_tab` prints an 8-hex id; child calls `openBlankTab({ runtimeDir: <tmp>, port: 0 })` — the throw precedes `activateTab`, so `port`/`child` are never touched; parent asserts the error names `8f3ec8e`.
- **D6 — proof form 5a(b).** The cache dependency is removed blepsis-side (already proven, forks/load-flakes.md ## Proofs); this leaf shows the id round-trip gives the same results (open/navigate/eval/stop succeed) and ends with one full `bun run framework:verify`, recording Bun revision, `/proc/loadavg` and `/proc/pressure` totals in the implementation report as evidence.
- **D7 — deliberate break.** Standing-design requirement: show each new behavior's test red once — drop the 32-hex assertion → T3 red; drop the log lines → T2 red. Record the red runs in the implementation report.

## Interfaces

Unchanged exports (`launchIsolatedBrowser`, `openBlankTab`, `openPage`, `navigateTab`, `closePage`, `setViewport`, `evalOnPage`, `capturePage`, `measurePage`, `captureMenuOpen`, `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `probeTransform`, `VIEWPORTS`, `PROBE_SNIPPET`, `bcOk`). New observable behavior only: the thrown refusal error and two stderr line formats.

## Checklist

| Wave | Unit | Owned paths | Shared test resource | Waits for |
|---|---|---|---|---|
| 1 | U1: code + tests + proofs | `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/_shared/libraries/page-measure-full-id.test.ts` (new) | Real Chrome (`CHROME_PATH`/PATH probe), PATH `blepsis` ≥ 8f3ec8e, ephemeral runtime dirs | — |

One unit: the test file pins the changed file's behavior, so splitting gains nothing.

Docs: no agent or human doc affected. `browser-automation.md`'s `open_tab` ("prints the new targetId") and prefix notes stay true for interactive use; the stub in D4 is test fixture, not doc.

Credentials: `readiness.yaml` has no inputs/produces/grants; `akrogon status` shows no `Missing:` lines. Nothing required.

## Verification

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1 — ops succeed with pages.json removed | `bun test ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts` (T1) | Any target op still resolving through the cache (`No page list cached`), e.g. a truncated/prefix id | minutes | edits to page-measure.mjs or a changed PATH blepsis |
| 2 — runtime dir and teardown logged | same file (T2) | Missing/renamed stderr trail | minutes | same |
| 3 — refusal naming 8f3ec8e | same file (T3) | Absent or mistargeted version guard | seconds | same |
| 4 — script-execution gate passes | `bun run test:script-execution-gate` | Drift in the gate's id parse or stub ops | seconds | any edit to verify-script-execution.js or the stub (none planned; still run) |
| 5a(b) evidence | `bun run framework:verify` once, recording `Bun.revision`, `/proc/loadavg`, `/proc/pressure` | Leaf regression under the full suite | minutes | final commit only |
| Configured checks | `parity`, `contracts`, `selftest`, `test_changed` (with `AKROGON_BASE=<merge-base with main>`) | Parity/contract/selftest regressions | minutes | end of implement, after repairs |

Restart boundaries: each test launches its own browser and runtime dir and cleans both; the unit is re-runnable whole — no partial-resume state.

## Open limitation

T1-T2 self-skip on Chrome-less machines (existing pattern); the path is exercised on this dev machine and anywhere Chrome is installed. The original "No page list cached" race remains unproven by design scope (noted in the blepsis proof's limits).
