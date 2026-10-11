# Flake notes, slot C, 2026-10-11

Blind. Read: INTAKE, flake.md Question and Carries, sandbox.md Taken, the cited plan sections, review-B :170-200, live source. No browser run. Evidence T3 unless marked; the sleep inventory is a code sweep spot-checked at the cited lines.

## Q1 How the playback probe stops returning unknown

Correction to my plan-C C2 first: the two sleeps in `PAUSE_PERSIST_EXPR` (playback-probe.mjs:160, :164) run only after a click on a reachable, playing toggle. The hidden-toggle fixture never reaches them. The path that yields `unknown` is earlier.

Mechanism (T3, read, not reproduced): the fixture's own controller reveals the hidden toggle when autoplay fails: `play()` rejection calls `reveal()`, which sets `toggle.hidden = false` and `video.controls = true` (`fixtures/mockup-video/regressions/variant-01-hidden-toggle.html:345, :355`). Its IntersectionObserver pauses the video whenever it leaves 25% visibility (:364-370). The probe scrolls the page twice before it inspects the toggle (`SCROLLED_SNAP_EXPR` :99, `TOGGLE_POINT_EXPR` :140), so under load a `pause()` can land on a still-pending `play()`, the promise rejects (AbortError), the toggle is revealed, `TOGGLE_POINT` returns `reachable` instead of `blocked`, and `before.paused === false` is false, so `rec.paused_persists` stays at its initial `'unknown'` (:389, :437-451). On base, play settled inside the fixed 1200 ms (:100), the toggle stayed hidden, `blocked` gave `false`. The record already carries the proof of this branch (`play_rejected_name`, `autoplay_denied`, `autoplayed_on_screen`, :390-397, :423-428), but the test asserts one field and prints only Expected/Received (`playback-probe.test.ts:29`).

Pick: bounded polls on the state the probe already computes, placed on the pre-click waits, plus the record in the assertion message. Concretely: `SCROLLED_SNAP_EXPR` (:97-102) and the 800 ms settle (:401) become one bounded wait for `!v.paused && v.currentTime > 0` or a play rejection, whichever comes first; the `reachable` branch records why it did not click (`video_paused_before_click`) instead of leaving `'unknown'` bare; the test passes `JSON.stringify(record.items[0])` as the assertion message. Reason: it removes the race that flips the fixture into its denial path, keeps `'unknown'` for evidence that really is missing, and makes the next red name its branch. Cost: one lib (`playback-probe.mjs`), one test line, review-variants.mjs:456-457 reads the same fields and keeps working. Proof: 20 solo runs of the test in a scratch copy while `framework:verify:core` runs beside it, zero `'unknown'`; the planted hidden toggle still returns `false`.

Rejected:
- Capture diagnostics first, fix only the reproduced path (B D2 shape). The diagnostics exist in the record today; only the test message hides them. Waiting for a reproduction keeps the 515 s red loop running until load happens to hit again. Adding the message is one line and belongs in the same change.
- Move real-browser timing tests out of the merge gate. `playback-probe.test.ts` is the only real-browser test in `hooks:selftest` (grep: one file launches a browser under `.claude/hooks/tests`) and the only proof of the visitor-pause property (LESSONS 2026-10-09). Unguarded, the regression that commit e3907d2c9 added it for comes back silently.
- Polls only on `PAUSE_PERSIST_EXPR` (my plan-C C2). Does not touch the failing branch.
- Retries, quarantine. Off route (carries).

Evidence:
- T1 review-B :173-199: `unknown` on top at 179 s wall, 3526 pass 1 fail; `false` on base, test 19.8 s.
- T3 fixture controller :340-372; probe :97-102, :137-152, :155-167, :385-451; test :10-36; page-measure.mjs:395-397 (navigate waits for load, so the DOM is present; the race is media state, not DOM).
- T3 only one `launchIsolatedBrowser` caller under `.claude/hooks/tests`.

Pitfalls:
- The AbortError reading is unreproduced. The assertion message removes this: the next red shows `play_rejected_name` and `autoplayed_on_screen` and settles it.
- A bound too short is the same flake with a different number. Bound the poll at the test's scale (the passing run took 19.8 s under a 120 s timeout), poll every 100 ms, and record the elapsed time in the item so the bound can be tuned from records, not guesses.
- Changing `'unknown'` to reason strings breaks readers that compare to `true` (`review-variants.mjs:456-457`, `rendered-variant-review.md:141`). Keep the tri-state and add a sibling reason field.
- `framework:verify:core` runs its members `--parallel` (package.json:164) while `hooks:selftest` runs first and alone, so the fast-lane flake comes from other seats' suites, not from verify itself. The bounded wait is the fix; the sensor is the count of `'unknown'` across attempt records.

## Q2 Scope: one probe or every fixed sleep

Count (code sweep, cited lines spot-checked; a `Promise.race` with a timer is a bound, not a sleep, and `setTimeout(resolve, 0)` flushes are excluded):

| file | fixed sleeps | lane | gates merge |
| --- | --- | --- | --- |
| `test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` :100, :124, :160, :164, :180, :225, :244, :269, :401, :444, :479, :500 | 12 | fast via `hooks:selftest`; core via `test:variant-review` | yes, both |
| `test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` :135, :146, :154, :158 (:325 is a bound) | 4 | core via `test:variant-review`; rest-a via `test:motion-probe` | yes |
| `dev-build-astro/scripts/verify-variant-parity.ts` :94, :226, :243 (:143 fixture-supplied) | 3 | rest-b `test:variant-parity` | yes |
| `arch-create-analytics-config/scripts/verify-offer-tracking.ts` :154 | 1 | rest-b `test:offer-tracking` | yes |
| `dev-build-astro/test/action-activation/e2e/actions.spec.ts` :87 | 1 | rest-b `test:e2e:action-activation` | yes |
| `test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts` :51 | 1 | rest-a `test:motion-probe` | yes |

Total 22 fixed sleeps in 6 files. All gate merge: `merge_checks.verify` is `bun run framework:verify` (issues/config.yaml), fast then core. 12 are in the fast lane, all in one lib. 10 are in core, which runs `--parallel`, so they see the most load. Not in verify: `_shared/libraries/page-measure*.test.ts`, `dev-build-emdash` tests, `mockup-video-playback.spec.mjs`. Not browser waits: `deploy-core.test.ts:7380` (0 ms flush) and its `Bun.sleep` stubs.

Pick: one leaf, scoped to the two shared libs (16 of 22 sleeps, `playback-probe.mjs` and `motion-probe.mjs`), each sleep replaced by a bounded wait on the state the next line reads. Leave the six 200-700 ms Playwright waits in rest-a and rest-b until one of them is red in an attempt record. Reason: the libs are the gate's whole fast-lane exposure and are shared by three scripts, so one change covers three checks. The Playwright waits sit after `goto`, which already waits for load, and have no failure record. Cost: two files, about a day, same proof as Q1 per probe.

Rejected:
- This one probe only. `motion-probe.mjs` has the same shape (fixed settle, then snapshot) in the same kit, in two lanes. Fixing one lib and leaving its sibling is the per-case fix the brief rules out.
- Every fixed sleep now, all 22. Six of them have no red and are in scripts that wait for load first. Spending a leaf on them buys nothing measurable, and `verify-variant-parity.ts:143` takes its wait from fixture data on purpose.
- A lint rule banning `setTimeout(r, N)` in browser code. The in-page waits are strings handed to `eval`; a rule cannot see them, and bounds use the same call.

Evidence: the table above, spot-checked at every cited line today; package.json:8, :164-170; issues/config.yaml merge_checks.

Pitfalls:
- A bounded wait that polls a condition which never comes true runs to its bound every time and makes the pass slower than today. Removal: the bound equals the old sleep times a small factor, and the record stores elapsed time, so a probe that always hits its bound shows up in records.
- `motion-probe.mjs` is also used by the audit skill on live sites. Removal: same tri-state contract, reason field added, no verdict change.
- The six left alone can go red later. Removal: the attempt record names the file, and the same pattern applies in an hour.

## Questions the fork does not ask

- Should `hooks:selftest` carry a real-browser test at all, or should the playback test move to `framework:verify:core` next to `test:variant-review` (same lib, same browser, already in core)? That keeps the gate and takes the only browser launch out of the 180 s fast lane every leaf check runs.
- Who owns `test-audit-satellite-network/test/run-fixtures.ts:3044-3045`, which returns pass when no Chrome binary is found (success-shaped skip)? Not a flake, but a sensor that cannot go red.
- Does `test:variant-review` (core) re-run the same recorded fixture through `playback-probe.mjs`? If so the fast-lane test is a duplicate and the first question answers itself.
