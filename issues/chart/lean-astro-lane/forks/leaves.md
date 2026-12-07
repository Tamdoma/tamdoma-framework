# Leaves: split, bench shape, order

## Question

1. Split of the taken stops, runs and cleanup work.
   - (a) Seven leaves, grouped by the gate entries each one edits:
     - L1 `astro-lighthouse-out`: stops Q1, with its shadow and Lighthouse text rows.
     - L2 `astro-gate-binding`: runs Q1, Q3 fidelity and prose-stop rule, Q4; the parity box cut; the lexeme and disclaimer cut; cleanup Q2; the shadow rows of these gates.
     - L3 `emdash-gate-runs`: runs Q2 plus the sourced emdash-queries cuts (`ID_ARRAY_FILTER`, `FETCH_IN_LOOP`, `SHARED_LOADER_WITHOUT_HINT`).
     - L4 `gate-classes-table`: the classes 2a table for architecture checks, motion source analysis and the two unsourced emdash-queries rules. It cuts what the table removes and registers each survivor once (runs Q3 first item).
     - L5 `offer-checker-trim`: cleanup Q1.
     - L6 `default-route-list`: cleanup Q3.
     - L7 `astro-dead-parts`: cleanup Q5.
   - (b) Three leaves: astro, emdash, offer checker.
   - (c) One leaf per fork question.
2. Bench fixture for the Destination's `build-verify` bench job, run before and after.
   - (a) Clean fixture only, measuring time and tokens.
   - (b) Clean fixture plus one planted defect per kept protection, both in the bench.
   - (c) Clean fixture in the bench. Planted defects are small deterministic tests in each leaf (scoped-verify L2), with no bench run.
3. Order.
   - Against lean-tests `cut-heavy-astro-deploy` and `cut-heavy-emdash`, which own every test file under `dev-build-astro/` and `dev-build-emdash/` (cut-heavy-astro-deploy/design.md:249). Options: (a) these leaves are blocked by those two; (b) these leaves own the tests of the checks they cut, and the cut-heavy leaves skip those files (this chart's Off route line); (c) parallel, with a path list in each design.
   - Against lean-skill-text's 3a migration on the same skill files. lean-skill-text has no forks taken. Options: these leaves first, or wait.
   - Inside the chart: L3 before L4 (both edit `verify-emdash-queries.ts`); L4 owns survivor registration (runs Q3 depends on the table, B R5); L1 is unblocked.

### Carries

Forks taken: stops, runs, cleanup (2026-12-06). lean-tests forks/scoped-verify.md Taken and corrections (L1, L2, K1 to K3, no seat full verify). lean-tests forks/cut-order.md Taken (heavy-out first). Semi-signposts 3a. Classes 2a.

## Findings

slots/leaves-B.md, leaves-C.md, leaves-D.md. Converged: Q1 (a) plus a bench owner; Q2 (c); these leaves before lean-skill-text; L3 before L4; L1 is not unblocked; order L1 → L2 → L4 on the astro manifest; L6 after L2 and L5 (B F1-F3, C F1-F3, D F2-F3). Differ Q3 against cut-heavy: (b) narrowed (B), (a) (C, D). Wrong facts found:
- `spine.ts` is not kept. cut-heavy-emdash deletes it (cut-heavy-emdash/design.md:251), so `run-gates.ts` keeps one product caller, `dev-build-emdash/subroutines/convert.md:149` (B W1, C, D F5).
- Pitch calls `analyzeAstroSource` (`dev-create-pitch/scripts/verify-pitch-motion-coverage.js:32`). The chart owns only the two gate entries (B W2).
- `lighthouse` has a production caller (`test-audit-satellite-network/scripts/audit-core.ts:386`) and stays installed (C).
- `test:sb-arch-selftests` runs no build. Only `test:sb-arch-source-checks` is over 5 s (C).
- `prune-sitemap-noindex.js` is the only test of `kit/pattern-sitemap-finalizer.cjs:199` (C).
- `version-migration`'s runner belongs to cut-heavy-astro-deploy (C).
- Hook tests of cut checks belong to cut-heavy-hooks-shared (B F12).

## Taken

Taken 2026-12-07 by A, overnight autopilot (operator quote in forks/stops.md Taken).

1. (a) plus L0, eight leaves:
   - L0 `astro-bench-job` adds the `build-verify` job to `.claude/scoreboard/bench.ts` with a clean fixture independent of test-trim deletions. It runs five trials at a pinned base sha before any product leaf merges, and five on the final head with the same input, model and effort (B F7, D F1).
   - L1 to L7 as in Q1 (a), with these ownership moves:
     - The stops Q4 direct cuts (checks 5, 6, 7, the check 14 split, the warn and telemetry lines, the `.render-coverage-report.json` re-read, and its evidence moved to composition) go to L4 (B F6, C F4, D F4).
     - `pre-page-gate.md:65` goes to L4.
     - Motion compare tests go to L4.
     - `--coverage-log` and its prose go to L5.
     - The EmDash launch checks go to L3.
     - The seeded `TODO` fix at `generate-status-pages.mjs:350` goes to L2. So do the small first-paint and parity compare tests, and the direct-default missing-section case (D F6).
2. (c). Clean fixture in the bench. Planted defects are small deterministic tests in each leaf.
3. Order.
   - Against cut-heavy: (a), per area. L1, L2, L4, L5 and L7 are blocked by `cut-heavy-astro-deploy`. L3 is blocked by `cut-heavy-astro-deploy` (for `queries.test.ts` and the emdash-kit tests). `cut-heavy-emdash` is merged. Reason: those contracts are handed and own the tests and runners these leaves touch. `cut-heavy-astro-deploy` starts now (lean-tests stall decision), so the wait is short. A file a cut-heavy leaf deletes owes no replacement here.
   - Against lean-skill-text: these leaves first (it has no map).
   - Inside the chart: L1 → L2 → L4, L3 → L4, L2 and L5 → L6. L0 is unblocked, and its before run comes first.
   - Corrections to Taken: runs Q2 `spine.ts` is not kept. L3 moves `convert.md:149` to the shared executor and keeps no adapter. Stops Q2: the chart edits only the two motion gate entries, and the library stays whole. Stops Q1: the `lighthouse` dependency stays, because `audit-core.ts:386` calls it. Stops Q4: the catcher rule applies only to `test:sb-arch-source-checks`. Cleanup Q5: `prune-sitemap-noindex.js` stays as the only test of the finalizer, and `version-migration`'s runner is cut-heavy-astro-deploy's.
