# Implementation report: spaced-dilutor-retry

Slot A, implement, 2026-11-25. Base `044c006479ff482638660a8b9fe87cd0c6edb4ff`, head `ebd726ffb7cb0c3e73a1acc66e1003254f04a09b`.

## Refresh

- Opening refresh: prior base `8b090776f7`, new base `044c006479`; prior head `7120ea5ee1`, new head `a178771431` (test commit rebased clean, no conflicts; main-side diff touched `run-fixtures.ts` only outside the dilutor cases, verified by re-reading the corrected cases after the rebase).
- End-of-implement refresh: fetch, still on current main, no rebase.

## Units and waves

Wave 1, two workers in parallel, each in a detached worktree at `a178771431`:

- **U1** (worker Gandalf) commit `c52608af0b` → cherry-picked as `07245a811b` `fix: space dilutor retries and preserve transport evidence`. Worktree `spaced-dilutor-retry-u1` removed after landing.
- **U2** (worker Gimli) commit `3a5bd8f9a8` → cherry-picked as `ebd726ffb7` `docs: document spaced dilutor retries and verdicts`. Worktree `spaced-dilutor-retry-u2` removed after landing.

No conflicts on either pick. After U1 landed, the lane ran the unit file: 29 pass, 1 fail — only the U2-owned doc-rule test red, the expected mid-wave state (`check lane-after-u1-unit: 1 implementation/check-lane-after-u1-unit-1795645070374-3062840.log`). After U2, everything green.

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (U1, D1-D6): `DILUTOR_RETRY_WAITS_MS = [1000, 2000]` exported replacing `DILUTOR_MAX_ATTEMPTS`/`DILUTOR_RETRY_DELAY_MS`; `AuditProbeOptions.dilutorRetryWaitsMs`; retry loop iterates the wait list in order, breaking on non-retryable; `error_code` captured on connection failure only (`code` when present, else `name`); `timeout`/`connection_failure` map to `unverified` with reason kept, redirect defects stay dead; threading through `probeDilutorUrls`/`checkDilutorLiveness` mirrors the timeout.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` (U2, D7): Step 2 states up to two retries spaced by the wait list (default 1 s then 2 s); Step 3 states timeout/connection failure read unverified and the dead list (other non-2xx except 401/403/429, persistent 5xx, redirect loop, hop limit, invalid redirect Location); Outputs name `error_code`. Halt Conditions untouched.
- Test files: unchanged in this pass (committed in planning, `a178771431`).

## Proofs on the final head `ebd726ffb7`

- C1/C2/C4/C5 `akrogon run-check --name c12345-dilutor-liveness-unit -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — `check c12345-dilutor-liveness-unit: 0 implementation/check-c12345-dilutor-liveness-unit-1795645083732-3066956.log`, 30 pass, 0 fail. Covers: reset-twice-then-200 reads live with `attempts: 3` and exactly 3 connections (C1); closed port UNVERIFIED, `connection_failure`, `error_code: ECONNREFUSED`, 3 attempts (C2); hanging URL UNVERIFIED `timeout`, 3 attempts, no `error_code` key (C2); attested closed-port URL inside TTL passes covered with `attested_at` carried (C2); `DILUTOR_RETRY_WAITS_MS` equals `[1000, 2000]` (C4); doc-rule fragments present (C5).
- C3 `akrogon run-check --name c3-run-fixtures -- bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "dilutor liveness"` — `check c3-run-fixtures: 0 implementation/check-c3-run-fixtures-1795645086145-3067649.log`, all 12 dilutor cases PASS, exit 0. Covers: persistent 500 dead after 3 attempts, 404 dead after 1, challenge/401/403/429 unverified with 1 attempt each (C3), plus the `runPerSite`-boundary transport-failure mirrors.
- Worker-scoped evidence during the wave: `check u1-dilutor-unit: 1` (29 pass, only doc-rule red as expected), `check u1-dilutor-fixtures: 0 implementation/check-u1-dilutor-fixtures-1795645017718-3053198.log`, `check u2-docrule: 0 implementation/check-u2-docrule-1795645009830-3052272.log`.
- `akrogon verify` on the committed head: setup 0, cheap 0 — `verify leaf ebd726ffb7cb0c3e73a1acc66e1003254f04a09b: green`. Receipt logs under `implementation/check-setup-*.log` and `implementation/check-cheap-*.log`. Wall time: under 4 minutes end to end for the verify pass.

Every proof command is seconds except `akrogon verify` (minutes, wall time recorded above).

## Criteria linkage

- C1 → unit test `a host resetting the first two connections and answering 200 on the third reads live after 3 attempts`, green, red-first shape recorded in plan.md (FAILED/dead/2 attempts on base).
- C2 → unit tests `a closed port reads unverified …`, `a hanging url reads unverified …`, `an attested connection-failure url inside the TTL passes covered`, green.
- C3 → corrected cases `dilutor liveness 404 and persistent 5xx halt dead with reasons` (3 attempts), `a host that always answers 500 reads dead after 3 attempts`, extended `challenge and 4xx` one-attempt rows, green; no-retry violations proven red by the planning-time deliberate break (`dilutorRetryable → true`), edit discarded byte-identical before the test commit.
- C4 → `the default retry wait list is exported as [1000, 2000]`, green.
- C5 → `check-dilutor-liveness.md states the retry and verdict rules`, green.

## Docs

`check-dilutor-liveness.md` corrected (U2). The plan's confirmed-unchanged docs (runbook attest/swap paragraphs, workspace README ledger section, dev-render-satellite SKILL.md pre-pass line, quickref halt table) re-verified accurate against the shipped behavior: UNVERIFIED still routes to attest, FAILED to swap; the new verdicts only move transport failures into the attest route the docs already describe. No AREA.md touches this surface. No other doc made stale by the diff.

## Known limitations and unverified criteria

- Residual accepted at planning: per-entry spacing order is not separately proven (an implementation applying always the first wait would pass count assertions); the loop structure iterates entries in order and the default list is value-asserted. No wall-clock equality assertions anywhere, per design.
- `error_code` coverage is loopback-verified for ECONNRESET (readiness proof at charting) and ECONNREFUSED (T2); remote-host TLS/DNS error codes are not exercised, as the readiness record states.
- Unverified criteria: none.

## Test-Change trailers

No test file changed in this pass. The planning-era test commit `a178771431` carries both trailers.
