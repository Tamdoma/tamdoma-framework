# Brief: slow-lane-reads

## What
Make the reads of the most expensive always-lanes resolvable, top cost first (test:render-satellite, test:variant-review, test:variant-parity, test:playback-probe, test:satellite-content, test:satellite-network, test:audit-satellite-network), so each runs only when a change touches what it reads.

## Why
The 10 slowest lanes are 77-90% of every changed-tests run; 90 lanes resolved repo-wide in the recorded audit; that alone does not separate genuinely global reads from resolver limits (slots/scope-merged.md:6) (B).

## Blocked by
bounded-lane-ownership: consumes the crash-free resolver and reference-check path (test-changed-reads.ts:860) (B,C).

## Done-criteria
1. Each lane this leaf converts is selected by a change touching one of its reads and not selected by a change touching none.
2. For each of the seven named lanes the report either proves conversion by criterion 1 or names the specific source expression or read root that is genuinely repo-wide; a bare repoAll label is not a completion reason (test-changed-reads.ts:352-362) (B,C).
   Operator narrowing, 2026-10-14: criterion 2 covers the six lanes other than test:render-satellite. render-satellite stays always, its reads built from `fileURLToPath` self-dirs the scanner does not resolve; resolving them is a follow-up leaf.
3. The reference check fails when a converted lane's mapping misses a file it reads.
4. The `test_changed` and `cheap` checks pass.
