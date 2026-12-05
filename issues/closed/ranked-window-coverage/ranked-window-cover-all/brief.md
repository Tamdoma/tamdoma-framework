# Brief: ranked-window-cover-all

## What

`assignRankedWindows` in `.claude/skills/_shared/libraries/ranked-window.ts` gives every unfixed rank-placement (planned) page in an order group a window that contains the client's rank. It picks the least-used opening among covering candidates, so distinct openings come first and repeats spread evenly when none is left. Non-planned pages use the same least-used pick over non-covering candidates. Fixed (stored) windows stay and count as used openings. `coverWindow`, `fixedCovers`, `coverTarget` and the three-step `find` chain are removed. The tests that pin the single-cover rule are rewritten as false expectations.

## Why

#1008: on network `maintenancebar-seattle-wa-2026-12`, three review sites had rank placement in one Seattle order with the client at rank 4 of 11. Only the first planned page got a covering window, so on the other two the branded client link fell into the ranking-method paragraph. `coverTarget` covers one planned page per order group, and `fixedCovers` suppresses every cover once a stored window holds the client. The consumer's local patch to `ranked-window.ts` blocks framework:update. This fix supersedes it in function (signpost 5a).

## Done-criteria

1. For an order of 11 providers with the client at rank 4 and three unfixed planned pages in one group, the three assigned windows each contain rank 4 and have three distinct openings (4-8, 3-7, 2-6). Run through content prep (`prepare-briefs.ts`, three rank sites in one city), each planned brief's `ranked_window` contains rank 4 and the three openings are distinct. (A,B,C) This is the bug fix: it fails on the base (charting run: 4-8, 7-11, 8-11) and passes after.
2. With more unfixed planned pages than covering openings, every planned page's window contains the client's rank, and the use counts of the covering openings differ by at most one. A rank-1 client gives every planned page the one start-1 window (1-5 for an order of 5 or more). (A,B)
3. A fixed window that already contains the client no longer blocks covers: an unfixed planned page in that group still gets a covering window, and while a covering opening the fixed window does not use is free, it takes that one (in an order of 11, fixed peer on 4-8 at rank 4: the planned page gets 3-7). (A,B)
4. Fixed windows are returned unchanged, including a planned page's fixed window that excludes the client. Non-planned pages never take a covering window while a non-covering candidate exists, and take distinct openings while unused ones remain. When the client is absent from the order, every page still gets a valid window, none covers, and openings stay distinct while candidates last.
5. In content verification (`verify-network.ts`) of a network planned before the fix, a planned page with no brief is checked against a covering window: with the client at rank 1 of 8, a second planned page sharing the order gets `{start: 1, length: 5}` in its synthesized repair brief and in its `ranked_list_window_mismatch` finding. (A,B,C)
