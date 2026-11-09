# Review A — swap-candidate-reshare

Base: `da9092d74c` · Reviewed head: `07588e4bf8` · Verdict: **nits**

## Evidence

- `akrogon verify` receipt on `07588e4bf8`: green (fresh checkout, all `checks` commands).
- `check final-tests: 0` — 57/0 across `predeploy-dilutor-swap.test.ts`, `rebalance-dilutors.test.ts`, `dilutor-opener-select.test.ts` on the reviewed head (`implementation/check-final-tests-1794152549310-1443518.log`).
- `Test-Change:` trailers: every commit touching a test path carries one (`0e4f2dd662`, `2ad2e39258`, `32cd8d0152`, `0910bcc327`), each citing the plan, a worker mismatch, or the real landed output — within the cited-source rule.

## Plan/criterion conformance

- D1–D10 implemented: mutable probe via `resolveDilutorEntry` on the withdrawal-subtracted list; `omit`-rebuilt tally in `projectedDilutorTally`; fixed-only `pendingBySite`; `coveringIds` in `coveredCitingSlugs`; `blocked_by=` via `singleBlockers` freed-reservation rerun; rewrites inside `recordSwapIdeas`' locked write with `repeatsRejectedCandidates` parity and equal-list skip; `written`/`reshared` receipt; pre-write exhaustion halt. The design's open question (early-return sufficiency) was answered in plan.md by the list-compare gate — the diff honors it.
- C1–C6 all map to green tests on the head (disjoint/cap/nonempty, move-to-remaining, fixed-keeps-list + `blocked_by` naming, cross-site give-up, byte-identical no-op + untouched choice bytes, completed/closed untouched + `REBALANCE_SAME_CANDIDATES` rewrite refusal).
- Only-last-cycle-open invariant holds (`openUpdateCycle` halts otherwise), so the all-cycles collector and last-cycle writer can't diverge.
- Runbook carries the re-share sentence; `predeploy` paragraph is doc-consistent (its paragraph already describes pending rewrites without listing re-share — see N1). No AREA.md in the diff. Docs otherwise unchanged.

## Fixes

None.

## Nits

- N1 — `rebalance`'s hand-rolled early-return JSON gained `reshared`/`written` keys while `predeploy`'s identical early return did not; receipt shapes differ between the two openers on the no-op path. Deferred: no consumer reads those keys on the early path and both returns already report `ideas: []`. Promotion evidence: a consumer script or test that parses the early-return receipt.
- N2 — `singleBlockers`/`collectPendingSwapIdeas` comments say mutable pendings "never appear"/defer non-stored edges for "uncovered" ideas, but stage-2 pool edges are added for every held mutable (reroute applies to all). Wording overstates; behavior is tested and correct. Promotion: a test pinning stored-first displacement.
- N3 — a mutable pending whose recorded `slugs` lack an eligibility row gets silent `eligible: []` → `PREDEPLOY_NO_CANDIDATES`, while a new idea in the same position halts `PREDEPLOY_FIT_PAGE_MISSING`. Same halt class, different code; promotion: a fixture where that divergence misleads an operator.

## Operator actions

None. No grants used this pass.

## Unresolved questions

None.
