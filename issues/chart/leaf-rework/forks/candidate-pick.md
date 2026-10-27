# Which rework candidates to chart

## Question

Q1: Chart I1 (documentation-only criteria proven by direct review at plan time, akrogon plan-issue)? 1a chart; 1b drop.

Q2: Chart I2 (B finishes missing cases, captures and recordings on an existing runner in check.repair)? 2a chart now; 2b hold for the reviewer-repair revisit on 2026-10-28.

Q3: Chart I3 (one total dollar and attempt grant for a leaf's paid live proof)? 3a chart; 3b keep off route.

### Carries

- Merged map: slots/map-merged.md. Rebuttals: slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.
- Lock akrogon `issues/chart/reviewer-repair/forks/repair-authority.md` Revised 2026-10-14: test expectation corrections, locked brief/design changes and new live actions go to A; revisit 2026-10-28.
- Lock akrogon `issues/chart/paid-proof-bounds/forks/bound-unit.md`: session counting off route, operator 2026-10-19 "I don't want to overcomplicate the system".
- Chart preflight in chart-issues `assets/shapes.md` already refuses guessed wall/CPU caps (withdraws I4).

## Findings

A, 2026-10-26, framework `issues/log.jsonl` since 2026-10-21: 98 merged leaves, median 35.6 min from first logged step to merged, 174.7 h total. 68 handoffs back to A (check.repair→check.fix until next merge), median 7.0 min, p90 64.9 min, 34.9 h total (20% of leaf time, idle waits included). This is the ceiling for every handoff candidate together.

Post-fix handoffs (since 2026-10-24T22), read from each `review-B.md` `Handed to A`:

| Leaf | Reason | Removed by |
|---|---|---|
| verify-dedup-guard | prose-keyword test | I1 |
| call-phase-checkpoint | prose test | I1 |
| controlled-probe-visibility | prose test | I1 |
| verify-lanes-rebalance | expectation correction + missing capture | none (expectation stays with A) |
| playback-pause-wait | expectation correction + missing failure recording | none (expectation stays with A) |

- I1 removes 3 of 5 recent handoffs, about 1 to 2 min of A time each plus B's re-check. B counted verify-dedup-guard as pre-cutoff; its handoff is 2026-10-24T22:47Z.
- I2: 10 of 29 handoffs since 10-23 (B), 0 of 5 post-fix. B and C both rank it top 2.
- I3: 17 of 78 failed stops, all homepage-chain-recording (B, C withdrew its 40). The stops include real defects found in paid runs (wrong palette shape, stale seeds, doubled paths), which a ceiling does not remove.
- Withdrawn by their own slot after rebuttal: I4, I5, I7 (C). I6 demoted, no current pool (C).
- Merge bounces: 0 of 13 post-fix, but the window is 23 hours (C).

## Taken
Operator 2026-10-26: "let's do nothing then. It was worth trying." Taken after A recommended close: none of I1, I2, I3 charted. Reason: the whole send-back pool is about 20% of leaf time and these cut a small part, below the 20-50% bar.
