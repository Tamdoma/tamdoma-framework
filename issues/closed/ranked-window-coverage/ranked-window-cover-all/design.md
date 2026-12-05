# Design: ranked-window-cover-all

## Binding decisions, verbatim

Copied from the chart `issues/chart/ranked-window-coverage/`. A's picks are A's under the operator's Full autopilot words (2026-12-03), never operator words.

### Signposts (forks/signposts.md, Taken, with the picked options verbatim)

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words. 1a 2a 3a 4a 5a 6a 7a.

- 1a (recommended) Fix the earliest producer so it stops emitting what the page may not say. Add a downstream check only as a deterministic floor over evidence verify already records (#1007). Never add a new model veto layer or a growing list of prompt clauses. Steers: #1004, #1006, #1007, #1008, #1009.
- 2a (recommended) Truth and the client printed inside its ranked list are hard rules. Variety yields: a smaller identity pool, or a repeated window, is accepted. A withdrawn dilutor with no replacement drops out through the existing repair lane and the page ships with one link fewer. Steers: #1003, #1006, #1008.
- 3a (recommended) Keep one implementation where the job and the input shape are the same, and make both callers use it. Keep them apart only where the input shape truly differs (satellite copy-evidence.json vs website markdown). Steers: #1002, #1005, #1007 and every leaf that touches a shared library.
- 5a (recommended) No migration layer. Fixes apply on the next run or rewrite. A fix supersedes the consumer's local edit in function so framework:update can overwrite it. Existing persona ids and shipped windows are not invalidated. Steers: #1002, #1004, #1006, #1008.

Exclusions: 4a, 6a and 7a do not apply to this leaf.

### Cover rule (forks/cover-rule.md, Taken)


A's pick under Full autopilot, 2026-12-03. Not operator words. Signposts 1a, 2a, 3a and 5a and the operator's session instruction ("Simplicity, clarity, elegance. No stacking code on top of code.") decided it.

### Q1: one least-used pick (1a, extended to every page)

In `assignRankedWindows`, per order group:
1. Fixed windows stay and each counts one use of its `openingKey`.
2. The `usedOpenings` set becomes a use count per `openingKey`.
3. Unfixed pages are taken planned first, then non-planned, each in group order. This is a stated preference, not a correctness guard.
4. Every unfixed page takes the least-used opening in its pool, ties by the existing `candidates` order. A planned page's pool is the candidates containing the client's rank. A non-planned page's pool is the candidates not containing it. An empty pool falls back to all candidates.
5. `coverWindow`, `fixedCovers`, `coverTarget` and the three-step `find` chain are deleted.
6. `openingKey` is unchanged.
7. Header comments in `ranked-window.ts` and `ranked-window.test.ts` describe this rule.

Cost, accepted: a tail-rank client's first cover changes (n=11 rank 11: 9-11 becomes 7-11). Stored windows are fixed, so nothing shipped moves (5a). A network planned before the fix keeps its excluding windows until prep re-plans those sites (5a). The checker's prose branch and the writer's excluding-window instruction stay for them.

Rejected: 1b keeps `coverWindow` as a second window source and stacks every repeat on one window. 1c's index ignores fixed windows and collides with a fixed peer while an opening is free. Keeping today's non-planned chain (A's first note) leaves two selection rules in one function (B,C).

### Q2: keep both inventory builders (2a)

The fix sits wholly in the library. The builders differ beyond `fixedWindow`: error policy, prep's staged `planRoot`, and the library stays free of file reads (B,C). 2b rejected: a mode argument plus an error-policy change in one caller, outside #1008. Recorded only: both builders set `planned` from `rank_topn_slug` alone, ignoring a legacy `planned_topn_slug`-only plan (C asked, B: a separate report if such plans are live).

### Q3: proof

- `ranked-window.test.ts`: `page()` gains `clientName`. Cases: #1008 shape (n=11, rank 4, three planned pages: 4-8, 3-7, 2-6); a rank-1 client with several planned pages (all 1-5); a fixed peer covering the client (planned pages still cover, avoiding the peer's opening while a free one exists); more planned pages than covering openings (use counts differ by at most one); a planned page with a fixed excluding window keeps it; a client absent from the order (no window covers, every page gets a valid window, openings distinct). Rewritten as false expectations with their reason: "distinct openings across pages sharing an order, one covering planned page" and the fixed-peer half of "fixed windows are preserved and occupy their openings".
- `prepare-briefs.test.ts`: the two named tests, "distinct openings, one covering planned window, non-topn briefs carry no window" and "a legacy peer reserves its printed opening without a recorded window", rewritten as false expectations, (A,B,C) the legacy-peer reservation proof kept with a non-planned or mid-rank page. One added #1008-shape case through `runPrep` (11 providers, client rank 4, three rank sites in one city) asserting every planned brief's `ranked_window` contains rank 4 with distinct openings.
- `verify-network.test.ts` pre-change network test: `site-2/top-b1` expects `{start: 1, length: 5}` in its repair brief and `start 1`, `length 5` in its mismatch finding, with the comment above rewritten.
- No `link-rank-windows.json` assertion. Prep writes it and the briefs from the same assignment map, and only the briefs are consumed (A,B). Standing dissent (C): the file is the one #1008's reproduction names, and no test reads it.
- Proof command: `bun run test:satellite-content`. Deliberate break: restoring the single-cover rule turns the #1008-shape cases red.

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md.

Interpretation: this is a bug fix in a pure library, so the cheapest sufficient proof is the existing bun tests at the library boundary plus one case through the existing `runPrep` harness in `prepare-briefs.test.ts` (criterion 1), which covers prep's `clientName` wiring for a mid-rank client that every current prep case (client at rank 1) masks. Criterion 1 shows red on the base and green after. Proof command for every criterion: `bun run test:satellite-content` (it runs all four owned test files; it sits in the merge verify, not in `checks`). (A,B,C) No end-to-end browser run, no live or paid run, no new machinery: `makeRepo`, `writeDossier(repo, order)`, `writeRankLinkPlan` and `runPrep` already exist. The rewritten tests are false expectations under the standing line on deleting outdated expectations, each with its reason in the diff. Expected windows in tests come from the worked cases in the fork, not from a copy of the candidate list.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/ranked-window.ts`: `assignRankedWindows`, `coverWindow` (deleted), header comment. `checkRankedList`, `printedRankedWindow`, `openingKey`, `windowContains` and `printedLength` are unchanged.
- `.claude/skills/_shared/libraries/ranked-window.test.ts`: `page()` gains an optional `clientName`; the cases listed under Q3.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` `describe('ranked window assignment')`: the describe's header comment, the rewrites of "distinct openings, one covering planned window, non-topn briefs carry no window" and "a legacy peer reserves its printed opening without a recorded window", one added #1008-shape case. (A,B,C)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` "a pre-change network is checked against the network-wide assignment and its repair briefs carry windows": the `site-2/top-b1` window and finding-text expectations and the comment above them.

Interfaces: `assignRankedWindows(pages: RankedPageInventory[]): Map<string, RankedWindow>` and `RankedPageInventory` keep their signatures.

Changed state and its consumers:
- Assigned windows for unfixed planned pages now always contain the client's rank when the client is in the order. Consumers: `prepare-briefs.ts` writes them into each brief's `ranked_window` and `link-rank-windows.json`; `verify-network.ts` `main` passes them to `checkPage`, which prefers a brief's recorded window, and to repair-brief synthesis for brief-less pages; `assemble-page.ts` and the writer instruction `write-satellite-content/subroutines/targeted/page-kind-topn_list.md` read `ranked_window` and already handle a covering window (client link in its own item). Their excluding-window prose branch stays for stored windows (5a) and is not changed.
- Non-planned windows can change: extra planned pages no longer consume non-covering openings, and repeats spread instead of stacking once the non-covering pool is used up. Consumers as above. Open for the plan: confirm no other test pins non-planned overflow; B and C found none.

Exclusions: the inventory builders in `prepare-briefs.ts` and `verify-network.ts` are not changed (Q2). No `link-rank-windows.json` assertion (Q3). Legacy `planned_topn_slug`-only plans stay as they are. No change to `openingKey`. No claim about framework:update overwriting the consumer's local edit.
