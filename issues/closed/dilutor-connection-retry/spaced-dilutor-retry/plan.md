# Plan: spaced-dilutor-retry

Slot A, plan.synthesis, 2026-11-25. Worktree `/home/ivan/.akrogon/worktrees/framework/spaced-dilutor-retry`, base `8b090776f7`.

## Read first

- `docs/reference-index.md` (area map), `.claude/skills/AREA.md`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1117-1300` — `DILUTOR_TIMEOUT_MS`, `AuditProbeOptions`, `DILUTOR_MAX_ATTEMPTS`, `DILUTOR_RETRY_DELAY_MS`, `fetchDilutorOnce`, `dilutorRetryable`, `dilutorOutcome`, `probeDilutorUrl`, `probeDilutorUrls`, `DilutorEvidenceRow`, `dilutorCovered`, `checkDilutorLiveness`, halt precedence; `runNamedCheck` at :411 and `runPerSite` at :440 already thread `opts` whole.
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — the `runNamedCheck` boundary: loopback `Bun.serve` fixture, `siteRoot`/`handoff`/`writeManifest` helpers, attestation helpers (`attestedRoot`, `citeRoutes`, `frozenHandoff`, `haltOf`).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:160-200` (dilutor fixture server, `dilutorRequests`, `/hang` never-resolving route), :4030-4230 (the eleven `dilutor liveness …` cases), `--only` filter at :147.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — Steps 2-3 and Outputs, the doc this leaf corrects.
- `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` — probe-identity parity, unaffected (`keepalive` out of route).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:238-244,749-830` — pre-pass `LivenessRow` cast reads only `url`, `outcome`, `reason`; no schema validates `details.urls`, so `error_code` breaks no consumer.
- Lessons: `learnings/LESSONS.md` — `bun test <path>` needs the `./` prefix (2026-09-13); `Test-Change:` trailers parse only as single lines in the final trailer block (2026-10-24); leaf artifacts live in the registered checkout's `issues/` tree, never the worktree's (2026-09-13).

Gaps: none. The fork's recorded readiness proof (Bun 1.4.5 loopback: reset throws `TypeError` with `code: "ECONNRESET"`, closed port `ECONNREFUSED`, third connection answers 200, `issues/chart/dilutor-connection-retry/forks/retry-spacing.md`) covers the leaf's key part; no fresh probe needed.

## Decisions

- **D1 Wait list export.** `export const DILUTOR_RETRY_WAITS_MS: readonly number[] = [1000, 2000]` replaces and deletes `DILUTOR_MAX_ATTEMPTS` and `DILUTOR_RETRY_DELAY_MS`. Name mirrors `DILUTOR_TIMEOUT_MS`; the design locks the list and its default, not the identifier.
- **D2 Options shape.** `AuditProbeOptions` gains `dilutorRetryWaitsMs?: readonly number[]` beside `dilutorTimeoutMs`. An empty list means no retries (attempts = list length + 1). `runNamedCheck` and `runPerSite` already pass `opts` through unchanged; only `checkDilutorLiveness` → `probeDilutorUrls` → `probeDilutorUrl` need the value threaded, exactly the way `timeoutMs` travels today.
- **D3 Retry loop.** `probeDilutorUrl(url, citedBy, timeoutMs, waits)`: fetch once, then `for (const wait of waits)`: break when the attempt is not `dilutorRetryable`; `await sleepMs(wait)`; fetch again. `attempts` counts the fetches. `dilutorRetryable` unchanged: timeout, connection failure, final 5xx. 401/403/429, other 4xx, challenges and redirect defects are never retried. No jitter.
- **D4 Transport verdict.** `dilutorOutcome`: `timeout` and `connection_failure` kinds read outcome `unverified` with `reason` kept as the kind; redirect loop, hop limit and invalid Location stay `dead`. Status handling unchanged: 2xx live, 401/403/429 unverified, everything else dead. The halt precedence in `checkDilutorLiveness` is unchanged code that now emits `DILUTOR_LIVENESS_UNVERIFIED` for exhausted transport failures; `dilutorCovered` unchanged code covers an in-TTL attested unverified row.
- **D5 error_code.** `DilutorAttempt` gains `error_code?: string`; `fetchDilutorOnce` fills it only on the connection-failure catch path as the thrown error's `code` when present (stringified), else the error's `name`. A timeout row never carries it. `DilutorEvidenceRow` gains `error_code?` copied through only when the final attempt is a connection failure. This is the design's locked "code, or its name when it has no code", read as: whatever `code` holds when the property exists.
- **D6 Test injections.** Every new or corrected test that reaches a retryable kind injects short waits (1-20 ms entries) through the options object, so no test ever pays the real 1 s/2 s spacing. Waits are never asserted by wall-clock equality; the timeout cases keep the existing deadline form (`elapsed < 15000` proves the injected bound reached the probe).
- **D7 Subroutine doc.** `check-dilutor-liveness.md` Step 2 states up to two retries spaced by the wait list on timeout, connection failure or final 5xx; Step 3 states timeout and connection failure read `unverified` and that `dead` covers the other non-2xx statuses except 401/403/429, persistent 5xx, redirect loop, hop limit and an invalid redirect Location; Outputs name `error_code`. Halt Conditions section already routes UNVERIFIED to attest and FAILED to swap and stays.
- **D8 No test deletes.** The four design-named false cases are corrected in place. The run-fixtures connection-failure case is kept (corrected) because it exercises the `runPerSite` boundary's halt on a transport failure end to end; the unit-file T2 covers the same rows at `runNamedCheck` and is the criterion proof.
- **D9 default-list proof shape.** Criterion 4 is proven by asserting the exported list's value (the design's standing-design interpretation: "the default list is asserted by value (criterion 4), mirroring 'check-dilutor-liveness keeps its real probe default bound'"). The existing default-bound test pattern is the precedent; no wall-clock proof of spacing.

Brief and design agree. No conflict note. The design names no `Open for the plan:` questions.

## Interfaces

- `audit-core.ts`: `DILUTOR_RETRY_WAITS_MS` (new export), `AuditProbeOptions.dilutorRetryWaitsMs` (new optional), `DilutorEvidenceRow.error_code?` (new optional key on connection-failure rows). `DILUTOR_MAX_ATTEMPTS` and `DILUTOR_RETRY_DELAY_MS` gone. No other export changes.
- Consumers needing no change (verified by grep and reading 2026-11-25): `render-sites.ts` pre-pass (`LivenessRow` reads `url`/`outcome`/`reason` only, UNVERIFIED-precedence logic unchanged), `attest-dilutor.ts` (citation/withdrawal/note checks only), `dilutorCovered`/`checkDilutorLiveness` halt logic (unchanged code produces the new routing), `dev-render-satellite/test/dilutor-liveness-prepass.test.ts` (cites only `/live`, `/live-2`, `/challenge`, `/missing`; its 500 fallthrough is never hit by a cited route, so no retryable kind and no options threading needed).

## Waves

Two units, one wave. Both own disjoint paths, share no test resource, and U2's doc text is fixed by the locked design, not by U1's implementation.

### Wave 1

- **U1 Probe retry and verdict.** Owns `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (the dilutor probe section only). D1-D6. No shared test resource (loopback fixture servers inside tests). Prerequisites: none.
- **U2 Subroutine doc.** Owns `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`. D7. No shared test resource. Prerequisites: none.

### Docs

- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — corrected (U2).
- Confirmed unchanged, still true as written (no edit): `.claude/workspaces/seo/satellite-network/runbook.md` `attest_dilutor`/`predeploy_dilutor_swap` paragraphs (they route challenge/unverified to attest and FAILED to swap, which the new verdicts preserve), `.claude/workspaces/seo/satellite-network/README.md` ledger section, `.claude/skills/dev-render-satellite/SKILL.md` pre-pass line ("UNVERIFIED to attest-dilutor.ts, FAILED to predeploy-dilutor-swap.ts"), `kit/quickref.md` halt table (names halt codes, not verdict rules).
- No other agent or human doc is affected.

## Criteria, observations and tests

Commands run from the worktree root. Sizes are per run on this host.

### C1 Reset-then-200 reads live with 3 attempts

- Boundary: `runNamedCheck('check-dilutor-liveness')` over a real `node:net` loopback server that resets the first two TCP connections (`socket.resetAndDestroy()`) and answers 200 on the third.
- Before: `DILUTOR_LIVENESS_FAILED` halt with 2 attempts (both probes land inside the reset window — the #881 failure shape). After: pass, row outcome `live`, `attempts: 3`.
- Catches: a live dilutor read dead during a several-second reset storm and pushed at the permanent swap.
- Test: `dilutor-liveness.test.ts`, new case `a host resetting the first two connections and answering 200 on the third reads live after 3 attempts`. The test also asserts the net server's accepted-connection count is exactly 3 (no fourth probe) and injects `{ dilutorRetryWaitsMs: [1, 1] }`. A thrown `CheckResultHalt` is caught and re-thrown with the halt code, the row outcome, reason and attempts embedded in the message, so a red run states the base behavior plainly. Fixture setup: `net.createServer` with `connection` counting and `server.unref()`; `unhandled` socket errors swallowed (reset side effects).
- Command: `akrogon run-check --name c12345-dilutor-liveness-unit -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`. Size: seconds. Rerun trigger: any change to the dilutor probe section of `audit-core.ts`.
- Conditions traced: success on the third attempt only (list length 2 → exactly 3 attempts — the assertions bind both directions: 2 attempts reads dead/unverified and halts, 4 attempts violates the connection count); retry spacing per list entry (an always-first-wait implementation still passes count assertions — traced residual, accepted per D9's value-asserted list; the loop structure of D3 consumes entries in order); no retry past the list (connection count).
- Red at planning: natural red on unmodified base — base caps at 2 attempts and reads the row dead. See `## Red runs`.

### C2 Unverified transport failures, error_code, attestation coverage

- Boundary: same `runNamedCheck` boundary. Three sub-cases:
  - T2 closed port: a dilutor URL on a stopped loopback port (serve on port 0, record the port, stop) halts `DILUTOR_LIVENESS_UNVERIFIED`, row outcome `unverified`, reason `connection_failure`, `error_code: "ECONNREFUSED"`, `attempts: 3`; injected `[1, 1]`.
  - T3 timeout: the fixture server gains a `/hang` route returning a never-resolving promise (`idleTimeout` raised like run-fixtures'). Injected `{ dilutorTimeoutMs: 250, dilutorRetryWaitsMs: [1, 1] }` halts UNVERIFIED, reason `timeout`, `attempts: 3`, and the row carries no `error_code` key.
  - T4 attested coverage: the closed-port URL with an attestation row inside `strategy.audit_evidence_ttl_days` (`attestedRoot` + `frozenHandoff` helpers) passes; the row keeps outcome `unverified` and carries `attested_at`; `not_covered` empty.
- Before: T2/T3 halt `DILUTOR_LIVENESS_FAILED` as dead after 2 attempts; no `error_code` anywhere. After: as above.
- Catches: pointing a transiently unreachable URL at the permanent withdrawal; a halt that cannot be diagnosed because the socket error was discarded.
- Tests: `dilutor-liveness.test.ts`, new cases `a closed port reads unverified after 3 attempts with error_code ECONNREFUSED` (T2), `a hanging url reads unverified after 3 attempts with reason timeout` (T3), `an attested connection-failure url inside the TTL passes covered` (T4). `UrlRow` test type gains `error_code?: string`.
- Command: as C1 (same file). Size: seconds. Rerun trigger: same.
- Conditions traced: `error_code` on connection failure only (T3 asserts absence on timeout rows — the violation `error_code` on every error kind is caught); `error_code` is the real socket error, not a constant (T2's ECONNREFUSED is produced by the loopback kernel, and a hardcoded string would pass — residual accepted: the readiness proof observed ECONNRESET/ECONNREFUSED/ENOTFOUND varying by failure, and T1/T2 exercise two different real codes, ECONNREFUSED asserted in T2); attestation covers unverified transport rows (T4 — the violation "only challenge/4xx rows cover" fails T4); exactly 3 attempts, not fewer (T2/T3 attempt assertions); halt is UNVERIFIED not FAILED (T2/T3 halt-code assertions).
- Red at planning: natural red for all three sub-cases on base (dead verdict, 2 attempts, no error_code). See `## Red runs`.

### C3 404 and persistent 500 dead, 401/403/429 unverified with 1 attempt

- Boundary: `runPerSite` (run-fixtures) and `runNamedCheck` (unit file), same loopback fixture servers as existing cases.
- Before: 500 exhausts after 2 attempts. After: persistent 500 still reads dead after 3 attempts; final 404 dead with 1 attempt; 401/403/429 unverified with 1 attempt.
- Catches: a regression that stops retrying 5xx (the report's live-host shape) or starts retrying auth/rate-limit statuses.
- Tests: corrections of existing cases —
  - `run-fixtures.ts` `dilutor liveness 404 and persistent 5xx halt dead with reasons`: `/down` attempts 2 → 3, request count 2 → 3, and the case injects `{ dilutorRetryWaitsMs: [1, 1] }`; `/missing` stays 1 attempt.
  - `dilutor-liveness.test.ts` `a host that always answers 500 reads dead after 2 attempts` → renamed `… after 3 attempts`, assertion 2 → 3, injects `{ dilutorRetryWaitsMs: [1, 1] }`.
  - `run-fixtures.ts` `dilutor liveness challenge and 4xx halt unverified naming each url`: extend the row assertions with `attempts === 1` for challenge, forbidden and ratelimited (and live).
  - The unit file's existing `final 401 halts unverified naming the url and status, no retry` already locks 401 at 1 attempt; 403/429 coverage completes in the run-fixtures extension above.
- Command: `akrogon run-check --name c3-run-fixtures -- bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "dilutor liveness"`. Size: seconds to about a minute (fixture setup dominates; only dilutor cases run). Rerun trigger: any change to the probe, `runPerSite`, or the fixture server.
- Conditions traced and the deliberate break: the no-retry conditions (401/403/429, 404, redirect loop, hop limit, invalid Location, challenge, live) are green on base because base already refuses to retry them; the risk this leaf adds is a retry loop that widens the retryable set. Break demonstrated at planning: `dilutorRetryable` temporarily edited to `return true` — every no-retry assertion turns red (attempts flip 1 → 2 on base; loop-a/hop1 never converge; malformed-redirect and the dedup `/live` case fail), proving each assertion catches the violation. Edit discarded before the test commit, red output in `## Red runs`.
- Red at planning: the corrected 500 cases are natural red on base (base gives 2 attempts); the 1-attempt extensions are green on base and proven by the deliberate break above.

### C4 Default wait list [1000, 2000]

- Boundary: the module export itself, per the design's interpretation ("asserted by value, mirroring 'check-dilutor-liveness keeps its real probe default bound'").
- Before: no such export. After: `DILUTOR_RETRY_WAITS_MS` equals `[1000, 2000]`.
- Catches: a slip back toward the 50 ms shape or an accidental lengthening — caught at the value, the same way the 20 s probe bound is pinned.
- Test: `dilutor-liveness.test.ts`, new case `the default retry wait list is exported as [1000, 2000]`, lazy import, `toEqual([1000, 2000])`.
- Command: as C1. Size: seconds.
- Conditions: injection respected (T2/T3 and the corrected fixtures inject short waits and would take real seconds if the injection were dropped — the run-fixtures timeout case's `elapsed < 15000` deadline and the closed-port cases' practical runtime catch a dropped injection end to end at the `runPerSite` boundary; the unit cases complete in milliseconds).
- Red at planning: natural red (export missing). See `## Red runs`.

### C5 Subroutine doc states the new rules

- Boundary: `subroutines/validation/check-dilutor-liveness.md` text, read literally.
- Before: "one retry"; timeout/connection failure classified dead; no `error_code`. After: up to two retries spaced by the wait list on timeout, connection failure or final 5xx; timeout and connection failure read unverified; dead covers the other non-2xx statuses except 401/403/429, persistent 5xx, redirect loop, hop limit and invalid redirect Location; Outputs name `error_code`.
- Catches: doc/code drift that re-teaches the dead verdict to future operators and agents.
- Test: `dilutor-liveness.test.ts`, new case `check-dilutor-liveness.md states the retry and verdict rules`, asserting presence of the mechanical fragments `up to two retries`, `timeout` in the unverified context (regex `/timeout[^.\n]*unverified|unverified[^.\n]*timeout/i` on the classification step), and `error_code`. The exact verdict wording is judged in review; the test pins only text that runs literally.
- Command: as C1. Size: seconds.
- Red at planning: natural red (current doc says none of this). See `## Red runs`.

### Model-choice readings

No criterion decides a model's choice. Every verdict mapping has one right answer fixed by the locked design.

## Paid runs and grants

None. `readiness.yaml` holds no grants and the proofs are loopback-only; no live host, no paid call. The design names no credentials; `akrogon status spaced-dilutor-retry` shows no `Missing:` lines.

## Restart boundaries

One wave of two independent units, each one commit; the leaf is small enough that any failure restarts at the unit. The test commit lands before any product code.

## Red runs

All on base `8b090776f7`, Bun 1.4.5, tests as later committed `7120ea5ee1`. Logs under `implementation/` of this leaf folder.

- **C1/C2/C4/C5 (unit file)** `check c12345-dilutor-liveness-unit: 1 implementation/check-c12345-dilutor-liveness-unit-1795644738710-2835386.log` — 23 pass, 7 fail, every failure an intended red:
  - C1: `error: halted DILUTOR_LIVENESS_FAILED: http://127.0.0.1:39187/flaky-host outcome=dead reason=connection_failure attempts=2 error_code=undefined` — exactly the criterion's required base shape (FAILED, dead, 2 attempts), proving the `node:net` reset fixture reproduces #881.
  - C2 closed port: `halted DILUTOR_LIVENESS_FAILED … reason=connection_failure attempts=2` where UNVERIFIED/3/ECONNREFUSED was expected; timeout: `halted DILUTOR_LIVENESS_FAILED: …/hang outcome=dead reason=timeout attempts=2 error_code=undefined`; attested coverage: `DILUTOR_LIVENESS_FAILED` where a pass was expected.
  - C3 unit 500: expected attempts 3, received 2.
  - C4: `auditCore.DILUTOR_RETRY_WAITS_MS` undefined (export missing).
  - C5: `up to two retries` absent from the subroutine.
- **C3 (run-fixtures)** `check c3-run-fixtures: 1 implementation/check-c3-run-fixtures-1795644755180-2903211.log` — the three corrected cases red (`404 and persistent 5xx` on attempts 2 ≠ 3, connection failure and timeout still FAILED/dead/2 attempts); the extended challenge/4xx one-attempt case and the retried-5xx case green on base, as planned (their behavior is unchanged by the leaf and their violation proof is the deliberate break below).
- **Deliberate break (no-retry conditions), run-fixtures** — temporary edit `dilutorRetryable` → `return true`, discarded and restored byte-identical (empty `git diff` verified). `check c3-run-fixtures-retrybreak: 1 implementation/check-c3-run-fixtures-retrybreak-1795644772797-2915173.log`: six cases red — `pass dedups` (live retried), `challenge and 4xx` (challenge/403/429 retried), `404 and persistent 5xx` (404 retried), `redirect loop and hop limit` (loop/hop never converge), plus the two corrected transport cases. Every no-retry assertion catches the violation.
- **Deliberate break, unit file** `check c12345-unit-retrybreak: 1 implementation/check-c12345-unit-retrybreak-1795644780296-2924396.log` (same temporary edit): additionally red — `final 401 … no retry` (401 retried to 2 attempts), `malformed redirect` (invalid Location retried), `a URL cited on several pages is requested once` (deduped live retried). The per-kind no-retry conditions are covered end to end.

## Implementation notes
