# Retry spacing and evidence

## Question

1. How should the probe space its retries for a timeout, connection failure or final 5xx?
   - 1a Three attempts with waits of 1 s then 2 s, held as one exported list that replaces `DILUTOR_MAX_ATTEMPTS` and `DILUTOR_RETRY_DELAY_MS`; every retryable kind uses it; no jitter.
   - 1b Same, but timeouts keep two attempts.
   - 1c Two attempts with one longer wait.
2. Should the evidence row keep the socket error?
   - 2a Yes: a connection-failure row carries `error_code` (Bun's `error.code`, such as ECONNRESET, or the error's name when it has no code); `reason` stays `connection_failure`.
   - 2b No.
3. How do tests avoid waiting the real spacing, and what catches a slip back to 50 ms?
   - 3a The wait list is injectable through `AuditProbeOptions` beside `dilutorTimeoutMs`; one test asserts the exported default list, like "check-dilutor-liveness keeps its real probe default bound".
   - 3b Tests wait the real 3 s per failing case.

### Carries

- Signposts: 5a (a bounded retry matched to a transient outside failure kind is not a raise; hiding an internal flake is), 6a (deterministic proof at the real boundary, no live hosts), 3a, 4a; operator words "No flaky tests."
- Fork transport-failure-verdict.md (taken 1a): exhausted connection failures and timeouts read `unverified`.
- Original: closed plan D3 picked 2 attempts and 50 ms with no reason.

## Findings

Exchange as in transport-failure-verdict.md (blind maps, merged, rebuttal C; B dropped before rebuttal).

- better-than-training · A, B and C each observed on Bun 1.4.5 loopback (2026-11-25): a reset throws `TypeError` with `code: "ECONNRESET"`, a closed port `ECONNREFUSED`, an unknown host `ENOTFOUND`; a `node:net` server that resets the first two connections and answers the third gives two ECONNRESET throws then 200. This is the free charting observation for the leaf's key part (Bun exposes the code; the fixture reproduces the report).
- practitioner · curl manpage https://curl.se/docs/manpage.html (C, read 2026-11-25): `--retry` waits 1 s before the first retry and doubles after; curl's authors picked the smallest spacing that outlives common transient faults.
- practitioner · Marc Brooker, Amazon Builders' Library https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ (A,B,C, 2026-11-25): capped exponential backoff, retry at one layer, never 4xx; jitter de-synchronizes many clients. Where it differs from here: one client, a handful of URLs per site, no herd (A,C). B wanted equal jitter to break lockstep across 4 workers; C: random waits make the schedule untestable without freezing it, the flake shape signpost 6a forbids.
- Intake: curl right after each halt returned 200 in 1.7 s and 5.4 s; the outages cleared within seconds.
- `run-fixtures.ts` "dilutor liveness timeout retries once then halts dead" already injects `dilutorTimeoutMs: 250`; `render-sites.ts` passes no options to the pre-pass, and no pre-pass test hits a retryable kind (A), so the pre-pass needs no thread-through.
- Pitfalls: a hung host costs 3 × 20 s + 3 s before its halt. Accepted (C P4): bounded, rare, and the halt was coming anyway. Random waits would make tests flaky: removed by no jitter. A typo back to a short wait would pass a recovery test that injects its own waits: removed by the default-list assertion. Retrying 429 would feed a rate limit: 429 stays unverified with no retry.

## Taken

A's picks under full autopilot (operator words 2026-11-25 "Full autopilot mode"), not operator words: **1a, 2a, 3a.**

Reasons: 1a, signpost 5a licenses a bounded retry matched to a transient outside failure kind; curl's 1 s, doubling schedule is the practitioner floor; one rule for every retryable kind is simpler than a timeout exception (rejected 1b: saves time only for a hung host that halts anyway); 1c rejected by every slot because one sample can still land inside a several-second outage; one list replacing two constants removes a constant (signpost 3a). No jitter: one client, and a random schedule breaks "No flaky tests". 2a, the report names the discarded socket error as its missing evidence, and the code is one field on the row. 3a, follows the existing `dilutorTimeoutMs` pattern and catches a slip in the default.

Standing dissent: B (map) wanted equal jitter and two attempts for timeouts.

Binding decisions carried into the leaf:
- `probeDilutorUrl` retries a timeout, connection failure or final 5xx with waits from one exported list, default `[1000, 2000]` ms; attempts = list length + 1; no jitter; 401/403/429, other 4xx, challenges and redirect defects are not retried.
- A connection-failure row records `error_code`: the thrown error's `code`, or its `name` when it has no code.
- `AuditProbeOptions` accepts the wait list beside `dilutorTimeoutMs`; the default list is asserted by test.
- Proof is deterministic at the real check boundary: a loopback server that resets the first two connections then answers 200 reads `live` with 3 attempts (red on current main), and a closed port reads `unverified` after 3 attempts with `error_code` `ECONNREFUSED`. No live host in any test.
