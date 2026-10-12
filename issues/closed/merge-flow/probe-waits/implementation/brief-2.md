# Sub-brief 2: playback-probe bounded waits, reason fields, wait_ms

## 1. Goal

Every fixed sleep in `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` that precedes a state read becomes a bounded wait on that state; every `'unknown'` check field gains a `<field>_reason` sibling naming its branch; every item records `wait_ms`; the tri-state values never change meaning (plan D1-D6; leaf probe-waits, criteria 1-4). Also update the agent doc `rendered-variant-review.md` per plan.

## 2. Numbered acceptance criteria

1. `SCROLLED_SNAP_EXPR`'s fixed 1200 ms becomes a bounded wait (play-settle): poll every 100 ms until `v.paused === false` OR `v.controls === true` OR the item's `[data-video-toggle]` element is not `hidden`; resolution kind is one of `playing | controls_set | toggle_revealed | deadline` (checked in that order: paused===false → `playing`; else controls/toggle → `controls_set`/`toggle_revealed`; expiry → `deadline`). The returned object carries the final snap plus `wait_ms` and resolution kind.
2. `autoplayed_on_screen` = `scrolled.state.paused === false && scrolled.state.current_time > 0`; `autoplayed_on_screen_reason` ∈ `playing | play_rejected | deadline` — `play_rejected` when resolution is `controls_set` or `toggle_revealed` while still paused, `deadline` on expiry.
3. `paused_persists` state machine gains `paused_persists_reason`: `toggle_missing` (no `[data-video-toggle]` element, status 'missing' — today silent unknown), `toggle_blocked`, `pause_not_persisted`, `pause_persisted`, `persist_measure_aborted` (`PAUSE_PERSIST_EXPR` ran:false), `video_never_playing` (pre-click snap `paused !== false` → `paused_persists = false`, NEW: no longer `'unknown'`).
4. Item records: `wait_ms` (number, sum of all bounded waits for the item, always present); `status_reason` on `status:'unknown'` items ∈ `unmapped | no_video_element | not_a_video` (element found but not a `<video>` → `not_a_video`; nothing matched → `no_video_element`).
5. Every replaced wait: one deadline `WAIT_DEADLINE_MS` (imported from motion-probe.mjs, 5000), 100 ms polls, last state kept. Replaced sites: `:401`/`SETTLE_MS` and `:479` (poll `snap.found === true`), `:100` (D3 above), `:124` post-play 500 (poll `paused === false`; on rejected/pending outcome poll instead for `v.error` or the 500 ms window — record it as a bounded observation window, not a readiness sleep), `:164` PAUSE_PERSIST back-snap 1200 (poll `back.bottom > 0 && back.top < innerHeight`), `:244` cue-load 700 (poll `tr.cues` non-null), `:269` RM settle 1200 (poll `paused === false` OR `src_bound === false`), `:444` post-toggle 200 (poll `paused === true`), `:500` post-click 900 (poll `paused === false`).
6. Kept unchanged (not sleeps-before-reads): `:119`/`:252` `play()` pending races, `:160` away-settle (part of the exit-then-return observation), `:195` `img.decode` race, `:221` seeked-event deadline, `:225` 200 ms post-seeked window, `:258` 150 ms poll inside the bounded activeCues loop, `:180` CONTENT_PAUSED 500 ms window (pure observation).
7. Reason siblings for every field that can be `'unknown'`: `autoplayed_on_screen`, `paused_persists`, `reduced_motion.video_requests`, `reduced_motion.page_video_requests`, `reduced_motion.poster_visible`, `reduced_motion.src_bound`, `no_autoplay`, `controls_present`, `plays`, `paused_after_start`, `muted_false`, `seeked`, `caption_cues` (as `caption_cues_reason`). A field that records a real boolean needs no reason unless the branch name adds information — when the field is `'unknown'` its reason is always present; on boolean values setting the reason is allowed and preferred for `autoplayed_on_screen`/`paused_persists` (values per AC2/AC3).
8. `reduced_motion` `'unknown'` counts (no `requests` log passed) get `video_requests_reason: 'no_request_log'` / `page_video_requests_reason: 'no_request_log'`; `poster_visible`/`src_bound` unknowns get `poster_visible_reason: 'no_video_element'` (poster.found false) or `src_bound_reason` likewise. `reduced_motion` unknown fields live inside the nested `reduced_motion` object — reason siblings go beside them (`reduced_motion.video_requests_reason`, not top-level).
9. `rendered-variant-review.md`: add one line near the probe-record description (:115 and/or :141) that items carry `wait_ms` and `<field>_reason` siblings naming the branch for `unknown` values. No other doc changes.
10. Planned tests (already committed on the lane, red now) go green under your code: `bun test --timeout=120000 ./.claude/hooks/tests/playback-probe.test.ts` — all 3 tests pass. Test expectations (LOCKED, do not edit): hidden→`paused_persists:false`, visible→`true`; rejected page→`autoplayed_on_screen:false` + `autoplayed_on_screen_reason:'play_rejected'` + `autoplay_denied:true` + `paused_persists:false` + `paused_persists_reason:'video_never_playing'`; no-video page→`status:'unknown'` + `status_reason:'no_video_element'` + non-empty `reason` + numeric `wait_ms` + every `'unknown'` field carrying a reason sibling.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` — whole file; the race lives between `SCROLLED_SNAP_EXPR` (:96-102) and the toggle inspection at :437-451.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` — import `POLL_HELPER`, `WAIT_DEADLINE_MS` beside the existing `assertMapBinding` import.
- `.claude/hooks/tests/playback-probe.test.ts` — locked expectations above.
- `.claude/hooks/tests/fixtures/mockup-video/regressions/variant-01-hidden-toggle.html` — the page's `reveal()` unhides the toggle and sets `video.controls = true` on `play()` rejection (:345,:355); that is your `toggle_revealed`/`controls_set` signal.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs:425-478` — readers that must keep verdicts.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — the one doc you update.

## 4. Change list and needed interfaces

Owns: `playback-probe.mjs` and `rendered-variant-review.md` only. No test edits, no fixture edits, nothing else.

Needed interfaces:
```js
// import from './motion-probe.mjs': POLL_HELPER, WAIT_DEADLINE_MS (added wave 1)
// node-side bounded wait replacing `await sleep(ms)` before SNAP reads:
async function waitForState(browser, target, sel, pred, deadlineMs = WAIT_DEADLINE_MS)
// polls SNAP_EXPR(sel) every 100 ms until pred(snap) or deadline;
// returns { snap, hit, wait_ms }
```
`SCROLLED_SNAP_EXPR` gains a second arg `toggleSel` (the `[data-video-toggle="<use_id>"]` selector). In-page waits return `{ hit, wait_ms, state }` — unwrap `state` where the old code used the snap directly, and add `wait_ms` into the item's total. `denialSplit` and the tri-state fields keep names and values.

## 5. Do-not, reasons and exceptions

- Do not edit tests or fixtures — locked; a red planned test after correct code is a mismatch.
- Do not touch motion-probe.mjs beyond the import — wave 1 owns it.
- Do not change any existing field name or tri-state value — review-variants readers depend on them.
- Do not leave a `setTimeout`-before-read unreplaced outside the AC6 keep-list — the audit is part of the diff review.
- Do not widen `status_reason`/`paused_persists_reason` vocabularies.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- One commit, both owned files.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Add `POLL_HELPER`/`WAIT_DEADLINE_MS` import and `waitForState` helper; convert `SCROLLED_SNAP_EXPR` to the play-settle wait (AC1).
3. Rewire `probeBackground`: play-settle result → `autoplayed_on_screen` + reason (AC2); toggle flow → `paused_persists` + reason (AC3); `wait_ms` accumulation (AC4); `reduced_motion` reasons (AC8).
4. Rewire `probeContent` similarly: `no_autoplay`, `plays`, `paused_after_start`, `seeked`, `caption_cues` reason siblings (AC7) plus its two node-side sleeps and in-page replacements (AC5).
5. `probeItem`: `status_reason` + `wait_ms` on both branches (AC4).
6. Run `bun test --timeout=120000 ./.claude/hooks/tests/playback-probe.test.ts` — all 3 green (AC10). Red = fix your code or return a mismatch if an expectation is impossible.
7. `bun run test:variant-review` — green, verdicts unchanged (readers).
8. One-line doc update in rendered-variant-review.md (AC9); commit.

Advisory size: 2 files, under 25 turns.

## 7. Commands

Changed-test command:
```
AKROGON_BASE=83e0a1a21c774425d61b92464c2feeb393702383 akrogon run-check --name 'test_changed' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```
Unit proofs: `bun test --timeout=120000 ./.claude/hooks/tests/playback-probe.test.ts`, `bun run test:variant-review` (both real-browser; run serially).

## 8. Done-when, evidence and report

Done when AC1-10 hold: sleeps bounded per the inventory, all reason fields and `wait_ms` present, the 3 planned tests green, `test:variant-review` green, doc line added, test_changed output pasted, one commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
