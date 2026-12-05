# cover-rule, slot B blind notes

Evidence for all three questions is a live source read on 2026-12-03 of the files the brief permits. I ran no code. Window results below are worked by hand from `assignRankedWindows`.

## Q1 · Which covering window does each unfixed planned page get?

### Pick

1a, written as one pool rule for every unfixed page.

- A planned page's pool is the candidates that contain the client's rank. A non-planned page's pool is the candidates that do not. An empty pool falls back to all candidates.
- The page takes the least-used opening in its pool. Fixed windows count as uses. Ties break by the existing candidate order.

Reason: this deletes `coverWindow`, `fixedCovers`, `coverTarget` and the three-step `find` chain, and replaces the `usedOpenings` set with a use count. One loop is left. Distinct openings first and even repeats both come from the count, so there is no separate repeat path.

Cost:

- C1. A single planned page at a tail rank gets a different window than today. Example: n=11, rank 10. Today `coverWindow` gives 9-11. The candidate order gives 7-11. This is a longer list and still covers the client, but it is a changed output and the leaf must say so.
- C2. Non-planned pages change only after their pool is used up. Today every further page stacks on the first non-covering candidate. With the count they spread evenly. Before the pool is used up the result is identical, because "least-used, ties by candidate order" equals "first unused".
- If C2 is judged outside #1008, apply the count to planned pages only and leave the non-planned `find` chain. That keeps two selection paths. I do not recommend it.

### Rejected

- 1b. It keeps `coverWindow` as a second source of covering windows beside `candidates`, and every repeat lands on the same window. With 6 planned pages and 4 covering openings, 3 pages print the same list.
- 1c. The index k ignores fixed windows. On a partial re-run (one affected site, a fixed peer already on 4-8) the unfixed page takes candidate 0, which is 4-8 again, while 3-7 is unused.

### Evidence

- E1. `ranked-window.ts` `assignRankedWindows`: `coverTarget` is `group.find(...)`, one page per group. `fixedCovers` blocks the cover for all planned pages. Every other page filters candidates with `!windowContains(candidate, clientRank, n)`. This is the #1008 defect class.
- E2. Candidates run start 1 to `max(1, n-2)`, length `min(5, n-start+1)`. Every rank 1..n is inside at least one candidate (start `min(rank, n-2)`). So with the client in the order, a planned pool is never empty.
- E3. #1008 shape by hand: n=11 gives candidate order by start 7, 8, 9, 6, 5, 4, 3, 2, 1. Covering rank 4 are starts 4, 3, 2, 1 in that order. Three planned pages get 4-8, 3-7, 2-6. The first equals today's cover window, so site-3 is unchanged.
- E4. Covering and non-covering candidates are disjoint sets, so planned and non-planned pages never compete for an opening. Pass order between them does not change the result. One loop in group order is enough.
- E5. Client not in the order: `clientRank` is 0, nothing covers, the planned pool is empty, the fallback gives the same windows as today.

### Pitfalls

- P1. `openingKey` uses up to 4 names. A fixed window with a short length (start 4, length 3) has a different key than the candidate at start 4, so it is not counted as a use. This exists today. Counting uses by `start` removes it, since provider names in one order are unique. Optional for this leaf.
- P2. Header comments in `ranked-window.ts` and `ranked-window.test.ts` say "one planned page covers". They become false. The leaf rewrites them.
- P3. The prose branch in `checkRankedList` and in `page-kind-topn_list.md` stays reachable only for fixed windows that exclude the client, briefs with no window, and a client missing from the order. No text change is needed there.

## Q2 · Do prep and verify keep their own inventory builders?

### Pick

2a. Keep both.

Reason: the defect and the fix are fully inside `assignRankedWindows`. Neither builder changes. The builders differ in more than the fixed-window source. `prepare-briefs.ts` skips a site with no geo or no sitemap file and lets a bad sitemap throw. `verify-network.ts` `rankedInventory` swallows any sitemap load error and `printedWindow` swallows parse errors. A merge has to pick one error policy, which changes behaviour in one caller.

Cost: the site/sitemap loop and the `briefWindow` parser stay duplicated. Signpost 3a would allow a merge as its own leaf.

### Rejected

- 2b. It adds a mode argument (the fixed-window source) to one function, and it carries the error-policy change above into a leaf whose outcome is window coverage.

### Evidence

- E6. `prepare-briefs.ts` inventory: `fixedWindow` is null for affected sites, else `briefWindow ?? writtenWindow`.
- E7. `verify-network.ts` `rankedInventory`: `fixedWindow` is `briefWindowAt ?? (affected ? null : printedWindow)`. `checkPage` and the repair brief both read `briefWindow(...) ?? windows.get(...)`, so the brief prep wrote always wins in verify.
- E8. From E6 and E7: after the fix prep writes covering windows into affected briefs, and verify checks against those briefs. The two builders already agree on every page that has a brief.

### Pitfalls

- P4. A network planned before the fix keeps its excluding windows. Verify treats the stored brief window as fixed and the repair lane reuses it. The pages heal only when prep re-plans those sites. This matches signpost 5a. The leaf should state it so nobody expects verify to move the link.

## Q3 · What proves the leaf?

### Pick

3a, with three added cases and property assertions.

Reason: `prepare-briefs.ts` passes the inventory to the library and writes the result to `link-rank-windows.json` unchanged. A prep run would re-prove code this leaf does not touch. The `planned` flag already works in the field: the #1008 report shows site-3 got its cover.

Cases beyond the four in 3a:

- T1. Partial re-run: a fixed peer on 4-8, one unfixed planned page. It gets a covering window with a different opening (3-7). This is the case that separates 1a from 1c.
- T2. More planned pages than covering openings at a mid rank (rank 4 of 11, 5 planned). All covered, 4 distinct openings, no opening used more than twice.
- T3. A planned page with a fixed window that excludes the client keeps that window (signpost 5a).

Assert properties, not exact window lists, except where one window is the point: every unfixed planned page's window contains the client rank, distinct openings equal min(pages, covering openings), and the most-used and least-used openings differ by at most one.

Cost: no end-to-end proof on a fixture network.

### Rejected

- 3b. It needs a fixture with three rank sites in one city at a mid rank. It adds run time and fixture upkeep to prove a pass-through.

### Evidence

- E9. `ranked-window.test.ts` "distinct openings across pages sharing an order, one covering planned page" expects `covering.length` 1 and 5 distinct openings with three planned pages at rank 1. Under the new rule the three planned pages share start 1. This test is rewritten.
- E10. Same file, "fixed windows are preserved and occupy their openings", second half: expects `top-a` to exclude rank 1 when a fixed peer covers it. Rewritten to expect a cover.
- E11. "a short order repeats openings" still passes: n=4 gives windows start 1, 2, 1, which is 2 distinct for 3 pages.

### Pitfalls

- P5. If C2 is accepted, add one non-planned repeat case so the spread is pinned. If it is not, assert the non-planned windows of the #1008 shape stay 7-11, 8-11, 9-11.

## Questions the fork does not ask

- X1. Does the changed tail-rank window in C1 need a decision? I say accept it. It is the same rule with a longer list.
- X2. Should prep re-plan a non-affected planned page whose fixed window excludes the client? Signpost 5a says no. The leaf should say so in one line (see P4).
- X3. Should uses be counted by `start` in place of `openingKey` (P1)? It removes `openingKey` too. I would take it only if the test helper `opening` stays as the outside check.
