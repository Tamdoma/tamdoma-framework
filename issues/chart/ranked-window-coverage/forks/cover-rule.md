# Cover rule for rank-placement pages

## Question

Source: Tamdoma/tamdoma-framework#1008. Surface: `.claude/skills/_shared/libraries/ranked-window.ts` `assignRankedWindows`, called from `write-satellite-content/scripts/prepare-briefs.ts` (inventory near `assignRankedWindows(inventory)`) and `write-satellite-content/scripts/verify-network.ts` (`rankedInventory`). Pinned by `.claude/skills/_shared/libraries/ranked-window.test.ts`.

The map already agreed on the direction: drop the single `coverTarget` and the `fixedCovers` gate, give every unfixed planned page a covering window, unused opening first and a repeat when none is left, and keep fixed (stored) windows and the checker's prose branch for them. This fork settles the exact rule and the proof.

### Q1 · Which covering window does each unfixed planned page get?

- 1a Least-used covering opening: among the existing `candidates` that contain the client's rank, take the one whose opening run has been used the fewest times so far (fixed windows count), ties broken by the existing candidate order. Distinct openings first and even repeats come from one rule.
- 1b First unused covering opening, else the old `coverWindow(rank)` every time.
- 1c Cycle: the k-th unfixed planned page takes covering candidate k mod m.

### Q2 · Do prep and verify keep their own inventory builders?

Prep sets `fixedWindow` to null for affected sites (it re-plans them). Verify takes a brief's recorded window as fixed on every site (it checks against what prep wrote), else the printed window on non-affected sites.

- 2a Keep both. The jobs differ, and the difference is what makes verify's result equal prep's recorded windows. Merging is outside #1008's outcome.
- 2b Merge into one shared builder that takes the fixed-window source as an argument.

### Q3 · What proves the leaf, and what happens to the tests that pin the defect?

- 3a Own test at the library boundary: rewrite "one covering planned page" and "A fixed peer covering the client leaves no cover for planned pages" in `ranked-window.test.ts` as false expectations with their reason, and pin the whole-set rule: the #1008 shape (order of 11, client rank 4, three planned pages: three covering windows, three distinct openings), a rank-1 client with several planned pages (all covered, repeat accepted), a fixed peer covering the client (planned pages still covered), and non-planned pages unchanged.
- 3b 3a plus a prepare-briefs run on the satellite fixture network showing `link-rank-windows.json` covers every planned page.

### Carries

- Signposts (taken by A under Full autopilot, original `issues/chart/walk-exits/forks/signposts.md`): 1a fix the earliest producer; 2a the client printed inside its ranked list is a hard rule and a repeated window is accepted; 3a one implementation where job and input shape are the same; 5a no migration layer, fixes apply on the next run or rewrite, shipped windows are not invalidated and the consumer's local edit is superseded in function.
- Map (`issues/chart/walk-exits/slots/map-merged.md`, `## Designs where slots agree`): the #1008 line quoted above (A,B,C).
- Carried from walk-exits CHART.md `## Map`: #1008 makes no claim about framework:update overwriting the consumer's local edit without a run (B, R6).
- Operator instruction, session-wide, 2026-12-03: "Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."

## Findings

Blind notes: slots/cover-rule-A.md, cover-rule-B.md, cover-rule-C.md. Merged: slots/cover-rule-merged.md. Rebuttals: cover-rule-rebuttal-B.md, cover-rule-rebuttal-C.md. Final shape: slots/cover-rule-final-shape.md, checked in cover-rule-final-check-B.md (two findings, adopted below) and cover-rule-final-check-C.md (no defect).

- Research, better-than-training: `.claude/skills/_shared/libraries/ranked-window.ts` `assignRankedWindows`, read 2026-12-03 (A,B,C). `coverTarget` covers only the first unfixed planned page of an order group, and `fixedCovers` suppresses every cover once a fixed window holds the client. This is the #1008 defect class. Every rank 1..n sits inside some candidate, so a client in the order always has a covering pool (B).
- Worked cases, checked by hand (B,C) and by A's scratch simulation (discarded): #1008 shape n=11 rank 4 with three planned pages gives 4-8, 3-7, 2-6. A rank-1 client gives 1-5 to every planned page. A fixed peer on 4-8 sends the next planned page to 3-7. Six planned pages at rank 4 give 4-8, 3-7, 2-6, 1-5, 4-8, 3-7. A rank-11-of-11 client gets 7-11 (today 9-11).
- Downstream tests pinning the defect (C, checked by A): `prepare-briefs.test.ts` "distinct openings, one covering planned window, non-topn briefs carry no window" and "a legacy peer reserves its printed opening without a recorded window", plus `verify-network.test.ts` "a pre-change network is checked against the network-wide assignment and its repair briefs carry windows" (window and finding-text assertions for `site-2/top-b1`, B F2).
- Every current prep test puts the client at rank 1, so the library's `?? order[0]` fallback would mask a prep `clientName` wiring bug for a mid-rank client (C).
- Verify is not only an echo of recorded briefs. A planned page with no brief (pre-change network) is unfixed in verify and its repair brief takes the new rule's window (C).
- Pass order: with an empty non-covering pool (short order) a non-planned page can take a covering opening before a planned page. Planned-first decides which opening the planned page gets, never whether it covers (B R1, C).
- Client absent from the order: planned-first swaps windows against today when a non-planned page precedes a planned one, so that case asserts properties, not equality with today (B F1).
- Charting proof 2026-12-03, free, mid-rank prep (B L4): a temporary copy of `prepare-briefs.test.ts` with one added case (11 providers, Client Co at rank 4, three rank sites in one city) run with `bun test -t "CHART PROBE"` at main 8db219ee4b, bun 1.4.5, local checkout, no outside call. Result: prep ran ok, briefs carry `client_name` Client Co and windows 4-8, 7-11, 8-11, reproducing #1008. Cleanup: copy deleted, `git status` clean under `.claude/`. Limits: proves prep wiring for a client off rank 1 and the defect on the base, not the new rule.
- Charting proof 2026-12-03, free: `bun run test:satellite-content` at framework main 8db219ee4b, bun 1.4.5, identity: local operator checkout, no outside call. Result: 995 pass, 0 fail, 42 files, 32.8 s. Cleanup: none needed (temp dirs only). Limits: proves the suite and the `runPrep` harness are green on main today. It does not prove the new rule.

## Taken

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
- `prepare-briefs.test.ts`: the two named tests rewritten as false expectations, the legacy-peer reservation proof kept with a non-planned or mid-rank page. One added #1008-shape case through `runPrep` (11 providers, client rank 4, three rank sites in one city) asserting every planned brief's `ranked_window` contains rank 4 with distinct openings.
- `verify-network.test.ts` pre-change network test: `site-2/top-b1` expects `{start: 1, length: 5}` in its repair brief and `start 1`, `length 5` in its mismatch finding, with the comment above rewritten.
- No `link-rank-windows.json` assertion. Prep writes it and the briefs from the same assignment map, and only the briefs are consumed (A,B). Standing dissent (C): the file is the one #1008's reproduction names, and no test reads it.
- Proof command: `bun run test:satellite-content`. Deliberate break: restoring the single-cover rule turns the #1008-shape cases red.
