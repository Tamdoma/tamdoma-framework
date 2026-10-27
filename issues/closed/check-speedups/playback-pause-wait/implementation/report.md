# Implementation report: playback-pause-wait

Serial-solo (plan D7), slot A, 2026-10-25. Original base `f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc`, original head `ad7d46c9eae2c64b816c18340b38e5c774678221`. During check.fix the branch rebased onto origin/main `57478074cc8e1c3daae439600427d6ef27a5d613` (sibling leaf cheap-parallel merged): reviewed head replayed as `9d5249e6f`, repair commit `8d9d17959ff175d738886fcc161265f53d9d2cd7` is the handed-off head.

## check.fix (2026-10-25)

B's check.repair `Handed to A` held two items, both repaired:

- **F1 (shared deadline)** — each `pagePoll` drew `Date.now() + deadlineMs` fresh per call, so the click-to-paused phase could take ~70 s instead of one 60 s deadline. Repair commit `8d9d17959`: `pauseDeadline = Date.now() + 60000` taken once at the first click; each 2.5 s witness window draws `min(2500, pauseDeadline − Date.now())`, retries run only while the deadline holds, and the floor poll takes the remainder. Deliberate-break proof now fails in 62.38 s (60 s + click overhead) instead of 70.56 s. `Test-Change` trailer cites the review finding.
- **F2 (missing break evidence)** — `diag/break.log` had not been copied under the leaf folder at B's review. Re-ran D5 on the repaired head through `akrogon run-check --name break-noop`: `check break-noop: 1 implementation/check-break-noop-1792961506030-778301.log` — the named test fails `click did not pause the video` in 62.38 s. Restored copy then re-greened via `suite-head-2` below.

Refresh record: prior base/head `f0fdc4bc0`/`ad7d46c9e` → rebased base/head `57478074c`/`8d9d17959` (origin/main at refresh was `57478074c`; rebase clean, one commit replayed).

Re-ran proofs on `8d9d17959`:

- `check suite-head-2: 0 implementation/check-suite-head-2-1792961563828-782648.log` — 7 pass 0 fail, 37.78 s.
- Retimed pairs (new base/head per measurement rule; base worktree `/tmp/ppw-base2` @ 57478074c):

| run | side | wall s | exit | loadavg | log |
|---|---|---|---|---|---|
| 1r | base | 98.161 | 0 | 4.44 13.57 24.51 | check-timed-base-1r-1792961670245-785873.log |
| 1r | head | 37.656 | 0 | 2.12 10.13 22.16 | check-timed-head-1r-1792961708071-790439.log |
| 2r | base | 98.063 | 0 | 1.65 8.79 21.07 | check-timed-base-2r-1792961821314-793333.log |
| 2r | head | 37.318 | 0 | 2.16 6.90 19.13 | check-timed-head-2r-1792961858799-801063.log |
| 3r | base | 98.053 | 0 | 2.13 6.15 18.17 | check-timed-base-3r-1792961972034-804100.log |
| 3r | head | 37.553 | 0 | 0.89 4.63 16.46 | check-timed-head-3r-1792962009754-809332.log |

- Median base 98.063 s, median head 37.553 s → ratio **0.383** ≤ 0.80.
- `akrogon verify` on `8d9d17959`: `verify cheap: 0`, `verify leaf 8d9d17959ff175d738886fcc161265f53d9d2cd7: green` — `check-cheap-1792962036962-825107.log`.

## Original implement pass

## Changed files and why

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (+44/−12):
  - The injected `<head>` wrapper gains a `__ev` witness recording video `pause`/`play`/`playing` events and document `click` dispatches (kept: the re-click assertions stand on it).
  - `pagePoll` scrolls with `behavior: "instant"` (the diagnosed root cause) and accepts a bounded deadline + witness-slice index, returning the last snapshot with `paused`/`ev` on a miss.
  - The click-to-paused phase now checks a ~2.5 s witness window per click attempt; only a witnessed no-pause (no `pause` event since that click and `v.paused === false`) triggers a re-resolve + re-click, capped at two attempts, with the unchanged 60 s poll as the floor afterward. No assertion after the paused precondition changed; no timeout or flag changed.
- `playback-probe.mjs` — not edited: the diagnosis showed the defect only in the test's own click path (evidence below).

## Criterion 1 — cause of the first-click miss (met)

**Cause: a smooth-scroll race between the test's own `pagePoll` and `click_xy`.** `pagePoll`'s `v.scrollIntoView({ block: "center" })` carried no `behavior`, so it smooth-scrolled; the animation was still running when `TOGGLE_POINT_EXPR` resolved the toggle center and `click_xy` dispatched, and input hit-testing landed on a painted frame where the toggle sat ~50 px lower. The click therefore dispatched to a non-toggle element (witness: `click` record with `inToggle:false`, no `pause` event, `v.paused` stays false), and the subsequent `pagePoll` waited out its full fresh 60 s deadline. The retry after that poll landed on a settled page (`inToggle:true`, immediate `pause`).

Evidence (instrumented runs, temporary witness + DIAG prints, all reverted; logs in `implementation/diag/`):

- `run1.log`–`run5.log`: five consecutive runs, every one reproduces the miss at `afterPoll1` (`hit:false` after ~60 s) and a landing retry (`tgtInToggle:true`, immediate pause).
- `run6.log` (scroll events added): `scroll` records show `scrollY` still moving (757 → 288) across the point-resolution eval and the click dispatch at (125,400) with `tgtInToggle:false`.
- Probe attribution: `runPlaybackProbe` on the identical served page returns `paused_persists: true`, `paused_persists_reason: "pause_persisted"`, `wait_ms: 5543` — the probe's instant scrolls and in-page poll never race. The defect is **not shown in `playback-probe.mjs`**, so criterion 3's branch does not apply and no `.mjs` edit was made.

The diagnosis instrumented base behavior with a temporary witness, kept apart from the timed base runs (the timed base worktree at `/tmp/ppw-base` pinned f0fdc4bc0 carried no instrumentation).

## Criterion 2 — still admits a real pause, observes re-entry, rejects a never-pausing toggle (met; proofs re-run on 8d9d17959)

- `akrogon run-check --name 'suite-head-2' -- bun run test:playback-probe` on 8d9d17959: **exit 0, 7 pass 0 fail**, wall 37.78 s. Log: `implementation/check-suite-head-2-1792961563828-782648.log`. (Prior run on pre-repair head ad7d46c9e: exit 0, 39.99 s, `check-suite-head-1792958247526-1822134.log`.)
- Deliberate break (D5) on the repaired head: temporary edit rebinding the toggle's `click` listener to a `break-noop-click` event in the served copy → the named test **failed** (`click did not pause the video`) in 62.38 s under the shared 60 s deadline, `check break-noop: 1 implementation/check-break-noop-1792961506030-778301.log`; edit reverted, suite re-green above. (The earlier ad-hoc capture, 70.56 s, is retained at `implementation/diag/break.log` for history; the run-check log is the criterion proof.)

## Criterion 3 — probe no longer misses the first pause click (not applicable)

Applies only when the cause is in `playback-probe.mjs`; the criterion-1 diagnosis attributes the miss to the test file. Recorded for review, not claimed as met. The probe's own first click never missed on this page (see criterion-1 evidence).

## Criterion 4 — median head wall ≤ 0.80 × median base wall (met; re-measured on the rebased pair)

The criterion's current proof is the check.fix table above (base 57478074c → head 8d9d17959, median 98.063 → 37.553 = **0.383**, `AKROGON_BASE=57478074c...` exported into every run, alternating pinned worktrees, quiet host verified at each pair start, logs `check-timed-*r-*.log`). The original pass's table below is retained as history for f0fdc4bc0 → ad7d46c9e.

### Original measurement (f0fdc4bc0 → ad7d46c9e)

External wall of `bun run test:playback-probe`, `AKROGON_BASE=f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc` exported into every run, alternating pinned worktrees (base `/tmp/ppw-base` @ f0fdc4bc0, head leaf worktree @ ad7d46c9e, both `bun install --frozen-lockfile --backend=copyfile`), quiet host verified at each pair start (process scan for `framework:verify`/`run-check`/test runners; zero discards), each run via `akrogon run-check` under names `timed-<side>-<n>`.

| run | side | wall s | exit | loadavg (at start) | log |
|---|---|---|---|---|---|
| 1 | base | 98.597 | 0 | 1.72 2.24 7.73 | check-timed-base-1-1792959444728-2172645.log |
| 1 | head | 39.219 | 0 | 1.80 2.22 7.09 | check-timed-head-1-1792959499121-2178503.log |
| 2 | base | 98.333 | 0 | 12.30 6.41 8.06 | check-timed-base-2-1792959672733-2185854.log |
| 2 | head | 40.348 | 0 | 28.86 24.66 16.80 | check-timed-head-2-1792960224995-48168.log |
| 3 | base | 98.891 | 0 | 20.72 52.02 39.65 | check-timed-base-3-1792960792712-3174546.log |
| 3 | head | 38.914 | 0 | 27.82 42.25 38.70 | check-timed-head-3-1792961028894-451624.log |

- Median base 98.597 s, median head 39.219 s → ratio **0.398** ≤ 0.80.
- Bun versions: child `./node_modules/.bin/bun` = **1.4.3** in both trees; parent `bun` = **1.4.4** (matches design's recorded pair).
- Both sides functionally valid (exit 0 all runs); head pairs ran under equal or higher load.
- Full-verify impact (recorded, not gated): `test:playback-probe` drops from ~98 s to ~38 s as a core member; `framework:verify` wall is unaffected today because rest lanes pole ~215 s.

## Changed files (final head 8d9d17959)

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (2 commits, `9d5249e6f` + `8d9d17959`): `__ev` witness in the injected wrapper; `pagePoll` instant scroll + bounded deadline parameter + last-snapshot return; witnessed no-pause re-click loop inside one shared 60 s `pauseDeadline`; floor poll draws the deadline remainder. `playback-probe.mjs` untouched.

## Commands and walls (minutes-size)

| command | wall | result |
|---|---|---|
| instrumented diag runs ×6 | ~69 s each | miss reproduced 5/5; run 6 isolated scroll race |
| `runPlaybackProbe` diag on dock-ledger page | ~15 s | `paused_persists: true`, `pause_persisted` |
| named test on head | 7.97 s | pass |
| deliberate-break run | 70.56 s | fail as designed (reverted) |
| `akrogon run-check --name suite-head` | 39.99 s | 7 pass |
| timed pairs ×6 | see table | medians 98.6 → 39.2 |
| `akrogon verify` (cheap) | ~45 s | `verify cheap: 0`, `verify leaf ad7d46c9eae...: green`, log `check-cheap-1792961090479-454821.log` |

## Limitations / notes

- The 2.5 s witness window is a re-click *budget*, not a timeout bound: a late `pause` still lands via the unchanged 60 s floor poll.
- `__ev`/`__ioCalls` accumulate for the test's duration only; bounded by the test's own deadline.
- No doc files affected (plan): `playback-lane.test.ts`'s pin still holds (`test:playback-probe` is one core member naming this file); no SKILL.md/kit doc describes the test's internals.
- Diag scripts under `/tmp` were deleted after the run; kept evidence lives in `implementation/diag/`.
