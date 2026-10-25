# Speedup shape

## Question

- Q1: What denominator decides each leaf's ≥20%: the complete changed command measured before and after on the same host, the leaf loop, or the merge-verify wall?
- Q2: Does cheap run all its members in one `bun run --parallel --no-exit-on-error` list, or two lanes (the static checks sequential beside `test:browser-owner`)?
- Q3: Where does the playback fix live: in the test's wait structure only, in the probe (`playback-probe.mjs`) when diagnosis finds the first click misses there, or decided by the leaf's diagnosis under fixed bounds?
- Q4: Split: two independent leaves in one issue, or one leaf, or I1 before I2?

### Carries

- Lock (verify-revisit `forks/lanes-and-guard.md` Q3 3a, A's autopilot pick 2026-10-24): `test:browser-owner` stays in cheap so a broken reaper fails before core starts browsers.
- Lock (merge-speed `forks/stages.md` O2, operator 2026-10-20): cheap stays the only stage before core.
- Lock (verify-revisit Q2 2a): verify-aliases fails when an executable check alias or a Bun test file is reached twice across cheap+core.
- Operator 2026-10-25: chart I1 and I2, autopilot (INTAKE.md).
- Related: `issues/chart/verify-speed/forks/verify-shape.md` (nested `--parallel` over `--sequential` lanes probed 2026-10-08: lanes ran concurrently, every step ran after a failure, the outer exit was non-zero).

## Findings

Full notes: `slots/speedup-shape-B.md`, `slots/speedup-shape-C.md`, merged `slots/speedup-shape-merged.md`, rebuttals `slots/speedup-shape-rebuttal-B.md` and `slots/speedup-shape-rebuttal-C.md`.

- Q1 (A,B,C): the complete changed command is the denominator. Merge verify is ~245 s, cheap is 26.7 s of it and playback is a parallel core member below the ~215 s lane pole, so neither pick can clear 20% of merge verify (C; `issues/verify-runs.jsonl`, verify-lanes-rebalance report). `bun run` over a script list prints per-member `Done in` lines and no total, so wall time is external (C). The statistic is fixed as median(after)/median(before) ≤ 0.80, not the median of pairwise changes (B F3). A concurrent core run moves the before/after ratio itself (`test:emdash-kit` 95.4 s loaded vs 3.8 s idle), so overlapped pairs are discarded (C).
- Q2 (A,B,C): full parallel measured 14.1 s vs 26.7 s sequential with the same five pre-existing failures in the shared tree (C, 2026-10-25). The list has 21 members including `bun:verify-pin` (B). Private scratch roots were seen in the backlink fixture tests (B: `backlink-audit-spine.test.ts:94`, `offer-forms/run-fixtures.ts:531`, `disavow-build.test.ts:94`). The contracts ledger append (`contracts-verify.ts:1352`) is a single writer (C). No tsc build-info output exists (`tsconfig.base.json` noEmit; B). Two lanes are an alternative design only, never a second mode (B F4).
- Q3 (A,B,C): the named test takes 68.06 s of 98.17 s idle (C). Each `pagePoll` call gets a fresh 60 s deadline (`playback-probe.test.ts:153`), and the test's outer timeout is 600 s (B F1). The test imports `TOGGLE_POINT_EXPR`/`measurePausePersist` from `playback-probe.mjs` (C). The 2026-10-13 `leaf-speed/forks/flaky-tests.md` records 5 strict reds from a playback pause/CDP timeout. B and C converged: there is no blind shorter attempt, an inconclusive diagnosis reports the speed criterion unmet, and a witnessed no-pause first click permits an evidence-driven re-click (C final, B "acceptable when evidence establishes that it fixes the cause").
- Q4 (A,B,C): two independent leaves. B withdrew door arbitration and proposed a shared `flock` lock. C proposed a check at the start of each pair plus discarding overlaps.

### Proof: pinned Bun flat parallel list (B L5)

- operation: `bun run --parallel --no-exit-on-error` over a flat script list, plus `run-verify-stages.ts` stopping the next stage
- command: in a scratch package with scripts `cheap` = `bun run --parallel --no-exit-on-error ok-a bad-b ok-c bad-d` (ok-* `sleep 2`, bad-b exit 3, bad-d exit 4) and `stages` = `bun .claude/hooks/scripts/run-verify-stages.ts -- bun run cheap -- bun run core`, ran `node_modules/.bin/bun run cheap` and `node_modules/.bin/bun run stages`
- identity: local user ivan, no credential
- target: local Bun from the framework's `node_modules/.bin/bun` (the binary `bun run` puts first on PATH)
- version: Bun 1.4.3 (global `bun` is 1.4.4)
- date: 2026-10-25
- result: all four members ran; output lines carry a `<member> |` prefix; `bad-b | Exited with code 3` and `bad-d | Exited with code 4` both printed; ok-a and ok-c `Done in 2.00s`; outer exit 3; stage runner printed `verify-stage cheap wall_time=2.0s exit_code=3`, `verify-stage core not_run`, exit 3
- cleanup: scratch package directory removed, absence checked with `ls`
- limits: synthetic members only; does not prove the real cheap members are free of shared writes or ordering dependencies, which the leaf traces; outer exit carries one failing member's code, not a count

## Taken

A's picks under autopilot, 2026-10-25 (not operator words):

- Q1 1a: each leaf is judged on its complete changed command (`bun run framework:verify:cheap` for cheap-parallel, `bun run test:playback-probe` for playback-pause-wait), by external wall time with the same timer on both sides. It passes when median(head walls)/median(base walls) ≤ 0.80 over at least three runs each. Runs alternate between two pinned worktrees, base and head. A pair is taken only when no `framework:verify` run or other timed proof is active on the host at pair start, and a pair that overlaps one is discarded and retaken. Loadavg and the `bun run` runtime version are recorded beside each run. Base and head both need valid functional results, and an unrelated base red is reported as a limitation, not as proof (B F3). Full-verify impact is recorded, not gated. Reason: it is the only attributable denominator, and the operator picked I1 and I2 knowing the merge-verify effect is ~5% and ~0%. Rejected: 1b leaf loop (not repeatable) and 1c merge-verify wall (no pick can clear it).
- Q2 2a: `framework:verify:cheap` runs its existing member list under `bun run --parallel --no-exit-on-error`, with no member added or removed and no count hard-coded. `test:browser-owner` stays in cheap and cheap stays the only stage before core (carried locks). The `verify-aliases.test.ts` sequential-prefix expectation changes deliberately, while the reach-once checks stay. Before the flag change the leaf traces each member's writes. A real producer/consumer dependency gets the smallest explicit ordering, never a retry or a second mode. Reason: measured −47% on the whole command, fewest moving parts, and it keeps the browser-owner membership pin. Rejected: 2b two lanes (projected gain near the bar, new aliases, breaks the pin), which would come back only as a re-chart if a dependency defeats 2a.
- Q3 3a: the leaf diagnoses the first-click miss before changing the wait. Allowed files are `playback-probe.test.ts`, plus `playback-probe.mjs` only when the defect is shown there, with a test that fails before and passes after. If an in-page pause witness shows the first click produced no pause at all, the test may re-resolve the toggle point and re-click on that evidence instead of after a full poll. No new or shorter timeout and no new retry policy are added. Every assertion after the paused precondition stays, and a toggle that never pauses still fails. Diagnostic prints are removed, and a witness the assertions stand on may stay. If the diagnosis stays inconclusive, the leaf reports its speed criterion unmet. Reason: removes the burn only where its cause is known. Rejected: 3b blind restructure (can hide a product defect, and re-clicking a resumed video toggles it the wrong way). Test-only and probe-only as fixed rules were also rejected.
- Q4 4a: two independent leaves, cheap-parallel and playback-pause-wait, in one issue check-speedups, with no blocked-by. Reason: disjoint files and denominators. Rejected: one leaf (one red blocks both gains) and ordering (no input dependency). Standing dissent (B): a shared `flock` lock should serialize the two leaves' timed series. A rejects it because the pair-start check plus discard also covers merge verifies and needs no shared file.
- Split (autopilot, A): one issue `check-speedups`, two parallel leaves, as Q4.
- Correction 2026-10-25 (A, from leaf review B L3): a real producer/consumer dependency between cheap members ends cheap-parallel with its criteria reported unmet and the finding returned for re-chart; the leaf adds no ordering, alias or second mode. This replaces "gets the smallest explicit ordering" in Q2 2a, since ordering would need surfaces the leaf does not own. C found no such dependency in the members it checked.
