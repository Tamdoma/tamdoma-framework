# Fixture reveal fired on transient AbortError (probe-waits, 2026-10-11)

## Case

The hidden-toggle playback fixture (`variant-01-hidden-toggle.html`) revealed its
visitor pause toggle through `video.play().catch(reveal)` — any rejection. Under
load, probe scrolls raced the page's IntersectionObserver pause/play cycle: a
`pause()` landing while a `play()` promise was pending rejected it with a
transient `AbortError`, ran `reveal()`, and unhid the toggle. The probe then
measured `paused_persists: true` on a page whose contract (always-visible
toggle) is deliberately violated, failing the planted `false` expectation
"every time" — a nondeterministic flip the leaf's bounded waits did not cause
(the same window existed under the old fixed sleeps; the original flake was
`unknown` through `persist.ran === false`, this one was `true` through the
toggle becoming reachable).

## Evidence

Failing record: `autoplayed_on_screen: true`, `play_rejected_name: null`,
`autoplay_denied: false`, `paused_persists: true` — video playing yet toggle
revealed, impossible via a policy `NotAllowedError` (the video could not later
play). Retry of `bun run hooks:selftest` in
`issues/open/merge-flow/probe-waits/implementation/compare-selftest-gitops.md`.
Fix: gate `reveal` on `e.name === 'NotAllowedError'` in the fixture, matching
the contract's reveal intent (policy denial only); probe-side, the play-settle
poll treats manual-surface (controls/toggle) as a reason signal and exits only
on playing or deadline, and the pre-click paused check is a bounded wait so IO
churn can't read a transient pause.

## Learning

A `.catch(reveal)` on `video.play()` is not a denial detector: `play()` also
rejects `AbortError` for transient overlaps (pause-during-pending, a second
`play()` interrupting, scroll-churn IO cycles). Any fixture or page logic that
surfaces manual playback on rejection must gate on `NotAllowedError`, or probe
activity itself manufactures the state it measures. Conversely, a bounded wait
that exits on the *manual-surface signal* (controls set, toggle unhidden)
records the transient rejection as the outcome even when playback lands a beat
later — wait for the terminal state, keep early signals as reasons, never as
exits.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/980
