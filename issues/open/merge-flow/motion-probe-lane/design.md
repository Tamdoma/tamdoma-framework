# Design: motion-probe-lane

## Binding decisions, verbatim
From issues/chart/merge-flow/forks/core-speed.md, Taken, operator 2026-10-11 `1a | 2a | 3a`:
- 2a: move test:motion-probe out of rest-a into its own core member, then measure the full core. Keep it only if the measured wall is shorter. Ordered after the flake leaf because it adds a lane.
- 3a: no deploy-core file split now. Reconsider only if a measured core after 1a and 2a shows test:cf-workers-deploy is the pole again.
Excluded here: 1a (rejects-assert).
From split.md, Taken 1a: blocked by probe-waits. Also blocked by rejects-assert (C): until test:cf-workers-deploy drops, it sets the wall in 6 of 8 runs and the measurement cannot show this move.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Whole-run timing is under test. Proof form (C): three framework:verify:core runs each side, record the per-lane times bun prints, compare the median longest lane. The core wall is the longest lane plus noise of up to 60 s (295.7-363.0 s over 8 logged runs), so one run each side decides nothing.
- Baseline validity (B): before and after use the same checkout with full release-history refs. A fresh clone without them turns test:factory-update red (core-speed-C pitfalls).
- No new runner. motion-probe installs into a fresh tmpdir outside the repo (test/motion-probe/run.js:19, fixture-install/index.mjs:29-31), so the move adds no checkout write. (C)

## Leaf architecture
- Owned: package.json:164-165 lines.
- Excluded: motion-probe code (probe-waits), rest-a balancing beyond this one move, rest-b.
