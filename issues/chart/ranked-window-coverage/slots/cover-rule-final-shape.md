# Proposed final shape: cover-rule (A's pick under Full autopilot, 2026-12-03)

Changes against cover-rule-merged.md are marked [changed].

## Rule (Q1)

In `assignRankedWindows`, per order group:
1. Fixed windows stay and each counts one use of its `openingKey`.
2. `usedOpenings: Set` becomes a use count per `openingKey`. [changed: B,C]
3. Unfixed pages are ordered planned first, then non-planned, each part in group order. This is a preference (planned pages get first pick), not a correctness guard. [changed: B R1, C D2]
4. Every unfixed page takes the least-used opening in its pool, ties by the existing `candidates` order. Planned pool: candidates containing the client's rank. Non-planned pool: candidates not containing it. An empty pool falls back to all candidates. One pick for both kinds. [changed: B,C D1]
5. Deleted: `coverWindow`, `fixedCovers`, `coverTarget`, the three-step `find` chain.
6. `openingKey` unchanged. [B,C D4]
7. Header comments in `ranked-window.ts` and `ranked-window.test.ts` describe the rule above.

Stated cost: a tail-rank client's first cover changes from the clamped window (n=11 rank 11: 9-11) to 7-11. Stored windows are fixed (5a). A network planned before the fix keeps excluding windows until prep re-plans those sites (5a).

## Q2

2a. Both inventory builders stay unchanged. The `planned_topn_slug`-only plan question is recorded only (B: a separate report if such plans are live).

## Proof (Q3) [changed]

- `ranked-window.test.ts`: `page()` gains `clientName`. Cases: #1008 shape (n=11, rank 4, three planned: 4-8, 3-7, 2-6); rank-1 client with several planned pages (all 1-5); fixed peer covering the client (planned pages still cover and avoid the peer's opening while a free one exists); more planned pages than covering openings (use counts differ by at most one); planned page with a fixed excluding window keeps it; client absent from the order (today's non-covering result). Rewritten as false expectations with reasons: "distinct openings across pages sharing an order, one covering planned page" and the fixed-peer half of "fixed windows are preserved and occupy their openings".
- `prepare-briefs.test.ts`: rewrite "distinct openings, one covering planned window, non-topn briefs carry no window" and "a legacy peer reserves its printed opening without a recorded window" as false expectations (the reservation proof kept with a non-planned or mid-rank page). Add one #1008-shape case (11 providers, client rank 4, three rank sites in one city) through the existing `runPrep` harness, asserting every planned brief's `ranked_window` contains rank 4 with distinct openings. This covers prep's `clientName` wiring for a mid-rank client, which every current prep case (client at rank 1) masks. [C]
- No `link-rank-windows.json` assertion: prep writes it and the briefs from the same `windowAssignments` map, and only the briefs are consumed. [A,B; C dissents]
- `verify-network.test.ts` "legacy ranked windows" pre-change network test: `site-2/top-b1` now expects `{start: 1, length: 5}`.
- Proof command: `bun run test:satellite-content` (C). Deliberate break: restoring the single-cover rule turns the #1008-shape cases red.
