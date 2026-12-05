# Merged notes: cover-rule

Sources: cover-rule-A.md, cover-rule-B.md, cover-rule-C.md. Tags name the slots whose own notes hold the line.

## Q1 · covering window per unfixed planned page

- 1a least-used covering opening, fixed windows counted as uses, ties by the existing `candidates` order (A,B,C). Deletes `coverWindow`, `fixedCovers`, `coverTarget` (A,B,C). `usedOpenings: Set` becomes a use count (B,C).
- One least-used pick for every unfixed page: planned pages pick from candidates containing the client's rank, non-planned pages from candidates that do not, an empty pool falls back to all candidates (B,C). Identical to today's non-planned result while an unused opening remains, and spreads repeats evenly after (B,C). A kept today's non-planned chain unchanged (A).
- Pass order: unfixed planned pages claim before unfixed non-planned pages (A,C). B holds the two pools disjoint so order does not matter (B), but when no non-covering candidate exists (short order, e.g. n=4 rank 4) a non-planned page falls back to covering candidates and can take the planned page's opening first (C).
- 1b rejected: keeps `coverWindow` as a second window source and stacks every repeat on one window (A,B,C). 1c rejected: index ignores fixed windows, so a partial re-run collides with a fixed peer while an opening is unused (A,B,C).
- Cost: a tail-rank client's first cover changes from the clamped `coverWindow` (n=11 rank 11: 9-11) to the first covering candidate (7-11), a longer list that still covers (A,B,C). Stored windows are fixed, so nothing shipped moves (5a) (A,B,C).

Evidence: better-than-training, `ranked-window.ts` `assignRankedWindows`, `coverWindow`, `openingKey`, read 2026-12-03 (A,B,C). Worked #1008 shape n=11 rank 4: covering candidates 4-8, 3-7, 2-6, 1-5 in candidate order, three planned pages get 4-8, 3-7, 2-6 (A,B,C). Every rank 1..n sits in some candidate, so a client in the order always has a covering pool (B).

Pitfalls:
- Client absent from the order (`clientRank` 0): empty covering pool. Removed by the fallback to the non-covering pool, today's behaviour (A,B,C).
- Short order with no non-covering candidate: removed by planned-first pass order (C, A).
- `openingKey` length differs for a short fixed window (start 4 length 3 vs start 4 length 5), so it is not counted as a use. Pre-existing (B,C). B: optional fix by counting by `start`. C: leave it.
- Header comments in `ranked-window.ts` and `ranked-window.test.ts` say "one planned page covers": rewritten in the same diff (A,B,C).

## Q2 · inventory builders

- 2a keep both (A,B,C). The fix is wholly inside `assignRankedWindows`. The builders differ beyond `fixedWindow`: error policy (prep fails on a bad sitemap, verify skips; verify swallows page parse errors) (B,C), staged `planRoot` resolution in prep (C), and the shared library is pure, with no file I/O (C). 2b rejected: a mode argument plus a change to one caller's error policy, outside #1008 (A,B,C).
- Correction to A and B: verify's assignment is not only an echo of recorded briefs. A planned page with no brief (a pre-change network) is unfixed in verify and gets the new rule's window in its repair brief (C, `verify-network.test.ts` "legacy ranked windows").
- Pitfall: a network planned before the fix keeps excluding windows until prep re-plans those sites (5a). The leaf states it (B).
- C asks: confirm the inventory builders intentionally ignore legacy 0.1.0 `planned_topn_slug` (5a, no migration).

## Q3 · proof and false expectations

- Library cases in `ranked-window.test.ts` (A,B,C): #1008 shape (n=11 rank 4, three planned: all cover, three distinct openings), rank-1 client with several planned pages (all 1-5), fixed peer covering the client (planned still covers, avoids the peer's opening when one is free) (A,B,C), partial re-run separating 1a from 1c (B), more planned pages than covering openings (even repeat) (B,C), planned page with a fixed excluding window keeps it (B). `page()` gains `clientName` so a mid-rank client is testable (C).
- Downstream tests that also pin the defect and go red once the library changes (C, checked by A 2026-12-03): `prepare-briefs.test.ts` "distinct openings, one covering planned window, non-topn briefs carry no window" (`covering.length` 1), "a legacy peer reserves its printed opening without a recorded window" (planned page start > 1), `verify-network.test.ts` "legacy ranked windows" pre-change network test (`site-2/top-b1` expects start 5 length 4). Each is rewritten as a false expectation, and the legacy-peer test keeps its reservation proof with a non-planned or mid-rank page (C).
- 3a (A,B): no new end-to-end proof. 3b (C): add the #1008 shape to the existing `prepare-briefs.test.ts` `runPrep` harness and assert `link-rank-windows.json`, which no test reads today.
- Proof command: `bun test` over the three files (A); `bun run test:satellite-content` (C).

## Open questions

- Should non-planned pages use the same least-used pick (B,C yes; A had kept them unchanged)?
- Does the producer-boundary proof need a new `link-rank-windows.json` assertion, or do the rewritten `prepare-briefs.test.ts` cases (which read the briefs written from the same assignment) cover it?

## Where slots differ

- D1 non-planned pick: unified least-used (B,C) vs unchanged (A).
- D2 pass order: planned first (A,C) vs one loop (B).
- D3 proof: 3a (A,B) vs 3b (C).
- D4 `openingKey` short-window count: fix by `start` (B, optional) vs leave (C).
