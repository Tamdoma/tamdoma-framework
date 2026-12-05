# Fork notes: cover-rule, slot A

## Q1 · covering window per unfixed planned page

- Pick 1a, least-used covering opening, ties by the existing `candidates` order. Reason: one selection rule yields both "unused first" and "repeat evenly when none is left", with no special `coverWindow` path and no `coverTarget`/`fixedCovers` state. Planned pages claim before non-planned pages (as `coverTarget` does today), so covers get first pick of openings. Cost: the first cover for a tail-rank client changes (rank 11 of 11 gets 7-11 from the candidate order instead of `coverWindow`'s 9-11). Stored windows are fixed, so nothing shipped moves (signpost 5a).
- Worked case (#1008 shape, n=11, r=4): `candidates` sort to 7-11, 8-11, 9-11, 6-10, 5-9, 4-8, 3-7, 2-6, 1-5. Covering subset: 4-8, 3-7, 2-6, 1-5. Three planned pages get 4-8, 3-7, 2-6, all distinct openings. Non-planned pages keep today's rule and get 7-11, 8-11, 9-11, ... Rank-1 client: only 1-5 covers, every planned page gets 1-5 (repeat, signpost 2a).
- Rejected 1b: keeps `coverWindow` as a second window source beside `candidates`, stacking a path. Rejected 1c: index arithmetic ignores fixed windows' openings, so it can repeat while an unused opening exists.
- Evidence: better-than-training, ranked-window.ts `assignRankedWindows` (`coverTarget` claims only the first `planned && fixedWindow === null` page; `fixedCovers` suppresses every cover), read 2026-12-03.
- Pitfalls: client absent from the order (`clientRank` 0) has no covering candidate. Removed by covering only when `clientRank >= 1`, otherwise the page takes today's non-covering path. Short orders (n<3): `candidates` already holds start 1, so a cover exists whenever the client is in the order.

## Q2 · inventory builders

- Pick 2a. Prep re-plans affected sites (fixed null), verify reads what prep recorded (brief window fixed on every site). With the new rule verify's assignment still equals the recorded brief windows, so the difference is intentional and harmless. Merging needs a mode argument (a logic-switching flag) and is outside #1008's outcome. Rejected 2b for that reason.
- Evidence: prepare-briefs.ts inventory loop (`affectedSet.has(...) ? null : ...`), verify-network.ts `rankedInventory` and `checkPage` ("The page's own recorded window wins over the run's assignment").
- Pitfall: none found. verify's `checkPage` passes the brief window first, so a recomputed window never overrides a recorded one.

## Q3 · proof

- Pick 3a. The defect lives wholly in `assignRankedWindows`; both callers pass its result through. The cheapest sufficient proof is the library's own bun test. The two tests pinning "one cover" and "fixed peer leaves no cover" are false expectations (signposts L2) and are rewritten with the reason. The file and test header comments that state "one planned page covers" / "at most one client-covering planned window" change with them.
- Rejected 3b: a fixture-network prep run proves wiring that is unchanged; it adds runtime with no new failure caught.
- Proof command: `bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts` (also inside `test:satellite-content` in the merge verify). Deliberate break: restoring the single-cover rule turns the #1008-shape case red.
- Pitfall: the writer instruction (page-kind-topn_list.md) and `checkRankedList` keep the excluding-window prose branch, still needed for stored excluding windows (5a). Nothing to change there.

## Questions the fork does not ask

- None material. Whether non-planned pages should ever take covering windows stays as today (they avoid them); #1008 asks nothing about non-planned pages.
