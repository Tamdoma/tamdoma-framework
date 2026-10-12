# Review A — probe-waits

Base `83e0a1a21`, reviewed head `082d57539` (4 commits: red tests, wave1 motion, wave2 playback, A repair). Debate off; no peer artifacts expected.

## Diff vs plan/design

- D1-D3 (bounded waits, 100 ms polls, one deadline): `__ppPoll` in `POLL_HELPER` (motion-probe.mjs:52), `waitForState` node-side (playback-probe.mjs:357). Both keep last state on deadline. Verified.
- D4/D5 reasons + `wait_ms`: all `unknown` fields get `<field>_reason`; item `wait_ms` present on measured and unknown items (verified in the failing record at retry: `wait_ms: 818`, `paused_persists_reason: 'pause_persisted'`).
- D6 sleep inventory vs live code: the nine replaced playback sleeps and five motion sleeps match the plan's line list; kept list (`:119`/`:252` play races, `:160` away-settle, `:195` decode race, `:221` seeked deadline, `:225` post-seeked window, `:180` paused window, `:258` activeCues poll, motion `:143` scroll loop) all remain as windows/deadlines — confirmed by `grep setTimeout` on both files.
- Q2 2a: rejected fixture asserts `paused_persists:false` + `video_never_playing` + `autoplay_denied:true`; the test expectation did not change.
- Q3 3b: both libs converted; Playwright/analytics waits untouched.
- Criterion 7 (readers keep verdicts): `test:variant-review` 22-case self-test green after the final probe commit; field names/tri-states unchanged.
- Fixture repair `082d57539`: `p.catch` now fires `reveal` only on `NotAllowedError` — matches the contract's reveal intent (`video-playback.md:94`, controls on `play()` rejection) and the observed `AbortError` mechanism; `Test-Change` trailer cites the real failure.
- Frozen state: the two added fixtures were recorded at plan.synthesis; `variant-01-hidden-toggle.html`'s later modification carries a trailer on its last-touching commit. `requireFrozenCitations` passed at the phase move.

## Verification evidence (rerun only where changed-code demanded)

- `bun run hooks:selftest`: 3546 pass / 0 fail (final, 207.9 s).
- `bun test --timeout=120000 ./.claude/hooks/tests/playback-probe.test.ts`: 3/3 green; 20/20 consecutive under a `framework:verify:cheap` lane (criterion 1 load proof).
- `bun run test:motion-probe`: green, verdicts unchanged on 4 pages.
- `bun run test:variant-review`: green after final commit.
- `akrogon run-check test_changed`: exit 0 at head.
- Comparison record `implementation/compare-selftest-gitops.md`: one `gitCommitOnly` red was a shared-process flake (inconsistent, green on retry); the retry's red was this leaf's own criterion-1 unit, repaired in `082d57539`, never known-red.

## Findings

**N1 (Nit):** degenerate instant-hit polls at three motion sites — `reachSnapExpr`'s `snap.found` on initial items, `clickSnapExpr`'s `snap.found || effect-changed`, and `loadState`'s `snap.found || aria-changed` — return on the first poll for elements already in the DOM, so their "bounded wait" never waits on the click/scroll effect. The meaningful settle sits in each expression's *second* poll (`snap.visible`/rect-stable), which preserves the old timing semantics, and `test:motion-probe` + `test:variant-review` confirm unchanged verdicts on all fixtures. Deferred: no fixture today has a slow-enough control effect to expose a misread; promoting evidence would be a fixture whose control effect lands >100 ms after click and whose verdict regresses. Consequence today: none measurable.

**N2 (Nit):** `SCROLLED_SNAP_EXPR` polls `snap.controls === true` into `sawManual`; on a page whose controller sets `controls` for a non-rejection reason before playback lands, `autoplayed_on_screen_reason` could read `play_rejected` for a merely-slow autoplay. `autoplayed_on_screen` itself stays `false` (correct), and the hidden/rejected fixtures pin the intended branches. Promoting evidence: a real page reporting `play_rejected` with `autoplay_denied:false` while the video later plays.

**N3 (Nit):** `pausedWait` after the toggle click can burn the full 5 s deadline when a reachable toggle's click has no effect (records `pause_not_persisted` after deadline vs the old 200 ms). Rare path, no verdict change; adds seconds to odd pages only.

## Docs

- `rendered-variant-review.md` — the one doc describing the record; updated in-diff with the `wait_ms`/`<field>_reason` line; verified against the emitted record.
- Module header of playback-probe.mjs documents the new fields; motion-probe.mjs header unchanged (record shape documented inline).
- No AREA.md in the diff. No other doc describes the probe record (grep: only `rendered-variant-review.md`).

## Verdict

`ready` — all done-criteria proven, all checks green at head, defects found during implement are repaired with cited trailers; three Nits recorded for later.
