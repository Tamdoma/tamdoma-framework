# Merged notes: freshness-verdict

Sources: A (fork Findings), [B](freshness-verdict-B.md), [C](freshness-verdict-C.md). Main ff9c9a8ea, 2026-10-21.

## Q1 freshness vs verdict

- 1a hash-only freshness (`fresh | missing | stale`), callers read `result.result` (A,B,C). Both twins drop the early `fail` return and always run own hashes then compared-peer manifests. Cost: two library functions, `ReviewFreshness`, status-report copies (`state-types.ts` union, `data/network-state.schema.json` enum) (C), the library test expecting `failed`, phase doc step 3 wording.
- 1b reorder, keep four members (rejected A,B,C): `fresh` keeps meaning passed-and-current; the next caller wanting currency cannot get it; a partial reorder (below own hashes, above peer check) still hides peer drift (B,C).
- 1c `{ freshness, verdict }` (rejected A,B,C): the verdict half echoes the input every caller already holds.

Callers under 1a:
- `verifyRenderedReview` affected branch: failed-current reads `fresh`, keeps menu-open check, merge already keys on verdict; failed-stale halts `SITE_REVIEW_STALE` (A,B,C).
- `assertReviewedBuilds`: rejects non-pass before freshness; no edit (A,B,C).
- status report: shows Result and Freshness separately; failed-stale shows `fail` / `stale`; no test asserts freshness `failed` (B,C).
- `check-satellite-live-replay.ts` `checkReview`: the one real dependency. Non-`fresh` implicitly rejects a failed-current result today; under 1a it would pass (A,B,C). Add an explicit verdict check (B,C). Name: keep rejection without a new diagnostic (B); a separate name, not `review-hash-mismatch` (C). Replay keeps one fixture per failure name under `.claude/workflow/scripts/fixtures/satellite-live-replay/` (A).

Pitfalls:
- TypeScript misses `Map<string,string>` in resolve-gate, the redeclared union and schema enum, and the `!== 'fresh'` compare in replay; grep the literal and decide replay explicitly (C).
- Missing still outranks verdict; pin with a test (C).
- Failed reviews now pay full tree hashing in the status gather; accepted, not guarded (C).
- Test both twins across pass/fail x own drift x peer drift/missing manifest; build failed-review fixtures with consistently bound hashes (the current fail test uses placeholder own hashes) (B).
- Gate tests prove drift halts before merge and envelope write (B).

## Q2 current-but-failed peer

- 2b keep `PEER_REVIEW_STALE`, detail `peer review failed` (B,C). The code already covers a missing peer, so it means "peer review not usable"; closed design D12 (`issues/closed/satellite-network-simplify/satellite-render/satellite-review/design.md`) is its origin (C).
- 2a new `PEER_REVIEW_FAILED` (rejected B,C): changes the locked halt list; by the same logic missing would need its own code.
- 2c reach merge (rejected B,C): repairs or finding halts for a site outside the open cycle.

Pitfalls:
- Order: freshness before verdict, so a failed-and-stale peer says stale (B,C).
- Under 1a, forgetting the explicit peer verdict check silently becomes 2c; a fixture with a current failed peer halting `PEER_REVIEW_STALE` removes it (B,C).
- Isolate the peer case so an affected review referencing the peer does not halt first (B).

## Open questions

- Q3 (B,C): replay `checkReview` verdict check: own failure name or reuse `review-hash-mismatch`.
- Remedy text for a current failed peer (C); recovery not defined by the lock (B).

## Where slots differ

- Replay failure name: B reuse/no new diagnostic, C new name.

No live or outside call needed (B,C). B ran the records and verifier unit tests: 33 pass at baseline.
