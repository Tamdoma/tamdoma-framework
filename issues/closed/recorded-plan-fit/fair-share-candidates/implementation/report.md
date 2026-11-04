# Implementation report: fair-share-candidates

Serial-solo run (all waves single-unit). Implemented by A, no workers.

## Commits

- `94957d943` test(fair-share): red proofs for capacity-matched candidate selection — committed before product code.
- `c40d36a4f` test(fair-share): correct two fixture expectations against real output — T4a count semantics (eligible includes the replace URL, exclusion lands in after_linked) and T3a needed V on four carriers to be over-cap. `Test-Change:` trailers cite real run output.
- `eaa9450f89` feat(fair-share): capacity-matched candidate selection for both dilutor openers.

Base: `0b6eeb6167` (origin/main at fetch; branch sat on it, no rebase moves needed). Committed head: `eaa9450f89`.

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — new exported `selectSwapCandidates` (D1-D4): Dinic max flow `src -> idea(1) -> (site,url)(1) -> url-slot(3-|carriers|) -> sink`, carrier sites edge straight to sink (reuse spends no capacity); pass-2 round-robin extension on an internal working tally; exhausted ideas carry the four per-filter counts. `maySiteTakeUrl` and `DILUTOR_MAX_SITES_PER_URL` imported from `dilutor-contract`.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — builds `SwapCandidateIdea[]` (eligibility intersected per citing page, linked sets), D5 pending-pair skip before selection, halts `PREDEPLOY_NO_CANDIDATES` naming every exhausted site with counts, `admitDilutorUrls` all lists, `recordSwapIdeas` unchanged.
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` — same shape: ideas ordered config-site then first-seen replace-URL, pending skip kept, selector call, `REBALANCE_NO_CANDIDATES` with counts, planned `UpdateIdea`s built from selected lists; `ideasFor` re-checks (pending pair, `REBALANCE_SAME_CANDIDATES`, `uniqueIdeaId`) unchanged on the locked ledger.
- Test files: `dilutor-opener-select.test.ts` (new, 5 selector cases), `predeploy-dilutor-swap.test.ts` (4 new cases, 2 rewrites), `rebalance-dilutors.test.ts` (2 new cases, 2 rewrites) per plan D8.

## Defect found and fixed during implement

`passOneMatching` pick derivation matched the src residual edge (`cap===0`) instead of the saturated edge to a pair node, so every idea reported covered. Fixed by filtering `find` to pair-node targets; d4 then passed. Not a test-behavior change.

## Proofs

- `check select-green-2: 0` (check-select-green-2-1793654624505-599819.log): 5/5 selector tests pass on `eaa9450f89`-era tree (function identical).
- `check predeploy-green-2: 0` (check-predeploy-green-2-1793654640354-612034.log): 10/10, criteria 1, 2, 4, 5 + appends.
- `check rebalance-green-2: 0` (check-rebalance-green-2-1793654687098-669674.log): 12/12, criteria 3, 4 + all prior arms.
- `akrogon verify`: `verify leaf eaa9450f89ef24779ec6143389a6da1c8f0048ec: green` — every `checks` command on a fresh checkout.

## Criterion mapping

- C1 (7 citing sites, cap preserved, carriers unchanged): T1 `criterion 1 (fair share)` — red on main (`PREDEPLOY_NO_CANDIDATES` site-4), green now.
- C2 (greedy-blocked assignment): T2 `criterion 2 (fair share)` — red on main, green now; d1 direct.
- C3 (rebalance fair share + same-site disjoint incl. pending): T3a `criterion 3 (fair share)` (red→green), T3b pending-reserved (red→green), T3c same-site disjoint rewrite (red→green), d3 direct; T-append second-URL append (red→green).
- C4 (exhaustion naming each site with per-filter counts, no write): T4a (red→green, names site-4 AND site-6 with `3/2/1/0` and `2/1/0/0`), T4b count fields on the rebalance empty-set halt (red→green), d4 direct.
- C5 (carrier reuse free): T5 `criterion 5 (fair share)` — green on main and kept green; temporary-edit red recorded at planning (check-carrier-bypass-red). d2 direct.

## Limitations / unverified

- None of the brief's criteria unproven. `REBALANCE_SAME_CANDIDATES` semantics preserved (D6) and still covered by the existing identical-rejected-list test.
- Deterministic tie-break: Dinic with fixed adjacency (idea order, eligible order); exact assignments are asserted where the scenario forces them (d1, d5, T2, T3c); elsewhere criterion-level properties (non-empty, disjoint, cap) are asserted, matching what the brief locks.
- T5 (keep criterion) is green both before and after; its condition-case red was shown at planning by temporary edit per the plan's condition-trace rule.
