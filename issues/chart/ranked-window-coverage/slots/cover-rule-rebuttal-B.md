# cover-rule, slot B rebuttal

Code re-checked 2026-12-03. No code run.

## Disagreements

### R1 · Q1 pass-order line and the short-order pitfall overstate the risk

The merged pitfall "Short order with no non-covering candidate: removed by planned-first pass order" names a failure that does not exist.

- Evidence: `ranked-window.ts` `assignRankedWindows`, candidate build. With n=4 and rank 4 the candidates are 1-4 and 2-4, and both contain rank 4. A non-planned page that falls back to all candidates can only take a covering window. The planned page that follows still picks from the covering pool, which is never empty when the client is in the order. It takes the least-used one.
- So pass order changes which covering opening the planned page gets. It never changes whether the planned page covers.
- I withdraw my own line that order "does not matter". C is right that the pools overlap when the non-covering pool is empty, and the windows can differ by order.
- Consequence if the line stands: the leaf treats planned-first as a correctness guard and writes a test for a failure that cannot occur. Planned-first is a preference (planned pages get the first candidate). Record it as that.

### R2 · Q3: the leaf's proof scope is three test files, not one

I accept C's finding and drop my "3a, library only" framing. `write-satellite-content/test/prepare-briefs.test.ts` "distinct openings, one covering planned window, non-topn briefs carry no window" already runs `runPrep` on three rank sites in one order and reads each brief's `ranked_window`. Its rewrite is forced, and once rewritten it is the end-to-end proof.

- Consequence: 3b as "add a new fixture run" is not needed, and 3a as "library test only" leaves two suites red. The merged line should read: library cases plus the three forced rewrites.

## No disagreement

Q1 pick and rejections, the tail-rank cost, the client-absent pitfall, the header comment rewrite, Q2 pick, C's correction on verify (a planned page with no brief is unfixed in verify), the Q3 library case list, `page()` gaining `clientName`.

## Open questions

- Non-planned pages on the same least-used pick: yes. It removes the `find` chain. The result is identical until the non-covering pool is used up.
- New `link-rank-windows.json` assertion: no. `prepare-briefs.ts` writes the briefs and that file from the same `windowAssignments` map. The briefs are what the writer and verify consume, and the rewritten prep test reads them. The file is an inspection copy.

## D1-D4

- D1: unified least-used.
- D2: either. Planned-first is fine as a stated preference, done by ordering the unfixed pages before one loop. Not two selection paths. See R1.
- D3: library cases plus the three forced rewrites. Put the mid-rank #1008 shape in the library test. No new JSON assertion.
- D4: leave it. I drop the optional `start` count. It is pre-existing and outside #1008.

## C's question on `planned_topn_slug`

Both builders set `planned` from `plan.rank_topn_slug` only (`prepare-briefs.ts` inventory, `verify-network.ts` `rankedInventory`). The brief fields elsewhere read `planned_topn_slug` first and fall back to `rank_topn_slug`. So a plan that carries only `planned_topn_slug` has no planned page for window assignment and gets non-covering windows. I cannot tell from the code whether that is intended. Under 5a it stays as is in this leaf. If such plans are still live, it is a separate report.
