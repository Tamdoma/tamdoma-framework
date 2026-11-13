# Lesson: tripping a before/after snapshot race needs held entries, not fast churn

Date: 2026-11-13. Leaf: library-tests-wired (plan.synthesis, slot A).

## Case

`page-measure-runtime.test.ts`'s post-mint-throw test compared `page-measure-*` entries under literal `/tmp` before and after a ~900 ms child launch. To reproduce its foreign-churn failure (B's reproduction listed only foreign paths), a single background loop of `mktemp -d` + immediate `rmdir` was run beside the test.

- Single fast loop (`while :; do mktemp -d; rmdir; done`): the test **passed**. Entry lifetime (~µs) almost never overlapped either `readdirSync` instant.
- Six parallel loops with `sleep 0.15` between `mktemp -d` and `rmdir`: the test **failed** on the first run, naming six foreign paths — matching B's original reproduction.

## Mechanism

A create/remove churner races a snapshot only if an entry is alive during one of the two read instants. With sub-millisecond lifetimes the overlap probability per entry is tiny; hundreds of entries can be created between snapshots with none observed. Holding entries alive for ~100 ms+ inside the loop makes the window near-certain to intersect.

## Abstract learning

When a test or proof needs foreign churn to expose a snapshot-style race, give each churned entry a hold time comparable to the window (or run many holders), and verify the reproduction actually fires — a green run under fast churn is silent evidence of nothing. A negative control that never trips may as well not run.
