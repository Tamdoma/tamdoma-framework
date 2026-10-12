# Implementation report: probe-waits

Base `83e0a1a21`, head `082d57539`. Two delegated waves (implement: subagents) plus one A repair commit.

## Commits

- `c48852e3a` test: red tests first — 3 cases in `playback-probe.test.ts` + fixtures `variant-01-autoplay-rejected.html`, `variant-01-no-video.html` (Test-Change trailer).
- `f4c9c80c7` wave 1 (worker sa-1, pick `b430ecf7e`): `motion-probe.mjs` — `POLL_HELPER`/`WAIT_DEADLINE_MS` exports, all 5 pre-read sleeps replaced with `__ppPoll` bounded waits, `wait_ms`/`status_reason` on items, sync path untouched.
- `ef796094c` wave 2 (worker sa-2, pick `0599f7b96`): `playback-probe.mjs` — `waitForState` node-side poll, play-settle `SCROLLED_SNAP_EXPR`, all D6-sleep replacements, `*_reason` siblings per locked vocab, `wait_ms`, `status_reason`; `rendered-variant-review.md` one-line doc update.
- `082d57539` A repair: hidden-toggle fixture `p.catch(reveal)` → gated on `NotAllowedError`; `SCROLLED_SNAP_EXPR` resolution polls playing-only and tracks manual-surface as reason signal (no early exit); pre-click `before` read → bounded `waitForState(paused===false)` (Test-Change trailer on the fixture).

## Real defect found and fixed during implement

The retry-red `paused_persists: true` on the hidden-toggle page was a transient `AbortError` (pause/play overlap from probe scrolls racing page IO) running the fixture's `p.catch(reveal)`, unhiding the planted toggle — record showed `play_rejected_name: null`, `autoplay_denied: false`, video playing. The contract's reveal intent is policy denial (`NotAllowedError`); the fixture over-fired on any rejection. Fixed at the plant (reveal gates on `NotAllowedError`) plus two probe hardenings: the settle no longer early-exits on controls/reveal (a transient AbortError on the always-visible dock-ledger page's `offerManual` could resolve `controls_set` while playback still landed), and the pre-click `paused===false` check is a bounded wait, not a single snap, so IO churn can't read a transient pause as `video_never_playing`. This is the same race family as the original 'unknown' flake; both fixture semantics now deterministic.

## Done-criteria → evidence

1. Hidden=false, visible=true under load: `bun test --timeout=120000 ./.claude/hooks/tests/playback-probe.test.ts` ×20 consecutive, all exit 0, while `bun run framework:verify:cheap` ran beside it (load source named). Logs `/tmp/probe-waits-runs2/run-{1..20}.log` — 20× `3 pass / 0 fail`.
2. Rejection says so, proof fails with reason: rejected case green — `autoplayed_on_screen:false` + `autoplayed_on_screen_reason:'play_rejected'` + `autoplay_denied:true` + `paused_persists:false` + `paused_persists_reason:'video_never_playing'`.
3. No-video → unknown + reason: `status:'unknown'` + `status_reason:'no_video_element'` + `reason` + `wait_ms`.
4. unknown↔reason + wait_ms: `expectUnknownsReasoned` walker on every case.
5. Motion sleeps bounded, verdicts kept: `bun run test:motion-probe` exit 0 — probe records match playwright observations on 4 pages, drawer loads `{initial:not_visible, reduced_motion:visible, js_off:not_visible}` unchanged. Worker grep audit: only the 100 ms `__ppPoll` poll + AC6 keep-list windows remain.
6. Full record on failure: `JSON.stringify(record)` is every assertion's message.
7. review-variants readers keep verdicts: `bun run test:variant-review` exit 0 — 22-case self-test PASS incl. playback-content/-background/-corrupt checks at review-variants.mjs:425-478, run again after the final probe commit.

## Checks

- `test_changed` (akrogon run-check): exit 0, three times (lane after wave 1, worker wave 2, final at `082d57539`).
- `bun run framework:verify:cheap`: exit 0 (twice; second run served as the criterion-1 load source).
- `bun run hooks:selftest`: final exit 0, **3546 pass / 0 fail** (207.9 s).
- `bun run test:motion-probe`: exit 0 (~60 s).
- `bun run test:variant-review`: exit 0 (~3 min, after final commit).
- `bun run hooks:selftest` retry note: one comparison record (`compare-selftest-gitops.md`) — `gitCommitOnly` red was shared-process flake, inconsistent, passed on retry; the retry's new red was this leaf's own criterion, repaired above.

## Wall times (minutes-class commands)

selftest 208 s (final), 278 s (retry); 20-run load loop ~12 min; variant-review ~3 min; motion-probe ~1 min; cheap ~5 min.

## Worker deviations accepted

- `toggle_revealed` semantics corrected by U2 (reveal tracked only when previously-hidden becomes unhidden); further hardened by `082d57539` to a reason signal, never a settle exit.
- `activateTab` before scrolled evals (U2) — matches motion-probe's hidden-tab IO note.
- `video_requests_reason: 'no_video_url'` added for found-element-without-URL (extends AC8 vocabulary minimally, consistent with the plan's reason-field contract).

## Known limitations

- `wait_ms` counts converted bounded waits only, not the AC6 keep-list observation windows or node op latency.
- The 20-run proof is recorded in this report per the locked design, not a committed test.
- Base comparison for the hidden-toggle race: an `akrogon base-run` passed once on `83e0a1a21` (expected — race fires only under concurrent load; the original flake record is the mechanism's prior evidence). A planned 15-run base loop was voided when a concurrent `framework:verify:cheap` lane swept the detached worktree mid-run (runs 3-15 wrote `cwd deleted` errors); the mechanism was instead proven from code reading + the failing record's transient-rejection signature.

## Unverified criteria

None.

## check.fix repairs (2026-10-11, after B's review `fix` verdict)

Reviewed head `082d57539`; repair head `ca93f3b52`. B repaired F1 itself (`17615932f` repro red→`297bd04b9` fix, motion `loads.*` reasons); A repaired the two `Handed to A` items.

- **F2 repair `ca93f3b52`**: `PAUSE_PERSIST_EXPR` held geometry-only and returned before the page's IntersectionObserver re-entry callback could resume playback (live trace `review-B-persist.log`: IO callback 8 ms after the result). Pause persistence is an observation window under the design's locked exclusion: the expr now polls `v.paused` for a 1200 ms bounded window after re-entry, records `ran` on real re-entry and `resumed` on a page-side restart. Plan updated under `## Implementation notes`.
- **F3 repair**: reran the 20-run criterion-1 proof with `bun run framework:verify:core` as the named concurrent core lane. Core launched at 1791717708.0; runs 1-20 spanned 1791717713.57-1791718311.25, every run verified `core=ALIVE` via pgrep (`/tmp/probe-waits-f3/runs.summary`); 20/20 × `3 pass / 0 fail`. Core lane log `/tmp/probe-waits-f3-core.log` — all six members `Done in`, no script error; last write 13:26:32 > last run end 13:11:51.
- **Post-repair checks**: `bun run test:variant-review` exit 0; `bun run hooks:selftest` exit 0 (3547 pass / 0 fail, 180.4 s); `test_changed` exit 0 at `ca93f3b52`. `test:motion-probe` unchanged since B's green run at `297bd04b9` (probe untouched by F2 repair).

## check.fix round 2 (2026-10-11, F2 regression proof)

- commit after amend `d32e5ccc3`: added the committed reproduction B required. `playback-probe.test.ts` serves the real `variant-01-dock-ledger.html` with an IntersectionObserver timestamp wrapper (timestamps VIDEO callbacks, forwards unchanged — B's `review-B-persist.log` instrumentation), drives the real toggle click via `click_xy`, evaluates the shipped `PAUSE_PERSIST_EXPR`, and asserts scroll-exit and re-entry callbacks land inside the measured window. `PAUSE_PERSIST_EXPR` exported for the test.
- Red: `bun test --timeout=120000 -t "pause persistence observes" ./.claude/hooks/tests/playback-probe.test.ts` against the pre-fix `082d57539` implementation (export keyword only) → `1 fail` at the in-window assertion, exit 1. Log `implementation/fix-A-F2-red.log`.
- Green: same command at commit after amend `d32e5ccc3` → `1 pass`, exit 0. Log `implementation/fix-A-F2-green.log`. Full file: 4 pass / 0 fail, 35.49 s.
- Plan updated under `## Implementation notes`. No existing expectation or fixture changed; commit carries the required Test-Change trailer.

## check.fix round 3 (2026-10-11, merge-gate reject `fb17ddbf`)

- Reject: under `framework:verify`'s selftest lane the new case's Node-side 15 s poll never saw playback start — headless re-hides the tab between ops and the hidden document gets no IO delivery (merge-B-verify.log).
- Repair `7177ae439`: setup now follows the probe's own pattern — activate tab, then bounded in-page poll per round; the paused wait never scrolls the video (the page's IO replay would erase the pause); the click uses shipped `TOGGLE_POINT_EXPR` geometry (containment-checked, covering-span safe). Assertions unchanged.
- Re-demoed red on the geometry-only implementation: `1 fail` at the in-window assertion (calls show only the exit callback before return; `wait_ms:0`). Log `implementation/fix-A-F2-red2.log`. Same commit also `exit 1` originally at the pause-setup line before this fix — superseded by the repaired run.
- Replay of the exact rejected command at refreshed head `7177ae439` (rejected base `9a3e8312d`, top `7017eb82d`, holder head `d32e5ccc3`): `akrogon run-check --name verify -- sh -c 'flock ... bun install --frozen-lockfile --backend=copyfile && akrogon guard own-modules && bun run framework:verify'` → exit 0. Stages: fast wall 199.6 s exit 0, core wall 294.2 s exit 0; selftest 3548 pass / 0 fail with `pause persistence observes` pass at 3.63 s inside the lane. Log `/tmp/probe-waits-verify-replay.log`, exit marker `/tmp/probe-waits-verify-replay.exit`.

## check.fix round 4 (2026-10-11, F4: refreshed merge replay)

- Reject: the round-3 replay ran on the old `83e0a1a21` base — selftest count 3548 vs the merged stack's 3671. Required: refresh onto current origin/main, then replay the exact rejected command.
- Refresh: `git fetch origin` → `origin/main` `5a7718c10d9915bd65180717b165ed513f2f3a86`; `git rebase origin/main` clean, no conflicts, all 9 lane commits replayed. Prior base `83e0a1a21c774425d61b92464c2feeb393702383`, prior head `7177ae439db33ec98d463babb0f6dc5dab02301c`; refreshed base `5a7718c10`, refreshed head `a5d46cc98`. Post-rebase `bun test --timeout=120000 ./.claude/hooks/tests/playback-probe.test.ts`: 4 pass / 0 fail.
- Replay (exact rejected command): `akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''` → `VERIFY_EXIT=0`. Stages: `framework:verify:fast` wall 317.1 s exit 0, `framework:verify:core` wall 242.8 s exit 0; selftest `3671 pass / 0 fail` (309.75 s) with `pause persistence observes` pass at 3.50 s inside the lane. Log `implementation/fix-A-F4-verify-replay.log`; exit marker recorded in-log as final line.
