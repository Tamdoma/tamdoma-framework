# Design: playback-pause-wait

## Binding decisions, verbatim

Source: `issues/chart/check-speedups/forks/speedup-shape.md`, Taken, A's picks under autopilot 2026-10-25 (not operator words). Operator 2026-10-25: chart I1 and I2, autopilot (`issues/chart/check-speedups/INTAKE.md`).

- Q1 1a: each leaf is judged on its complete changed command (`bun run framework:verify:cheap` for cheap-parallel, `bun run test:playback-probe` for playback-pause-wait), by external wall time with the same timer on both sides. It passes when median(head walls)/median(base walls) ≤ 0.80 over at least three runs each. Runs alternate between two pinned worktrees, base and head. A pair is taken only when no `framework:verify` run or other timed proof is active on the host at pair start, and a pair that overlaps one is discarded and retaken. Loadavg and the `bun run` runtime version are recorded beside each run. Base and head both need valid functional results, and an unrelated base red is reported as a limitation, not as proof (B F3). Full-verify impact is recorded, not gated. Reason: it is the only attributable denominator, and the operator picked I1 and I2 knowing the merge-verify effect is ~5% and ~0%. Rejected: 1b leaf loop (not repeatable) and 1c merge-verify wall (no pick can clear it).
- Q3 3a: the leaf diagnoses the first-click miss before changing the wait. Allowed files are `playback-probe.test.ts`, plus `playback-probe.mjs` only when the defect is shown there, with a test that fails before and passes after. If an in-page pause witness shows the first click produced no pause at all, the test may re-resolve the toggle point and re-click on that evidence instead of after a full poll. No new or shorter timeout and no new retry policy are added. Every assertion after the paused precondition stays, and a toggle that never pauses still fails. Diagnostic prints are removed, and a witness the assertions stand on may stay. If the diagnosis stays inconclusive, the leaf reports its speed criterion unmet. Reason: removes the burn only where its cause is known. Rejected: 3b blind restructure (can hide a product defect, and re-clicking a resumed video toggles it the wrong way). Test-only and probe-only as fixed rules were also rejected.
- Q4 4a: two independent leaves, cheap-parallel and playback-pause-wait, in one issue check-speedups, with no blocked-by. Reason: disjoint files and denominators. Rejected: one leaf (one red blocks both gains) and ordering (no input dependency). Standing dissent (B): a shared `flock` lock should serialize the two leaves' timed series. A rejects it because the pair-start check plus discard also covers merge verifies and needs no shared file.

Excluded: Q2 (cheap shape) belongs to cheap-parallel, and the carried cheap locks do not apply here.

### Measurement rule

- Timer: one external wall-clock timer, the same on base and head, wrapped around the whole command. `bun run` prints no total for a script list.
- Trees: two pinned worktrees, one at the leaf's `AKROGON_BASE` and one at head, each installed with the repo `setup` command. Runs alternate base, head, base, head, with at least three runs per side.
- Quiet host: at the start of each base/head pair, check that no `framework:verify` run or other timed proof is active on the host (process list). A pair that overlaps one is discarded and retaken.
- Statistic: median(head walls) / median(base walls) ≤ 0.80.
- Invocation: each timed run sets `AKROGON_BASE` to the leaf's base SHA in both worktrees, as the akrogon check harness does. Without it `test:schema-version-bumps` exits 1 on any tree. (A,C)
- Record: each run's wall time, `cat /proc/loadavg`, and the Bun the command's child scripts resolve (`./node_modules/.bin/bun --version`, which `bun run` puts first on PATH) beside the parent `bun --version` go into the implementation report. On 2026-10-25 these were 1.4.3 and 1.4.4. (A,B)
- Validity: both sides need valid functional results. An unrelated red on base is reported as a limitation, not taken as proof.
- Not gated: the effect on full `framework:verify` is recorded only.
- No committed timing script: the loop runs ad hoc and is not kept in the tree.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- Diagnosis comes first and is recorded in the report. Temporary diagnostic prints are removed before commit. An in-page witness that the kept assertions rely on may stay.
- Diagnosis runs instrument base behavior with a temporary witness. They are not part of the timed base runs. (A,C)
- A cause in `playback-probe.mjs` is a bug fix and proves criterion 3: a reproduction through the probe fails on base and passes on head, and it lives in `playback-probe.test.ts` beside the existing tests. (A,B)
- The no-op toggle is the deliberate break that proves criterion 2's rejection. It is made on the served copy of the page that the test writes into its temp root, through a temporary edit to the owned test file. It is run, recorded in the report and reverted, and the pause-persistence test must fail under it. (A,B,C)
- The shared fixture page `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/variant-01-dock-ledger.html` is never edited. (A,C)
- No assertion after the paused precondition is weakened or removed. No new or shorter timeout is added, no new retry policy is added, and the `--timeout` in `test:playback-probe` stays the same.
- The real browser stays. This is already the smallest check that shows the pause and re-entry behavior. No machinery is added, and the timing loop is not committed.

## Leaf architecture

- **Owned surfaces**
  - `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`: the test `pause persistence observes the page re-entry callback inside the window`, its `pagePoll` use and its click/re-click steps.
  - `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs`: only when the defect is shown there.
- **Current wait structure**
  - `pagePoll` gives each call a fresh 60 s deadline and returns a miss without failing.
  - The test polls for playing, clicks the toggle point, polls for paused with up to two re-clicks, then asserts paused, and then the re-entry checks run.
  - The test's outer timeout is 600 s.
- **Re-click rule**: a re-click happens only after a witnessed no-pause, where the in-page pause event did not fire and the video is still not paused. Re-clicking a video that paused and then resumed toggles it the wrong way.
- **Consumers of `playback-probe.mjs`**
  - `review-variants.mjs` imports `runPlaybackProbe`, the product path.
  - `runPlaybackProbe` uses `TOGGLE_POINT_EXPR` and `measurePausePersist` with its own retry.
  - The test imports `TOGGLE_POINT_EXPR`, `PAUSE_AWAY_EXPR` and `measurePausePersist`.
  - Open for the plan: when a probe change is needed, show that `runPlaybackProbe` results on the existing playback fixtures (`playback-content`, `playback-background-reduced-motion`) stay the same.
- **Pins left untouched**
  - `.claude/hooks/tests/playback-lane.test.ts` pins `test:playback-probe` as one core member naming `playback-probe.test.ts`. That stays true.
  - Open for the plan: does the first miss reproduce on the unchanged page through the real probe, or only through the test's own click path?
- **Exclusions**
  - `motion-probe.mjs` shared helpers.
  - The fixture page `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/variant-01-dock-ledger.html` and the recordings under `fixtures/mockup-video/recordings/` that use it. (A,C)
  - `playback-launch-failure.test.ts`.
  - The `test:playback-probe` script flags.
  - `framework:verify:cheap`, owned by cheap-parallel.
