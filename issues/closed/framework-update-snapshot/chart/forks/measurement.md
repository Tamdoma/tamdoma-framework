# Measurement

## Question
Q7 How is the improvement proven, end to end, against a real consumer history?

## Findings
Operator (verbatim 2026-09-21): "the charting needs to include measuring the improvements, e2e testing by copying the previous version of, for example All American Carpet Cleaning's older commit and then redoing the factory-update skill. These types of tests and recursive self improvement, but within the bounds of the task per issue / leaf." fixture-harness.ts clones an older framework revision as a disposable consumer, no real-consumer path, no timing. hyperfine installed. AACC pack 224 MiB, so `git clone --shared`. B research T1 to T7 (slots/research-B.md).

## Taken
Q7: "7a" (2026-09-21). Local harness script taking a consumer path: shared clone at 22c894bc9, synthetic spec tree and ignored files, sha256 inventory outside the write set before and after, baseline old runner timed once, candidate new updater; assert owned tree == release, inventory unchanged, one commit; hyperfine cold, warm, no-op; T6 failure cases; the six 2026-07-28 local edits as the adoption case; committed fixtures synthetic only. Targets: zero prompts, zero model calls, no-op under 2 s, cached replace under 5 s excluding bun install. Loop inside the leaf until targets pass. Foreclosed: consumer data in committed fixtures, worktrees against live repos.

## Findings, final check (2026-09-21)
(B, accepted by A) The historical replay proves adoption, not the transition. Acceptance adds both legacy generations (single-skill runner with one post-merge halt, five-skill chain through its forward) plus the first snapshot and a no-op, run against the candidate release before L2 merges, because release-branch.yml publishes on every main change. Hyperfine replacement samples restore the same scratch snapshot outside the timed command. Legacy-run spec writes are recorded separately from the new updater's unchanged-state assertion.

## Leaf review merge (2026-09-21)
B's leaf review (slots/leaf-review-B.md, H1–H12) accepted in full. One A change on top: hyperfine is not installed on this machine and would have been a human-only prerequisite, so the harness times the updater itself with `performance.now()` around `Bun.spawnSync`, restoring scratch between samples outside the timed span and reporting medians. Baseline is the single-skill runner from framework commit 5234db466; the historical five-skill run at 22c894bc9 is agent-driven and is recorded as an observed interval, not measured (H4).
