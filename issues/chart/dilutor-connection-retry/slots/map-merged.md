# Merged map: dilutor-connection-retry (#881)

A merged the three blind maps (slots/map-A.md, map-B.md, map-C.md) on 2026-11-25. Tags name the slots whose own map holds the line.

## Facts all slots verified

- `probeDilutorUrl` makes 2 attempts 50 ms apart; 50 ms came from closed plan D3 with no reason (A,B,C).
- `fetchDilutorOnce` drops the error; Bun 1.4.5 puts the socket code on `error.code` (ECONNRESET, ECONNREFUSED, ENOTFOUND), each slot observed it on loopback (A,B,C).
- A loopback `node:net` server that resets the first N connections, then answers 200, reproduces the report deterministically in milliseconds (A,B,C).
- The probe runs twice per build: the render-sites pre-pass and the per-site audit; a fix in `probeDilutorUrl` covers both (A,B,C).
- `predeploy-dilutor-swap.ts` records a permanent network-wide withdrawal, and `attest-dilutor.ts` then refuses that URL with `DILUTOR_ATTEST_WITHDRAWN` (B,C; A re-read both 2026-11-25). Attestation covers any row whose outcome is `challenge` or `unverified` (`dilutorCovered`), so it needs no change to cover a reclassified row (A read).
- No non-test code reads `reason === 'connection_failure'` or `attempts` (A).

## Report corrections

- The pre-pass halt runs before any render, so a pre-pass false halt costs a rerun, not 15 minutes; the 15-minute loss is a transient failure in a late site's per-site audit, which the same fix covers (B).
- The pre-pass loops sites serially and completes before the build; concurrency 4 applies across one site's distinct URLs, so "probes with concurrency 4 while the build starts" is wrong (C). B reads the same code as up to 4 parallel hits on one host when a site cites several URLs on it. Differ: B sees self-inflicted bursts; C sees none beyond one site's own citations.
- Comparing to `curl -L` is weak: the probe deliberately keeps its own identity (liveness-agreement lock) (C).
- Location: the pre-pass lives in `render-sites.ts` `renderSites`; `run-sites.ts` is the CLI wrapper (B).

## Fork 1 · After the last retry fails, what does a connection failure or timeout mean?

- **keep dead** (A,B): persistent transport failure across seconds is the gone-host case; preserves the original leaf's criterion 4. B adds: reword `DILUTOR_LIVENESS_REMEDY` to show the error code and say the swap is permanent, so check reachability first. Cost: a host that keeps resetting this probe (WAF fingerprint) still halts dead and still points at a permanent withdrawal.
- **unverified** (C): no HTTP exchange happened, which shows less than a 401/403 that already reads unverified; dead keeps only what verifies death (404, 410, other non-2xx, persistent 5xx, redirect defects). The existing attestation lane absorbs the rows unchanged; remedy text and docs reworded (open the page; if it loads, attest; if gone, swap). Cost: one more human step for a truly gone host; an operator could attest a dead page, bounded by the 14-day TTL and the written "open the page yourself" contract.
- **split by code** (B option 5b, not recommended by anyone): ECONNRESET/timeout unverified, ENOTFOUND/ECONNREFUSED dead. Cost: a code list to maintain; DNS also fails transiently (A).
- Evidence: the cost asymmetry (false dead → permanent withdrawal that also blocks attestation; false live → a dead link on a live site repaired by normal dilutor updates) (C, confirmed by B's reading of `appendWithdrawal`).

## Fork 2 · How should the probe retry, and what should it record?

- Count and spacing: 3 attempts, waits starting near 1 s and growing (A: 1 s then 4 s; B: 1 s base, equal jitter, ~0.5–1 s then 1–2 s; C: 1 s then 2 s). Two attempts with a longer single wait (A option, B option) rejected by all: one sample can still land inside a 5 s outage. Second sweep at end of pass (A option) not taken by anyone.
- Jitter: no (A,C: one client, no herd; jitter makes timing random); equal jitter (B: breaks lockstep across 4 workers without drawing a near-zero wait).
- Timeouts: retry uniformly (C); keep timeout at 2 attempts because 3 × 20 s per hung URL is too slow (B); open (A).
- Test speed: inject the waits through `AuditProbeOptions` beside `dilutorTimeoutMs`, with one test asserting the exported default (A,B,C). C notes the render-sites pre-pass passes no options; A found no pre-pass test that hits a retryable kind, so no thread-through is needed for proof.
- Spacing proof: the reset-then-200 fixture proves recovery; C adds that something must catch a typo back to 50 ms (an elapsed-floor check or the default-value assertion).
- Socket code: record it on the row (A,B,C); B and C prefer a separate field so `reason` stays `connection_failure`; A offered either.
- Not retried: 429 stays unverified with no retry (A,B,C). Retry-After parsing: no (B,C).

## Raised by one slot (A's reading: recorded only unless a rebuttal shows the outcome needs it)

- Shared probe module with `probe-source.ts` (B): sourcing has no retry and drops a candidate on a transient error. A: a different outcome (sourcing), not reported, not needed for #881.
- `keepalive: false` and `response.body.cancel()` (B): Bun keep-alive idle-close races can raise ECONNRESET. A: unproven here; a spaced retry opens a fresh connection anyway, and the recorded code will show it if it recurs. B notes `keepalive: false` changes the header set and breaks `dilutor-probe-identity.test.ts` unless applied to both probes.
- Per-host concurrency 1 and cross-site dedup in the pre-pass, optionally sharing results into the per-site audit (B). C: keep both probes uncoupled; the audit owns its evidence; with spaced retries the doubled exposure stops halting builds. A agrees with C.
- Deleting the retry entirely (C option, rejected by C): fails the report's expected behavior.

## Points where slots differ

1. Fork 1: dead (A,B) vs unverified (C).
2. Jitter: none (A,C) vs equal jitter (B).
3. Timeout retries: uniform (C) vs 2 attempts (B).
4. Same-host bursts and keep-alive: real contributing causes (B) vs not shown (A,C).
