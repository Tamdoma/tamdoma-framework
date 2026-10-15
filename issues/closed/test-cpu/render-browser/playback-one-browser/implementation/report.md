# Implementation report — playback-one-browser

## Base and head

- Base (AKROGON_BASE): `3008d9008bf73b20cba2d208b96dd3b945db2534` — branch already at `origin/main`; both refreshes were no-ops.
- Final head: `094961175`.

## Commits

| Commit | Source | Content |
|--------|--------|---------|
| `042bc9e0b` | worker u1 `48135702`, cherry-picked | `playback-probe.test.ts`: one `launchIsolatedBrowser` + one `serveStatic` root in `beforeAll`, teardown in `afterAll`, `withProbe` wraps every case in `openCaseBrowser`/`closeCaseBrowser`; persist test writes `page.html` into the shared root. `Test-Change` trailer. |
| `0a896773d` | worker u2 `86799446`, cherry-picked | `playback-launch-failure.test.ts`: test 1 spawns one `playback-probe.mjs` CLI launch under missing `CDP_BROWSER_BINARY` instead of a `bun test` of the whole probe file; tests 2–3 byte-identical. `Test-Change` trailer. |
| `094961175` | A (test correction) | `playback-probe.test.ts`: `expect(out.resumed === false)` added to the persist case — see criterion 2 below. `Test-Change` trailer cites the proof. |

Worker worktrees `playback-one-browser-u1`/`-u2` and the baseline worktree `/tmp/pb-base` removed.

## Criterion evidence

| # | Criterion | Proof | Head | Result |
|---|-----------|-------|------|--------|
| 1 | Fresh context per case, no state crossing | `akrogon run-check --name 'probe-green' -- bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (run `e586bcfa`) | `094961175` | Green: 4 pass / 23 expects / 41.4 s; every case's tabs run on a per-case `browserContextId` (isolation mechanism proven by `dev-render-satellite/test/page-measure-case-browser.test.ts`). |
| 2 | Re-entry case reds on original bug | Reintroduced the exact pre-`ca93f3b52` F2 bug (geometry-only `PAUSE_PERSIST_EXPR` return, no `resumed` field) in `playback-probe.mjs`, ran `bun test … -t 'pause persistence'`, then reverted | `094961175` | **Proven** — see below. |
| 3 | Missing binary fails one launch, no rerun | `akrogon run-check --name 'launch-failure' -- bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` (run `8ea3d361`) | `0a896773d` | Green: 3 pass / 17 expects / 3.5 s; test 1 child exits ~23–55 ms with `BROWSER_UNAVAILABLE: CDP_BROWSER_BINARY=/nonexistent/browser/playback-to-core-missing does not exist`; no `bun test` spawn of the probe file remains. |
| 4 | One browser launch per run | Launch count = `page-measure: runtime` lines in the criterion-1 run | `094961175` | **1 launch** (`/tmp/page-measure-fH4cCK` opened and removed once). Baseline `3008d9008` showed 4 launches (`page-measure-9G2HOR`, `WYcNYX`, `xw8ols`, `RcAxTg`). Wall: 44.1 s leaf vs 46.0 s base on this host; remaining time is the bounded media waits inside `runPlaybackProbe`, per the revised criterion. |
| 5 | `cheap` lane | `akrogon verify` on committed head | `094961175` | **Green** — receipt `verify leaf 094961175…: green`; log `implementation/check-cheap-1792005762909-1132125.log`. |

## Criterion 2 detail (the test correction)

The persist case as written did **not** catch its original bug: reintroducing the F2 geometry-only `PAUSE_PERSIST_EXPR` returned `{ran:true, paused:true}` and the test's 3 s `__ioCalls` read poll still collected both callbacks (they land ~600 ms after the buggy early return), so the case stayed green — verified twice (`/tmp/reentry-red.log` retained as `implementation/reentry-red.log` from the second, authoritative run).

Correction (A's planned-test correction rule, own commit, `Test-Change` trailer): added `expect(out.resumed === false)` — the field the buggy measure never emits. Shown red on the bug (`resumed: undefined` while `calls` contain both callbacks), green after `git checkout` revert. The callback-window assertions stay as the delivery-evidence check.

A first reintroduction attempt (removing only the per-round `activateTab` — the F5 bug shape) also stayed green because the test's own `activateTab` before the measure foregrounds the tab; recorded for completeness.

## Commands run

- `akrogon run-check --name 'probe-green' …` run `e586bcfa` — green on head.
- `akrogon run-check --name 'probe-green' …` run `f5961b81` — green on `0a896773d` (pre-correction).
- `akrogon run-check --name 'launch-failure' …` run `8ea3d361` — green.
- `akrogon verify` — green receipt on `094961175`.
- F2 reintroduction runs: two filtered `bun test` runs (65.4 s red, 70.3 s green-confirm) plus one earlier green-under-partial-revert (9.3 s).
- Earlier pass (failed on old criterion 4): `time bun run test:playback-probe` 44.12 s leaf, 46.05 s base; `test.concurrent` experiment measured 13.65 s then 73.1 s (IO starvation) and was reverted uncommitted — retained as context for why wall time stays wait-bound.

## Known limitations

- Shared-browser limitation stands: a mid-file browser death surfaces as the first failing case's error (plan's open limitation).
- `resumed === false` is a field-shape assertion; the behavioral pin remains the callback-window assertions plus the whole record's `paused_persists` reasoning.

## Unverified criteria

None.
