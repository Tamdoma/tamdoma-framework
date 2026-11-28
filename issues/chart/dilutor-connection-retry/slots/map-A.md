# Map A: dilutor-connection-retry (#881)

Written by A before reading any peer map, 2026-11-25.

## What is there (inspected, main at 9fc908d221)

- `audit-core.ts` `probeDilutorUrl`: up to `DILUTOR_MAX_ATTEMPTS = 2`, sleeping `DILUTOR_RETRY_DELAY_MS = 50` between, retrying only when `dilutorRetryable` says timeout, connection_failure or final 5xx. Both attempts land inside a reset lasting more than 50 ms.
- `fetchDilutorOnce` catches every fetch throw and keeps only `TimeoutError` vs everything else; the error code is dropped.
- `dilutorOutcome` maps any non-response kind to `dead`, so the halt is `DILUTOR_LIVENESS_FAILED` and the remedy names only `predeploy-dilutor-swap.ts`.
- The same `checkDilutorLiveness` runs twice per build: the `render-sites.ts` pre-pass before the first build write, and the per-site audit after render. A fix in `probeDilutorUrl` covers both (signpost 4a: one shared layer).
- Origin of 2 and 50 ms: closed leaf `satellite-deploy-truth/dilutor-liveness` design says "one retry before a halt"; plan.md D3 picked "50 ms between attempts" with no reason. The brief locked "at most one retry" for that leaf only; nothing in the current skill depends on it except the subroutine text `subroutines/validation/check-dilutor-liveness.md` step 2 ("one retry") and the evidence doc `attempts`.
- No non-test code reads `reason === 'connection_failure'` or `attempts`; only tests and the render-sites halt message (prints `outcome(reason)`).
- Tests that run the retry path today: `run-fixtures.ts` "dilutor liveness connection failure retries once then halts dead" (dead port, `attempts === 2`), "timeout retries once then halts dead" (injected 250 ms timeout), `dilutor-liveness.test.ts` "a host that always answers 500 reads dead after 2 attempts". Each would wait out the real spacing unless the spacing is injectable like `AuditProbeOptions.dilutorTimeoutMs` (satellite-test-waits pattern).

## Free observation run by A (2026-11-25, Bun 1.4.5, local only)

Scratch script, deleted after: a `node:net` server that calls `resetAndDestroy()` on the first two connections and answers 200 on the third. Bun `fetch` threw `TypeError` with `code: "ECONNRESET"` twice, then returned 200. A stopped `Bun.serve` port threw `code: "ECONNREFUSED"`; `http://nohost.invalid/` threw `code: "ENOTFOUND"`. So: (1) the socket error is on `error.code` and costs one line to keep; (2) a counter-driven reset fixture reproduces the report's failure deterministically with no clock and no outside host (signpost 6a).

## Outside sources

- better-than-training/practitioner · Marc Brooker (AWS VP, Distinguished Engineer), "Timeouts, retries, and backoff with jitter", Amazon Builders' Library, https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ (read via search summary 2026-11-25): retry with capped exponential backoff, retry at one layer only, jitter so clients that fail together do not retry together, never retry 4xx.
- practitioner · UptimeRobot false-alert docs, https://uptimerobot.com/false-alerts/ (search summary 2026-11-25): a failed check is re-checked within seconds (from another location) before the monitor is marked down. Uptime Kuma 2 defaults to no retries and users report false alerts from local blips.
- Where they agree: one failed probe is not "down"; confirm after a short spaced wait. Where they differ: jitter matters for fleets of clients; this probe is one client with tens of URLs, so jitter buys little and makes the timing non-deterministic.

## Forks (in the order I would take them)

### K1 · How should the probe space its retries for a transient failure?

- **K1a (A recommends)** One ordered delay list replaces the two constants, e.g. waits of 1 s then 4 s (three attempts). Attempts = list length + 1. A reset that clears within ~5 s reads live; a truly dead host costs 5 s more before the halt. Smallest change at the owning function, no new path. Cost: the numbers are a process bound with no outside source beyond the report's 1.7 s and 5.4 s curl recoveries and the practitioners' "seconds"; a hanging host now costs 3 × 20 s timeouts.
- **K1b** Keep two attempts, raise the single wait to a few seconds. Simplest edit (one constant). Cost: one retry gives one sample; the r4 host recovered by curl at 5.4 s, so a single 2 s wait may still land inside the outage.
- **K1c** Second sweep: probe everything once, then re-probe only failed URLs after the pass. Natural spacing equals the pass time. Cost: new structure in `probeDilutorUrls`, spacing depends on manifest size (none for a one-URL site).
- Pitfall: retrying timeouts three times triples worst-case wall time for a hanging host. Removed by keeping timeout in the retryable set but noting the bound in the design; or by not retrying timeout (a 20 s silence is not a blip). Open for consultants.

### K2 · Should the evidence keep the socket error code?

- **K2a (A recommends)** Keep `reason: 'connection_failure'` and add the observed code (ECONNRESET, ECONNREFUSED, ENOTFOUND) to the row, e.g. `reason: 'connection_failure ECONNRESET'` or a separate `error_code`. One line in `fetchDilutorOnce`. It lets the operator tell a reset (rerun) from a gone host (swap) without a new branch. Cost: an addition under signpost 3a; changes asserted strings in three tests.
- **K2b** Leave evidence as is. Cost: the next false halt is again undiagnosable, as the report says.
- Not recommended: branching retry on the code (ENOTFOUND no retry). DNS also fails transiently (EAI_AGAIN); a code list is a second rule set to keep.

### K3 · How do tests avoid waiting the real spacing?

- **K3a (A recommends)** Extend the existing `AuditProbeOptions` with the delay list, as `dilutorTimeoutMs` already is; one test asserts the exported default is used when omitted (mirrors "check-dilutor-liveness keeps its real probe default bound"). New case: counter-driven reset fixture resets the first two connections, third answers 200 → `live`, `attempts: 3`; dead port → `dead` after all attempts with code recorded.
- **K3b** Tests wait the real delays. Cost: ~5 s per failing-retry case across three suites and the full verify; slower and invites a later "shorten the delay for tests" edit.

### K4 · After the last retry fails, is a connection failure still "dead"?

- **K4a (A recommends)** Keep dead. With spaced retries a persistent failure across ~5 s is the gone-host case the swap remedy serves; the attest route needs an operator to open the page anyway. No new route (signpost 3a).
- **K4b** Treat exhausted connection failures as `unverified` so the remedy routes to attestation. Cost: an attested URL that is truly gone stays covered for the TTL; re-decides the original leaf's design without new evidence that the outcome mapping (rather than the spacing) is wrong.

## Off route (A's reading)

- Per-host concurrency limits: the report marks concurrency as "may" with no evidence; no fork until a halt shows it.
- Rerunning only the failed site or resuming the build after a halt: a separate outcome (build resume), not needed once false halts stop.
- Jitter: one client, tens of URLs; recorded as practitioner advice not taken.

## Proof shape (signpost 6a)

Deterministic only: the `node:net` reset fixture at the real `runNamedCheck`/`runPerSite` boundary, red-first on current main (reset-twice-then-200 reads dead today with 2 attempts), green after. No live host in any test. No outside operation is named that needs a charting probe beyond the local observation above.
