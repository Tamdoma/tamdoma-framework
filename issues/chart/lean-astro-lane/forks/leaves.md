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

## Taken
