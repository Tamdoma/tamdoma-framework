# Review A: fair-share-candidates

Base `0b6eeb6167` (origin/main), reviewed head `eaa9450f89`. Three commits: red proofs (`94957d943`), two fixture corrections (`c40d36a4f`), product change (`eaa9450f89`).

## Evidence

- `akrogon verify` on `eaa9450f89`: `verify leaf eaa9450f89ef24779ec6143389a6da1c8f0048ec: green` (implement-phase run; tree unchanged since).
- `check select-green-2: 0` — check-select-green-2-1793654624505-599819.log (5/5).
- `check predeploy-green-2: 0` — check-predeploy-green-2-1793654640354-612034.log (10/10).
- `check rebalance-green-2: 0` — check-rebalance-green-2-1793654687098-669674.log (12/12).

## Judgment

- Plan conformance: `selectSwapCandidates` lives in `dilutor-opener.ts` (D1), is deterministic Dinic with fixed adjacency (D2/D3), pass-2 round-robin reserves every offer on a working tally (K7), callers admit all lists before `recordSwapIdeas` (D6), pending pairs skipped by both mains (D5), pending candidates excluded from same-site pools (D5). Exhaustion lists every uncovered idea in config order with the four counts (K8). Halts before any write; tests assert ledger byte-identical.
- Defect review of `passOneMatching`: (site,url) pair cap 1 gives per-site disjointness; carrier bypass correct via `maySiteTakeUrl`-equivalent carrier check; pick derivation filters to saturated pair-node edges (post-repair; verified by d4 covering exactly the uncovered idea). `picks.size === ideas.length` gate keeps `lists` empty on halt — both callers halt before reading `lists`, so no partial state is observable.
- Done-criteria: C1–C4 red→green mapped in report; C5 keep-criterion green with planning-phase conditional red; all still green on head.
- Tests vs criteria: each criterion has a real-boundary test (CLI in-process) that catches its failure; d1–d5 unit tests cover the shared selector directly. T3c rewrite asserts first-element picks and pairwise disjointness; T-append exercises the recorded Q2 remedy path.
- `Test-Change:` trailers: 4 across the two test commits, one per changed test file, sources cited.
- AREA.md: none in the diff.
- Docs: no documented behavior changed. The runbook's `PREDEPLOY_NO_CANDIDATES`/`REBALANCE_NO_CANDIDATES` entries describe "site had no eligible replacement" — still accurate; the richer detail line stays under the same code. `dilutor-choice.md` covers body-time choice, untouched. SKILL.md descriptions unchanged.
- LESSONS.md: untouched.
- Report matches the shipped diff; the pick-derivation defect found mid-implement is recorded.

## Nits

- N1: `eligible_on_citing_pages` counts the raw eligibility intersection, which always includes the URL being replaced (its exclusion lands in `after_linked`). An operator triaging a halt could read stage-1 as "N choosable URLs" when one of them is the URL being replaced. Deferred: the semantics are consistent across both mains, asserted in tests, and the field name describes the stage (eligible per the surface), not choosability. Promote to Fix if a real halt shows the count misleading triage.
- N2: `SwapCandidateResult.lists` is populated only when every idea is covered; on partial exhaustion it is empty even for covered ideas. Both callers halt before reading `lists`, so unreachable today. The doc comment says "for every idea the run could cover" which is accurate but invites a future caller to use it mid-halt. Promote to Fix if a caller ever consumes `lists` without checking `exhausted` first.

## Verdict

nits — requesting merge.
