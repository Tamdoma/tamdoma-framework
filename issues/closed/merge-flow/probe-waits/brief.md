# Brief: probe-waits

## What
In `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` (12 fixed sleeps) and `motion-probe.mjs` (5), each fixed sleep that precedes a state read becomes a bounded wait on that state. The pre-click wait (playback-probe.mjs:97-102, :401) becomes one bounded wait for playing or a play rejection. Every `unknown` result carries a sibling reason field naming its branch, and the tri-state stays. The playback test prints the whole probe record when it fails.

## Why
On 2026-10-10 the hidden-toggle case returned `unknown` instead of `false` under load (recording-consumers review-B.md:173-199) and failed a merge after 515 s. The fixed 1200 ms wait let a pending `play()` race the probe's scrolls, so the fixture revealed its toggle and the probe left `unknown` with no reason. The test printed only Expected/Received.

## Done-criteria
1. Under concurrent load, a hidden visitor toggle is reported as not persisting a pause, and a visible one as persisting it, every time. (B)
2. When autoplay is genuinely rejected, the probe result says so with a reason, and the hidden-toggle proof fails showing that reason instead of passing. (B)
3. A page with no video yields unknown with a reason naming the missing video.
4. Every unknown in a probe result carries a reason naming the branch that produced it, and each result records its elapsed wait time.
5. Every motion-probe fixed sleep that precedes a state read is replaced by a bounded wait on that state, and motion results keep their verdicts. (B)
6. A failing playback proof prints the full probe record.
7. Variant-review readers of the tri-state keep their verdicts. (C flagged the core-member form; stated as behavior)
