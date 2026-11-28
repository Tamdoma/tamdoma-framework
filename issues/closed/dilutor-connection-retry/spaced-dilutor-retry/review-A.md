# Review A: spaced-dilutor-retry

Slot A, check.review, 2026-11-25. Base `044c006479ff482638660a8b9fe87cd0c6edb4ff`, reviewed head `ebd726ffb7cb0c3e73a1acc66e1003254f04a09b`. Blind review; B's review unread.

## Verification evidence

- Criterion proofs green on the reviewed head: `check c12345-dilutor-liveness-unit: 0 implementation/check-c12345-dilutor-liveness-unit-1795645083732-3066956.log` (30 pass, 0 fail); `check c3-run-fixtures: 0 implementation/check-c3-run-fixtures-1795645086145-3067649.log` (12/12 dilutor cases PASS).
- `akrogon verify` green receipt on the reviewed head: setup 0, cheap 0 (`implementation/check-cheap-1795645122173-3070566.log`; `skills:typecheck` passes, so the product file compiles).
- Red-first evidence in plan.md `## Red runs` re-read and consistent with the criteria: C1's base red is exactly the criterion shape (FAILED/dead/2 attempts), the deliberate break (`dilutorRetryable → true`) turns every no-retry assertion red, edit discarded byte-identical.

## Diff reviewed

Four files, exactly the leaf's owned surfaces: `audit-core.ts` (probe), `check-dilutor-liveness.md` (doc), `dilutor-liveness.test.ts`, `run-fixtures.ts`. No `issues/` artifact on the branch, no AREA.md in the diff.

Traced against the brief, design and plan:

1. Retry loop consumes the wait list in order, sleeps only before a retry, breaks on non-retryable; attempts = consumed entries + 1; empty list → 1 attempt. `dilutorRetryable` unchanged. Matches D3.
2. `timeout`/`connection_failure` → `unverified` with reason kept; redirect defects stay dead; statuses unchanged. Matches D4. The UNVERIFIED-first halt precedence for mixed dead+unverified rows is the design's explicit binding decision ("unchanged code gives the new halt"), and the halt details name every uncovered row with both remedies, so no dead URL's remedy is hidden.
3. `error_code` captured on the connection-failure catch only, copied only from the final attempt, absent on timeout rows (T3 asserts the key absent). Matches D5.
4. Default threading `opts?.dilutorRetryWaitsMs ?? DILUTOR_RETRY_WAITS_MS` mirrors the timeout; production callers (render-sites pre-pass, deploy per-site) inherit `[1000, 2000]` as intended. Matches D1/D2.
5. Consumer re-verification on the live tree: no code outside the audit skill reads outcome `dead` or reason `connection_failure` (grep); the pre-pass `LivenessRow` cast reads only `url`/`outcome`/`reason`; the deploy-liveness `liveness_check_attempts` config family is a different system (dev-cf-pages-deploy), not the dilutor probe. The fixture stub answers 200 always, so no fixture audit reaches a retryable kind. `dilutor-liveness-prepass.test.ts` cites only 200/404/challenge routes. Design's consumer claims hold.
6. Docs: the subroutine now states every element of criterion 5 verbatim. The grep for stale claims elsewhere (`one retry`, `50 ms`, timeout/connection-failure-as-dead) over `.claude` and `docs` finds nothing made stale by this diff; `quickref.md`'s halt table names codes not verdict rules; the runbook/README/SKILL.md attest-or-swap lines still read true.
7. Tests: every corrected expectation cites brief criteria 2-3 in the planning trailers; no deletion; red-first and deliberate-break evidence satisfy the bug-fix/new-behavior proof rules; nothing mocks the unit under test (loopback servers are fixtures, the probe runs real); no wall-clock equality anywhere (only the pre-existing deadline form); no skipped or filtered planned test — `--only` is the runner's own filter used for the targeted proof, and the full fixtures/unit runs stay in `checks`.
8. Report: refresh recorded with bases and heads, commands and results with log paths, criteria linkage, verify receipt, limitations. Matches the pass facts.

## Findings

### Nits

- **N1 `error_code` stringification edge.** `fetchDilutorOnce` computes `'code' in fetchError ? String(fetchError.code) : fetchError.name`. `in` traverses the prototype chain, and `DOMException.prototype.code` is a numeric legacy code: a connection failure whose thrown error is a DOMException-family object (or any exotic error with a present-but-undefined `code`) would record `error_code` as a numeric string like `"20"` (or the literal `"undefined"`) instead of the error's name. Concern only: every observed Bun failure kind in the connection-failure branch is a `TypeError` carrying a non-empty string `code` (ECONNRESET/ECONNREFUSED/ENOTFOUND, per the charting readiness proof), and `TimeoutError` returns before this line, so the mislabel has no observed instance and at worst mislabels one evidence field while the row's outcome and halt stay correct. Deferred because it is cosmetic and unobserved. Promoted to a Fix by one real failure kind reaching the connection-failure branch with a DOMException-shaped or code-less error, reproducible on loopback or a recorded remote run.

No other findings. No Fixes.

## Verdict

nits
