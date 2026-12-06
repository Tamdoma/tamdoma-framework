# speed-set, merged notes (B, C, D), 2026-12-06

Sources: speed-set-B.md, -C.md, -D.md.

## Q1: test-loop leaves, split

- C: (b) plus C2 and B3, so C1, C2, C3, C7 and B3, each blocked by its owner, with C8 deferred.
- B: (b) narrowed to C1, C3 and C7.
- D: (c), none now, re-measured after each owner lands.
- C1 gain is smaller than mapped. The nested `cheap` beats the next-slowest member by 10 s (B, 36 logs) or 13.4 s (D, 49 logs), so about 1 h a week, not 2.5 to 4.5 (C). The owners are shared-workflow-trim-area (`release-drop.test.ts`) and verify-area-collapse (the `package.json` line) (B, C, D). Only the nested case moves to core, and only after collapse (B). The real detached-release run must stay (D).
- C2: typecheck is not the slowest `cheap` member in any of 49 logs (D) and sits under three slower members (B), so there is no wall gain. Candidate code could also write a shared cache (B). C still picks it.
- C3: the lesson's case is already fixed, and a plain browser launch did not reproduce the slowdown (D). Two private-browser tests run 56 to 57 s each with `.rejects` around whole font checks (B). Both: fix only measured sites, time one with only the matcher changed, and add no static ban, because a source-shape pin is what lean-tests deletes (B, D; signposts 4a).
- C7: the add-offer-sitemap flake is already fixed inside emdash-trim-area, not yet landed (B). The deploy-core settle flake was rescued 10 times in 7 days, 3 after deploy-cause-fixes merged. deploy-trim-area restored the case with no fix (B, `report.md:776-785`), although its design marks it R11 to fix (D). deploy-trim-area is in merge now.
- C8: deferred by all. Its files sit in satellite-plan-trim-area, emdash-trim-area, emdash-shared-setup and site-build-trim-area.

## Q2: walk side, converged on (a) with trims (B, C, D)

- Route as evidence, not decisions (D): C4 and B2 to lean-batch-context; B4 to lean-website-blueprint, and B5 too (B: lean-walk-control keeps slots, `forks/advance.md:30`; D: B5 spans both); `run-gates.ts` and `verification-gates.ts` to lean-astro-lane (B: one shared runner, `forks/runs.md:6`). D sends the generic gate-order question to lean-walk-control. B6 is a proposal only (D). lean-walk-control has all forks taken, so routing there needs a pending-step line, not silent intake (C).
- Chart here: C6, render only (B, C). D holds C6 until a local render-only trial proves a critical-path gain. Deploy (`run-network.ts`) stays out, because it is a live lane and reconciles a shared ledger (B, D). Tests keep concurrency 1 (B).
- C5 pools: chart (C), too small at 13.55 timed minutes across nine reviews (B), or hold for a focus and consent check (D).
- D1: drop (B, C) or chart (D, 1 to 3 min a week). D2: drop (all).

## Q3: seats, split

- B: 6 now. Five unblocked trim leaves wait only on seats, and a land holds the repo, so extra seats cannot load a merge verify. Revert if merged leaves a day do not rise, final red passes 24% over 20 merges, or ejected attempts rise.
- C: wait. `max_active` dropped from 7 to 4 on 12-02 (0cf036cc) at load 25.
- D: wait, then trial 4 to 6 against landed leaves, p95 seat wait, reds and tokens per landed leaf.

## Q4: deadline, (b) K2 only (B, D); C (a)

- verify-lane-ledger owns `run-verify-stages.ts` and rewrites member spawning (B). akrogon owns the land process tree, and one deadline there covers every repo (B, D). C wants both, so the hung lane is named.

## Missed

- M1: K1 (land holds block seat checks, 37 h in 8.4 days) is the largest measured item, and no question weighs it (B). It is akrogon's.
- M2: who takes the `cheap` floor left after C1 (B)?
