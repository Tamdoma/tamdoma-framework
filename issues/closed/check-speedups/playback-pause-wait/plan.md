# Plan: playback-pause-wait

Slot A synthesis, 2026-10-25. Sources: `brief.md`, `design.md` (binding Q1-1a, Q3-3a, Q4-4a and its measurement rule), live reads at HEAD f0fdc4bc0.

## Read-first

- `brief.md`, `design.md` in this leaf folder (locked scope and measurement rule).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` — the owned test; `pagePoll` (:142-160) gives each call a fresh `Date.now() + 60000` deadline and returns `{hit:false}` on expiry; click/re-click block :170-188.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` — `TOGGLE_POINT_EXPR` (:166), `PAUSE_AWAY_EXPR`/`PAUSE_BACK_EXPR`/`measurePausePersist` (:184-237), `waitForState` (:393, default `WAIT_DEADLINE_MS` = **5000**, from `motion-probe.mjs:54`), `probeBackground` click path (:552-590), `runPlaybackProbe` (:747).
- `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/variant-01-dock-ledger.html` — served page, never edited: toggle click handler `video.paused ? play() : (userPaused=true, video.pause())` (:413-415); IO observer pauses on exit with `systemPause` flag and plays on entry only when `!userPaused` (:419-429).
- `package.json:172` — `test:playback-probe` = `bun test --isolate --timeout=150000 <probe.test.ts> <launch-failure.test.ts>` (flags unchanged by this leaf).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` — `--self-test` cases `playback-content` (:460-488) and `playback-background-reduced-motion` (:489-510); product consumer of `runPlaybackProbe` (:274).
- `.claude/hooks/tests/playback-lane.test.ts` — pins `test:playback-probe` as one core member naming `playback-probe.test.ts`; stays true.
- `issues/chart/check-speedups/slots/map-C2.md` C1 — measured evidence: suite 98.17 s, this test 68.06 s; only a paused `pagePoll` can burn ~60 s and still pass.
- `docs/reference-index.md` → `.claude/skills/AREA.md` for skill-layout context. `learnings/LESSONS.md` read; no lesson binds this mechanism (nearest: criterion reds on red baselines — base red is reported as limitation per design).

## Open-for-the-plan answers

- **Does the first miss reproduce through the real probe or only the test's own click path?** The probe's pause wait (`waitForState`, 5 s) cannot produce a 60 s burn; the burn is the test's `pagePoll` 60 s deadlines. Whether the *underlying miss* also hits `runPlaybackProbe` is decided by D2's instrumented run; a probe cause changes which file U2 edits, not this plan's shape.
- **`runPlaybackProbe` results on `playback-content` / `playback-background-reduced-motion` stay the same** — proof is `review-variants.mjs --self-test` (V4 below), which checks their recorded fields by name; required only on the probe-change branch (D4).

## Decisions

- **D1 — Diagnose with a temporary in-page event witness before any wait change.** Extend the test's existing `<head>` injection (uncommitted, diagnostic only) with `window.__ev`: timestamped video `pause`/`play` events, capture-phase `click` records carrying `{x, y, hit}` = `elementFromPoint` identity at the clicked coords, and Node-side prints of each resolved toggle point and `click_xy` return. Run `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts -t 'pause persistence observes'` ad hoc (each run's output captured to a `/tmp` file); bound: stop at the first reproduced miss for classification, five runs if no miss. Classify: (a) `click` record absent or `hit` not the button → click never reached the button (stale/clamped point or intercepting element); (b) click record on the button with no `pause` event and `v.paused === false` → click landed, no pause produced (handler ordering — e.g. video already exit-paused by IO with `systemPause` set, so the handler's `video.paused` read ran `play()`); (c) no reproduction in five runs → inconclusive. Revert the instrumentation and clean the tree. Evidence goes in `implementation/report.md` criterion 1.
- **D2 — Cause-to-fix mapping.** Cause in `playback-probe.mjs` (miss reproduces through `runPlaybackProbe`'s own click path on the unchanged page): fix there, red→green reproduction case added to `playback-probe.test.ts`, committed before the product edit carrying the `Test-Change` trailer (it modifies an existing test file). Cause in the test's click path only: fix in `playback-probe.test.ts` per D3. Inconclusive after five runs: report names criteria 3 and 4 unmet, no wait change lands; no U2 product work.
- **D3 — Test-path fix: witnessed no-pause re-click inside one outer deadline.** Extend the injected wrapper (kept this time: the assertions stand on it) so it also records video `pause`/`play` events with timestamps into `window.__ev`. Replace the serial full `pagePoll`s after a click with: click → short bounded witness check (~2 s budget, well inside the 60 s) reading `__ev` plus `v.paused` → re-click **only** on witnessed no-pause (no `pause` event arrived since the click *and* `v.paused === false`), re-resolving `TOGGLE_POINT_EXPR` each attempt → continue bounded waits until paused, under one 60 s overall deadline for the click-to-paused phase. Never re-click when `__ev` shows a `pause` then `play` (paused-then-resumed → re-clicking toggles the wrong way; that case lands in the existing `measurePausePersist` assertions). No new or shorter *outer* timeout, no new retry policy on `measurePausePersist`, every post-pause assertion and the `__ioCalls` window checks unchanged, `--timeout=150000` and the test's 600 s test timeout unchanged.
- **D4 — Probe-path fix shape (only if D1 puts the cause in `.mjs`).** Apply the same witnessed-evidence semantics inside `probeBackground`'s click loop (:567-581) using page-side event observation equivalent to `__ev`; keep `waitForState` bounds, keep the bounded 2-retry cap or convert it to time-bounded attempts, keep every record field (`paused_persists`, `paused_persists_reason`, `wait_ms` accounting) and `measurePausePersist` unchanged unless it is the fingered cause. Criterion-3 proof: a new case in `playback-probe.test.ts` running `runPlaybackProbe` on the dock-ledger page asserting `paused_persists === true` with no `pause_not_persisted`/`persist_measure_aborted` reason, red on base, green on head, committed before the `.mjs` edit.
- **D5 — Deliberate break for criterion 2.** Temporarily no-op the toggle handler in the *served copy* the test writes to its temp root (`page.html`): add an early `return` inside the toggle's `click` listener in the injected string, run the named test, require failure inside the overall deadline, record and revert.
- **D6 — Timing proof per the design measurement rule, ad hoc only.** Base worktree pinned at this leaf's `AKROGON_BASE` (leaf created at f0fdc4bc0's parent line — read the recorded base from `akrogon` state/leaf branch parent at implement time), `bun install --frozen-lockfile --backend=copyfile` in both trees, `AKROGON_BASE=<base sha>` exported into every timed run in both trees. Three alternating pairs minimum (`/usr/bin/time -f %e` wall or bash `SECONDS`), quiet-host check via `ps` for `framework:verify`/`akrogon run-check`/timed proofs at each pair start; overlapping pairs discarded and retaken. Per run recorded in report.md: wall s, `cat /proc/loadavg`, `./node_modules/.bin/bun --version` (child resolution) and `bun --version` (parent). Statistic: `median(head)/median(base) ≤ 0.80`; unrelated base red = limitation. Timing loop never committed. Full-verify impact recorded ungated: one measured `framework:verify` run on head with `test:playback-probe` member time extracted from the log.
- **D7 — Serial-solo.** Every wave holds exactly one unit (U1→U2→U3 dependencies); A implements the plan itself, no workers.

## Interfaces

Existing, reused — none new:
- `evalOnPage(b, target, expr)` / `bcOk(runtimeDir, ['click_xy', target, x, y])` / `activateTab(port, target)` from `_shared/libraries/page-measure.mjs`.
- `TOGGLE_POINT_EXPR(sel)`, `PAUSE_AWAY_EXPR(sel)`, `measurePausePersist(b, target, sel)` from `playback-probe.mjs` (typed in `playback-probe.d.mts`; probe-path changes keep the exported surface and `.d.mts` in sync if signatures change — they are not planned to).
- `serveStatic`, `openCaseBrowser`, `launchIsolatedBrowser` (real-Chrome lane; `/usr/bin/google-chrome-stable` present on this host).
- `bunfig.toml [test].preload` spec-sandbox; `AKROGON_BASE` env requirement for `test:schema-version-bumps` does not apply here but is set for timed parity runs per design.

## Waves — file/criterion checklist (serial-solo)

### Wave 1 — U1: Diagnosis (owns `playback-probe.test.ts` temporarily; leaf artifact `implementation/report.md` c1 section)
- Instrument per D1 (uncommitted), run the named test ad hoc up to 5×, classify cause (a/b/c), write criterion-1 section (cause + witness evidence + file attribution: test path or probe path), revert instrumentation.
- Shared test resource: real Chrome lane on this host — no other unit uses it concurrently. Lands first: all later units depend on its verdict.

### Wave 2 — U2: Fix + tests (owns `playback-probe.test.ts` committed; conditionally `playback-probe.mjs`)
- D3 (test cause) or D4 (probe cause). On probe path: commit the criterion-3 reproduction case first (red on base via `akrogon run-check`, recorded), then the fix. Deliberate break D5 run+recorded+reverted. `bun run test:playback-probe` green on head via `akrogon run-check --name 'suite-head'`.
- Preconditions: U1's named cause. Same real-Chrome lane.

### Wave 3 — U3: Paired measurement + report (owns leaf artifacts; base worktree for timed runs)
- D6 timing loop, `report.md` completed: criterion-1 cause/evidence, c2 suite + break evidence, c3 branch (probe fix + red→green proof, or test-only note), c4 wall/loadavg/bun-version table and median ratio, full-verify impact note.
- Preconditions: U2 landed on head.

Docs: no agent or human doc is affected — `playback-lane.test.ts` already asserts the single-core-member shape and stays true; SKILL.md/kit docs describe the probe CLI surface, unchanged.

## Criterion → observation map

| # | Done-criterion | Observation / real boundary | Before → after | Failure it catches | Proof command (runner) | Size | Rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 | Report names the first-click cause | `__ev` witness dump on a reproduced miss vs `__ioCalls`/paused state — in-page boundary: DOM events vs dispatched coords | unwitnessed miss (60 s silent poll) → classified cause with evidence | wrong-bucket fix (test-side patch over a probe defect, or vice versa) | ad hoc instrumented `bun test --isolate --timeout=150000 ./.claude/.../playback-probe.test.ts -t 'pause persistence observes'` (output to `/tmp/diag-N.log`, cited in report) | minutes (5 runs ≈ 5–8 min worst) | diagnosis revisited or report rewritten |
| 2 | Head still admits real pause, observes re-entry in window, rejects never-pausing toggle | Full suite run against real Chrome + served fixture; plus D5 no-op break must red inside overall deadline | green suite + ~60 s burn → green suite, burn gone, break still fails | weakened assertions, retry-masking, pause never measured | `akrogon run-check --name 'suite-head' -- bun run test:playback-probe`; break run ad hoc with `/tmp/break.log` cited | suite ≈ minutes | any edit to click/wait/assertion code |
| 3 | Probe no longer misses first pause click (only if cause in `.mjs`) | `runPlaybackProbe` record on dock-ledger page: `paused_persists===true`, no miss path | red reproduction on base → green on head | probe defect shipped as fixed while still missing | new committed case via `akrogon run-check --name 'c3-repro' -- bun test --isolate --timeout=150000 ./.claude/.../playback-probe.test.ts -t '<case>'` — red output recorded beside criterion; **skip** on test-cause branch | minutes | probe edit or reproduction flake |
| 4 | Median head wall ≤ 0.80 × median base | External wall of whole `bun run test:playback-probe` process, alternating pinned trees, quiet host | base median ≈ 98 s → head median ≤ 78.5 s expected (~38 s) | fix that regains speed via weakened behavior; also catches no-gain outcomes | ad hoc paired loop per D6 (uncommitted); each run's wall + loadavg + both bun versions into report table; base/head functional validity required | ~10–15 min at expected walls | any head change; pair discard rule on overlap |
| 5 | `runPlaybackProbe` results unchanged on `playback-content` and `playback-background-reduced-motion` (probe-change branch only) | `review-variants.mjs --self-test` checks both fixtures' record fields by name (`paused_persists`, `autoplayed_on_screen`, `video_requests`, `poster_visible`, content fields) | green → green, same values | probe semantics drift hidden by test-file-only assertions | `akrogon run-check --name 'variant-review' -- bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` | seconds–minutes | probe-path edit (not run on test-cause branch) |

## Restart boundaries (slow-run leaf)

- Diagnosis runs are independent and resumable per run; instrumentation is one local patch — reapply if interrupted.
- Timed pairs are the unit of progress: any single pair can be discarded and retaken without losing prior recorded pairs (they live in `report.md`).
- The deliberate break and suite-green run are each one command, rerunnable at any head state.

## Implementation notes

2026-10-25 (check.fix, A): B's F1 — the click-to-paused phase drew a fresh `Date.now() + deadlineMs` per `pagePoll` call, so D3's single 60 s deadline was three 2.5 s windows plus a full 60 s (~70 s worst). Repaired: one absolute `pauseDeadline` set at the first click; witness windows draw `min(2500, remaining)` and the floor poll takes the remainder. B's F2 — D5's `break.log` was not under the leaf folder at B's review (temporary-dir copy omitted it); re-ran D5 on the repaired code through `akrogon run-check --name break-noop` (fail in 62.4 s, inside the shared deadline), kept log cited in report.md. Timing proof retaken on the rebased pair (base 57478074c / head 8d9d17959): median 98.063 → 37.553 = 0.383.

2026-10-25 (implement, A): D1 diagnosis landed as conclusive on the test path. Five instrumented runs (`implementation/diag/run1-5.log`) each show the first `click_xy` producing a `click` event with `tgtInToggle:false, hitInToggle:false` while `v.paused` stays false; the retry click after the 60 s poll lands on the button (`tgtInToggle:true`). Run 6 with scroll-event recording (`implementation/diag/run6.log`) shows `scroll` events still firing across the point-resolution eval and the click dispatch: `pagePoll`'s `v.scrollIntoView({ block: "center" })` has no `behavior`, so it smooth-scrolls, and that animation races the subsequent instant `TOGGLE_POINT_EXPR` scroll + `click_xy`, which hit-tests a painted frame where the button is ~50 px lower. Fix (D3 branch): `pagePoll`'s scroll gains `behavior: "instant"` matching `TOGGLE_POINT_EXPR`/`PAUSE_BACK_EXPR`, and re-clicks use witnessed no-pause evidence inside the outer 60 s deadline. `runPlaybackProbe` on the identical page records `paused_persists:true, paused_persists_reason:"pause_persisted"` — the defect is not shown in `playback-probe.mjs`, so criterion 3's branch does not apply and `.mjs` is not edited.

## Risks / limitations carried

- R1: The first-click miss may not reproduce in five instrumented runs (load-dependent flake per `flaky-tests.md` — five strict reds were pause/CDP timeouts under merge load). If so, criterion 1 documents inconclusive evidence honestly and criteria 3/4 report unmet per D2's stop rule; the leaf does not land a blind wait change.
- R2: Median over three pairs can be noisy under residual host load; pair-start quiet-host check + discard rule is the mitigation; loadavg recorded per run so B can judge.
- R3 (note for review): brief says fix "in `playback-probe.test.ts`, or in `playback-probe.mjs` only when the defect is shown there" — design Q3-3a allows the same; no conflict.
- R4: `measurePausePersist` shares the 60 s `WAIT_DEADLINE_MS`? No — `WAIT_DEADLINE_MS = 5000` in `motion-probe.mjs:54`; only the test's `pagePoll` uses 60 s. The 60 s burn is test-file-local unless diagnosis shows the probe's click path producing the underlying miss.
