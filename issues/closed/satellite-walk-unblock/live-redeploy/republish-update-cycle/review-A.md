# Review A: republish-update-cycle

Base: `96998448691a551a577187c5fa1bb36202e498c9`
Reviewed head: `356e3ea411cc2c89ca310132861641bf471e3797`

## Evidence

- Criterion tests green on head: `check republish-tests: 0 implementation/check-republish-tests-1793516616982-1154190.log` (13 pass), `check redeploy-reconcile-tests: 0 implementation/check-redeploy-reconcile-tests-1793516628998-1154192.log` (24 pass), `check deploy-core-tests: 0 implementation/check-deploy-core-tests-1793516638356-1169838.log` (54 pass).
- `akrogon verify` on `356e3ea41`: green (covers typecheck, schema validation, skills scans).
- Diff inspected in full (8 files): republish.ts rewrite, deploy-core guard, 4 doc edits, 2 test-file updates.

## Judgment per criterion

- C1–C5, C8: implementation matches plan D1–D5 and D7. Entry-state checks run inside the `updateNetworkLedger` mutate (the `already_open` early return on the pre-read is a fast path; the lock recheck covers the race). `REPUBLISH_CYCLE_BUSY` requires a non-open held entry plus other open sites — correct reading of criterion 3, and a closed-cycle ledger falls through to `openUpdateCycle`. Phase-log append is in the same locked write. Refusal order (0.3.0, then non-live, then entry state) preserved.
- C6: the strongest proof uses the real `republishSite` against the control-root ledger (env-bound `TAMDOMA_TEST_SPEC_ROOT`, ledger mirrored in/out) and the real `run-network.ts` child under the offline Wrangler seam; asserts no `LEDGER_STATE_CONTRACT_VIOLATION`, the versions-upload/activate pair, entry `deployed`, and no flat `deploy` call.
- C7: `uploadAttempted` keys on the invocation list both deploy modes populate; `run.pending === null` kept so post-pending halts still hold the dir (report records the refinement of plan D6's wording). `LIVENESS_SETTLE_TIMEOUT` post-deploy rename stays green in deploy-core.test.ts.
- Tests: every changed expectation cites brief/design or real output (`Test-Change` trailers on both test commits); no test mocks the unit under test; new cases were red before product code (recorded in plan.md).
- Docs: SKILL.md, runbook, README, quickref rows now describe the cycle entry and new halt codes; `admin-satellite-help/SKILL.md` has no republish-behavior claim (verified: only the command list entry). No AREA.md in the diff; the `context-loading-coverage.md` row is frontmatter-driven (`no_libraries` unchanged — scripts import code, not declared context libraries).
- D4 digest confirmed against `readRecordedDilutorFits`'s `sha256(stableJsonForHash(proposalSite))` shape; the republish two-key object cannot collide. D5 consumer trace verified: `effectiveIdeas`/`resolveSiteIdeas`/`appendedPages` all produce empty results for an idea-less entry; drip `openCycleId`/`openUpdateCycle` halt `UPDATE_CYCLE_OPEN` on a republish cycle — standing serialization, recorded as limitation.

## Findings

No Fix. No Nit worth recording: the in-lock `already_open` path writes a byte-identical ledger file (harmless no-op, tested); the snapshot read outside the lock can only over-refuse (`REPUBLISH_BASELINE_MISMATCH`) on a mid-republish deploy, fail-safe; `updated_at` bump on republish correctly invalidates any pending drip proposal.

Doc surfaces describing the changed behavior: all four were updated; verified no other page claims republish writes `built` or recovers a missing baseline.

Verdict: ready.
