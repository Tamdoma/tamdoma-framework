# framework-speed-wins, merged map (A, B, C, D), 2026-12-06

Sources: map-B.md, map-C.md, map-D.md, plus A's own pass (30 days to 2026-12-06 over `issues/log.jsonl`, `merge-attempts.jsonl`, `timings.jsonl`).

## Where the time goes

- S1 Implement is the largest active phase: 98 to 128 leaf-hours a week (C, D). Seat checks run inside it: C counts 30 h a week of ad hoc checks, and B counts 20.7 h of seat checks plus 24.4 h waiting in 8.4 days.
- S2 Waiting for a seat: 44 of 105 leaves waited for capacity, median 126 min, 186 h in 8.4 days, pause included (B). The cap is `max_active: 4`.
- S3 Review and repair rounds: 60 to 63% of leaves take one or more rounds, 62 to 107 h a week (A, B, C). B sampled 40 `review-B.md` files: 56% of findings are product defects, 39% test gaps, 3% records. The rounds catch real defects.
- S4 Merge: 39% of merge verifies are red in 30 days (A). 54% are red on the first run in the last 8.4 days, and the rerun rescues 46 of 73 (B). Median verify went from 6.5 to 13.5 min (B). One verify minute costs about 4.5 leaf-hours a week, because seat checks wait behind a land (B). One 11 h 49 m attempt was a hang, not test time (D; B's 282 min `test:satellite-network` hang on 12-06).
- S5 Client walks: batch phases stop at the 5-worker cap (B). Workers spend 28 to 31% of wall time reading handoff and inputs (C). Serial capture, gate and satellite loops (C). The orchestrator ran at a median 190k tokens a request with 47 compactions in one walk (B).

## Candidates

### Test loop (L): framework repo, small, measured

- C1: `test:stop-census` (`release-drop.test.ts:86`) runs `framework:verify:cheap` again inside `cheap`. It takes 50.9 s of `cheap`'s 40 to 51 s wall, on every seat check and merge. Saves 2.5 to 4.5 h a week (C). D found it the slowest `cheap` member in 49 of 49 logs.
- C2: an incremental `tsc` cache shared across worktrees cuts `hooks:typecheck` from 15.8 to 3.6 s and `skills:typecheck` from 9.4 to 2.6 s, benchmarked with a planted error caught. Saves 1.5 to 2.5 h a week (C).
- C3: remove `expect(<heavy promise>).rejects` from heavy test files, with a static ban in `cheap`. This retires LESSONS.md:14 (105 to 128 s down to 0.9 s, proven). 72 test files use `.rejects`. C names 32 heavy ones, for example `chain-capture-private-browser.test.ts` at 105.6 s solo. Saves 3.5 to 6.5 h a week (C).
- C7: fix the top two merge flakes: the `deploy-core.test.ts` service-worker settle (25% of rescues in 7 days) and `add-offer-sitemap.test.ts` (6 rescues, 4 final reds). Saves 2.5 to 4 h a week (C).
- C8: speed up three slow kept tests: `network-plan.test.ts` replan c10 (101 to about 14 s), the `emdash-kit/local-dev*.test.ts` sleeps and 11 `astro dev` starts (245 s), and the `lighthouse-floor.test.ts` NO_FCP wait (C).
- B3: a verify deadline in `run-verify-stages.ts`, so a lane that outlives a bound (45 min, 2.5 times the slowest honest run) exits red naming the lane. About 3.5 h a week on average (B).

### Walk side (W)

- C4: inline the handoff and declared reads in `context-build.ts` for the 7 batch skills. Saves 12 to 22 min a walk and 15 to 30% of tokens (C).
- B2: batch width from 5 to 10. Saves 25 to 35 min a large walk (B).
- B4: ask the deployment questions early, after `project-init`. Removes one mid-walk operator stop (B).
- B5: declared overlaps (`seo-planning` with wireframing, `analytics-config` with composition maps), 3.5 and 2.3 min a walk (B).
- B6: a fresh orchestrator session at stage boundaries cuts input tokens by about two thirds. No wall time is proven (B).
- C5: page and variant pools in capture, and async read-only gates (`site-capture.ts`, `review-variants.mjs`, `verification-gates.ts`, `run-gates.ts`). L plus W (C).
- C6: bounded per-site concurrency in satellite render, review prep and deploy (C).
- D1: retry only the read-only DNS readiness check in Workers go-live, 1 to 3 min a week (D).
- D2: an ingest summary for technical-SEO triage, 1 to 2 min a week (D).

### Capacity

- B1: `max_active` from 4 to 6, trialled with a two-day guard (revert if timeouts or per-seat `wait_ms` rise) (B). C and K1 say land holds block seat checks, which is akrogon's.

## Owners already in place (A's check)

- lean-batch-context (handed, map pending) owns batch context and width: C4, B2.
- lean-walk-control (Destination: one advance command, phase order) owns phase order and overlaps: B5, B6. C rejects phase parallelism for the same reason.
- lean-website-blueprint (handed, map pending) owns the website blueprint's questions: B4.
- lean-astro-lane (runs and stops forks) owns "each kept gate runs once per walk at the real build boundary": the `run-gates.ts` part of C5.
- lean-tests trim leaves own the test files that C3, C7 and C8 edit: deploy-trim-area, emdash-trim-area, satellite-plan-trim-area, shared-workflow-trim-area and others.

## For the akrogon door (B, C, D)

- K1: land holds block seat checks (18 to 37 h a week). Use CPU weights, or admit `cheap` and `setup` beside a land (B, C).
- K2: a deadline on every land check, recorded as red with cause timeout (B).
- K3: skip the second verify when main moved only under `issues/` or `learnings/` (B).
- K4: merge batching: 0 of 794 attempts since 11-01 batched more than one leaf (C).
- K5: separate idle elapsed time from verify process time in slow-merge reports (D).

## Rejected (with reasons in the map files)

Review paperwork as the round driver (3% of findings); the changed-tests selector (deleted 10-14, slower); early abort of a red verify; verify during review; dropping `--isolate`; an inject-context cache; parallel walk phases; faster `setup`; fewer PageSpeed samples; largest batch first; and anything lean-tests, V2 or V3 owns.
