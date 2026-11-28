# Brief: spaced-dilutor-retry

## What

Change the dilutor liveness probe in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, which both the render-sites pre-pass and the per-site audit call:

- Retries of a timeout, connection failure or final 5xx wait 1 s, then 2 s (three attempts), from one exported wait list that replaces `DILUTOR_MAX_ATTEMPTS` and `DILUTOR_RETRY_DELAY_MS`. The list is injectable through `AuditProbeOptions` beside `dilutorTimeoutMs`.
- After the last attempt, a connection failure or timeout reads outcome `unverified` (halt `DILUTOR_LIVENESS_UNVERIFIED`, attest route), not `dead`.
- A connection-failure row records `error_code`: the thrown error's `code`, or its `name` when it has no code.
- `subroutines/validation/check-dilutor-liveness.md` states the new retry and verdict rules.

Observable outcome: a host that resets connections for a moment reads live, and a URL that never answers can be attested instead of being pointed at the permanent swap.

## Why

Tamdoma/tamdoma-framework#881: the probe retried once after 50 ms, so both attempts landed inside one short reset. Live georgia.gov dilutors read `dead(connection_failure)` in 2 of 5 builds, halting all 10 sites and pointing at `predeploy-dilutor-swap.ts`, whose withdrawal is permanent and blocks later attestation. The socket error was discarded, so the halt could not be diagnosed.

## Done-criteria

1. A dilutor URL whose host resets the first two TCP connections and answers 200 on the third passes `check-dilutor-liveness` with outcome `live` and `attempts: 3`. On the base commit the same case halts `DILUTOR_LIVENESS_FAILED` with 2 attempts (red first). Proof: a loopback `node:net` server at the `runNamedCheck` boundary, with short injected waits.
2. A URL on a closed loopback port halts `DILUTOR_LIVENESS_UNVERIFIED` with outcome `unverified`, reason `connection_failure`, `error_code` `ECONNREFUSED` and `attempts: 3`; a hanging URL with an injected short timeout halts `DILUTOR_LIVENESS_UNVERIFIED` with reason `timeout` and `attempts: 3`; and the closed-port URL with an attestation inside `strategy.audit_evidence_ttl_days` passes as covered.
3. A final 404 and a persistent 500 still halt `DILUTOR_LIVENESS_FAILED` as `dead` (the 500 after 3 attempts), and a final 401, 403 or 429 still reads `unverified` with 1 attempt.
4. With no injected waits, the probe uses the exported default wait list `[1000, 2000]` ms.
5. `check-dilutor-liveness.md` Steps say: up to two retries spaced by the wait list on timeout, connection failure or final 5xx; timeout and connection failure read unverified; dead covers the other non-2xx statuses except 401/403/429, persistent 5xx, redirect loop, hop limit and an invalid redirect Location; and the evidence names `error_code`.
