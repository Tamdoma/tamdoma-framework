# Plan: probe-waits

Debate off (`debate: "no"`); synthesized from brief and locked design. Design wins where brief counts differ: the design's site-count note says today's sleep counts differ from 12 and 5, so the plan names every sleep site by line and classifies it, instead of matching a count.

## Decisions

- D1 — In-page bounded wait: one `__ppPoll(deadlineMs, pollFn)` helper generated into each eval expression. Polls every 100 ms until `pollFn` returns a truthy state or `Date.now()` passes the deadline; returns `{ hit: bool, wait_ms, state }` where `state` is the last poll result. One total deadline per probe eval at test scale: `WAIT_DEADLINE_MS = 5000` (covers the largest replaced sleep, 1200 ms, with load headroom and stays far under the 120 s test timeout).
- D2 — Node-side bounded wait: `waitForState(browser, target, expr, { deadlineMs })` in playback-probe.mjs replaces `await sleep(ms)` calls that precede a `SNAP_EXPR` read. It polls the same `SNAP_EXPR` every 100 ms until the caller's predicate `state.paused === false` or `pollOk` is met; returns `{ snap, hit, wait_ms }`.
- D3 — Play-settle wait (the flake fix): `SCROLLED_SNAP_EXPR`'s fixed 1200 ms becomes `__ppPoll` polling for `(v.paused === false) || (v.controls === true) || (toggle not hidden)` — the page's own signal that `play()` resolved or rejected-and-revealed (fixture `reveal()` sets `video.controls = true` and unhides the toggle on `.catch`). Resolution kind is recorded: `playing`, `toggle_revealed`, `controls_set`, or `deadline`.
- D4 — Reason fields: every check field that can record `'unknown'` gains a sibling `<field>_reason` string naming the branch. Item-level `status: 'unknown'` keeps the existing `reason` message and adds `status_reason` from the fixed vocabulary: `unmapped`, `no_video_element`, `not_a_video`. Motion items gain `status_reason` (`unmapped`) and `wait_ms`. Vocabulary for `paused_persists_reason`: `toggle_missing` (no `[data-video-toggle]` element), `toggle_blocked`, `video_never_playing` (pre-click snap still `paused`), `persist_measure_aborted` (`PAUSE_PERSIST_EXPR` returned `ran:false`). For `autoplayed_on_screen_reason`: `playing`, `play_rejected`, `deadline`. `paused_persists` `false` reasons: `pause_not_persisted`, `toggle_blocked`, `video_never_playing` (rejection or deadline left the video paused; `paused_persists` is `false`, not `unknown`, because a never-playing video cannot hold a persisting pause — criterion 2's fail). The tri-state never moves for review-variants.mjs:456-457 readers.
- D5 — `wait_ms`: every measured or unknown item records `wait_ms` = total ms spent inside bounded waits for that item.
- D6 — Sleep classification (the inventory, live lines):
  - playback-probe.mjs replace: `:100` scrolled-snap 1200 (D3), `:124` post-play-settle 500 (poll `paused===false` then short window for late `error` events; error observation portion stays a bounded window), `:164` back-snap 1200 (poll re-entry), `:180` content paused-read 500 stays (observation window, kept), `:269` RM-state 1200 (poll `paused===false` OR `src_bound===false`), `:401`/`SETTLE_MS` before initial snap (poll `found`), `:444` post-toggle 200 (poll `paused===true`), `:479` content `SETTLE_MS` (poll `found` + `readyState>0` or `paused` settled), `:500` post-click 900 (poll `paused===false`).
  - playback-probe.mjs keep (not sleeps-before-reads): `:119` play() pending deadline race, `:160` away-settle 600 (part of exit-then-return observation), `:195`/`img.decode` race, `:221` seeked-event deadline, `:225` 200 ms post-seeked stays an observation window, `:244` cue-load 700 → bounded wait on `tr.cues` non-null (replaced), `:252` play() pending race, `:258` 150 ms poll inside an already-bounded `activeCues` loop (kept, already bounded).
  - motion-probe.mjs replace: `:135` initial `SETTLE_MS` (poll target `found`), `:146` initial-branch second `SETTLE_MS` (poll `snap.found`), `:154` click-settle `SETTLE_MS` (poll `snap.found` or effect change), `:158` post-scroll 200 (poll rect stable two polls), `:325` controlled-load per-control `SETTLE_MS` (poll target `found` or `aria-expanded` change). Keep: `:143` 100 ms poll inside the existing bounded `SCROLL_SETTLE_MS` loop.
  - The six Playwright/analytics waits named in the Taken stay (out of scope).
- D7 — Test surface (committed this pass, on the leaf branch, before product code): extend `.claude/hooks/tests/playback-probe.test.ts` with (a) whole-record assertion message `JSON.stringify(record)` on every assertion, (b) an autoplay-rejected case, (c) a missing-video case asserting `status:'unknown'` + `reason` + `status_reason:'no_video_element'` + numeric `wait_ms`, (d) a walker asserting every `'unknown'` field has a reason sibling. New fixtures under `.claude/hooks/tests/fixtures/mockup-video/regressions/`: `variant-01-autoplay-rejected.html` (hidden-toggle page minus `muted`, so `video.play()` rejects NotAllowedError under default policy and the page reveals the toggle) and `variant-01-no-video.html` (same page, video element replaced by a non-video element carrying `data-use-id="bg-loop"` so the selector misses `<video>`).
- D8 — Criterion 1 proof is the design's recorded 20-run load pass, run by implement as evidence in the implementation report, not a new committed test.
- D9 — No code outside the two probe libs changes. `review-variants.mjs`, `check-review-summary.ts`, and the recorded judgment fixtures keep working because all changes are additive fields plus faster-finishing waits.

## Read-first

- `issues/chart/merge-flow/forks/flake.md` — locked Taken (1a|2a|3b).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` — the race site is `SCROLLED_SNAP_EXPR` (:96-102) + `await sleep(SETTLE_MS)` (:401) before the toggle inspection at :437-451.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` — `reachSnapExpr`/`clickSnapExpr`/`loadState` sleeps; the :143 bounded scroll-settle loop is the in-file precedent.
- `.claude/hooks/tests/playback-probe.test.ts` — the gate test; assertion messages and new cases land here.
- `.claude/hooks/tests/fixtures/mockup-video/regressions/variant-01-hidden-toggle.html` — fixture mechanism: `reveal()` unhides `[data-video-toggle]` on `play()` rejection (:345,:355).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs:425-478` — tri-state readers that must keep their verdicts.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — agent doc describing probe records (update for new fields).
- `learnings/LESSONS.md` — 2026-10-08 zombie-stall and 2026-09-13 bun-test-path lessons apply to reruns; `bun test` needs the `./` prefix.

## Interfaces

```js
// motion-probe.mjs / playback-probe.mjs shared generated source:
const POLL_HELPER = 'function __ppPoll(d, f) {'
  + ' const t0 = Date.now();'
  + ' return (async () => {'
  + '   let s = f();'
  + '   while (!s.hit && Date.now() - t0 < d) {'
  + '     await new Promise((r) => setTimeout(r, 100));'
  + '     s = f();'
  + '   }'
  + '   return { hit: s.hit === true, wait_ms: Date.now() - t0, state: s };'
  + ' })();'
  + '}';
// pollFn returns {hit:boolean, ...payload}; last payload is kept on deadline.

// playback-probe.mjs node side:
async function waitForState(browser, target, expr, pred, deadlineMs)
// -> { snap, hit, wait_ms }; expr is a JSON-string eval, pred(snap) -> bool,
//    polls every 100 ms, deadline default WAIT_DEADLINE_MS.

// item record additions:
//   wait_ms: number                    — total bounded-wait time, always present
//   status_reason: 'unmapped'|'no_video_element'|'not_a_video'  — status 'unknown' items
//   <check>_reason: string             — beside every check field that can be 'unknown'
```

## Units and waves

| Wave | Unit | Owns | Depends |
|------|------|------|---------|
| 1 | motion-probe waits | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` | — |
| 2 | playback-probe waits + reasons | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` | wave 1 (`POLL_HELPER` pattern lands there first; playback imports `assertMapBinding` from motion-probe already) |

Shared test resource: both units run `bun run test:variant-review` (one Chrome lane); the sequential waves avoid two concurrent Chrome lanes. Test edits are committed this pass; the fixture HTML additions under `fixtures/mockup-video/regressions/` are test resources owned by this pass, not by a worker unit.

## Verification map

| Criterion | Test / proof | Command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 hidden=false, visible=true under load | playback-probe.test.ts case 1 ×20 runs beside another lane (report evidence) | `bun test --timeout=120000 ./.claude/hooks/tests/playback-probe.test.ts` ×20 | the scroll/play race returning `unknown` | minutes | any probe-wait change |
| 2 autoplay rejection says so, proof fails with reason | new rejected case | same file | denial recorded as pass/`unknown` | minutes | rejection path change |
| 3 no video → unknown + reason | new missing-video case | same file | silent unknown | minutes | selector/`found` path change |
| 4 unknown↔reason + wait_ms | walker assertions in missing-video + rejected cases | same file | a new unknown branch without a reason | seconds | new tri-state field |
| 5 motion sleeps bounded, verdicts kept | `bun run test:motion-probe` + `bun run test:variant-review` | both | a kept pre-read sleep; changed verdicts | minutes | motion-probe.mjs change |
| 6 full record in failure output | `JSON.stringify(record)` assertion message | same file | message regressing to Expected/Received | seconds | test edit |
| 7 review-variants readers keep verdicts | `bun run test:variant-review` (real probe, recorded checks at :425-478) | it | field removal breaking readers | minutes | record shape change |

Leaf checks: `cheap` (typecheck/parity), `selftest` (the file above), `test` (contracts). Slow-run restart boundary: per-case loop inside the test — each `runPlaybackProbe` call is independent; a rerun restarts the file, not a case. `test:motion-probe` and `test:variant-review` each launch one browser lane; run them serially.

## Planned red tests (recorded before product code)

`bun test --timeout=120000 ./.claude/hooks/tests/playback-probe.test.ts` → 0 pass / 3 fail, 2026-10-11:

- Case 1 (hidden/visible toggle): fails at `expectUnknownsReasoned` — `item.wait_ms` is `undefined` (Expected true, Received false). The `paused_persists` tri-state itself still passes.
- Rejected case: fails at `item.autoplayed_on_screen_reason` — `Expected: "play_rejected" / Received: undefined`. Record shows the intended mechanism live: `autoplay_denied: true`, `play_rejected_name: "NotAllowedError"`, `paused_persists: "unknown"` (today, without reason). Also red on `paused_persists`/`paused_persists_reason` assertions behind it.
- Missing-video case: fails at `item.status_reason` — `Expected: "no_video_element" / Received: undefined`; `status: 'unknown'` and `reason` already green today.

Criterion→test name mapping: C1 → `real recorded background controls must be reachable to prove visitor pause`; C2 → `autoplay rejection records the reason instead of passing the toggle proof`; C3+C4 → `a page with no matching video records unknown with a reason and wait time` (plus `expectUnknownsReasoned` in every case); C6 → `JSON.stringify(record)` as every assertion message.

Checks run: `bun run framework:verify:cheap` green (exit 0); `bun run hooks:selftest` 3543 pass / 3 fail — the only reds are the three planned cases above (the two earlier `bun runtime pin` reds under a bare `bun test` were a runner artifact: unpinned system Bun 1.4.2; under `bun run` the node_modules pin resolves and they pass).

## Docs affected

- `rendered-variant-review.md` — one line: items carry `wait_ms` and `*_reason` fields naming the branch for `unknown` values (the tri-state list at :115 and the `:141` unknown paragraph get the addition).
- No human doc affected; SKILL.md bodies unchanged.

## Open limitation

Real `NotAllowedError` under default autoplay policy is fixture-dependent: the rejected case relies on Chromium rejecting unmuted `video.play()` without user activation. If a future Chromium grants it, the case flips to asserting the planted rejection instead (the page's `reveal()` still runs on the probe's own `PLAY_PROBE_EXPR` click path). Recorded in the implementation report if observed.

## Implementation notes

- 2026-10-11 (check.fix, B's F2): D6's "`:164` back-snap 1200 (poll re-entry)" under-specified the pause-persistence step. Pause persistence is an observation window under the design's locked exclusion ("Observation windows stay windows"), not a readiness sleep: after scroll-exit and `scrollIntoView` re-entry, the page's IntersectionObserver re-entry callback lands *after* the geometry read, so the measurement must hold a 1200 ms bounded window polling `v.paused`, recording `ran` on re-entry and `resumed` when the page restarts playback. Geometry alone returns before the observer delivers, issuing `paused_persists:true` without observing the page's response (live evidence `implementation/review-B-persist.log`). `PAUSE_PERSIST_EXPR` now keeps that window.
- 2026-10-11 (check.fix round 2, B's F2 reproduction): the missing planned proof for the F2 repair is a committed browser regression. The test serves the real `variant-01-dock-ledger.html` with an IntersectionObserver timestamp wrapper (only timestamps VIDEO callbacks, forwards them unchanged — the instrumentation B used for `review-B-persist.log`), drives the real toggle click, evaluates the shipped `PAUSE_PERSIST_EXPR`, and asserts the page's scroll-exit and re-entry callbacks land inside the measured window. Red against the geometry-only implementation (pre-fix `082d57539` file): `(fail) … 1 fail` at the in-window assertion, log `implementation/fix-A-F2-red.log`; green at head: `implementation/fix-A-F2-green.log`.
- 2026-10-11 (check.fix round 3, merge-gate reject): the F2 regression must survive a loaded selftest lane. Constraint the first version missed: headless re-hides the tab between ops, so Node-side polls see a hidden document whose IO never delivers; polls must run in-page while the tab is activated, and the paused wait must not scroll the video (the page's IO replay erases the pause). Click geometry comes from the shipped TOGGLE_POINT_EXPR. Full `framework:verify` replayed green at `7177ae439`.
- 2026-10-11 (check.fix round 4, F4): a merge-reject replay must run on the *refreshed* base — rebase the lane onto current `origin/main` first, then replay the exact rejected command; an old-base green replay verifies the wrong surface (selftest count drift exposes it). Rebased to `5a7718c10`, replayed `akrogon run-check --name verify` → exit 0, selftest 3671/0.
