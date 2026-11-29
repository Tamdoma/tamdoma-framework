# Repair: transient-5xx-retry

Slot A in check.fix, 2026-11-29. Final head `2c19c96a181f881c11eb463421c2b93e964a2edc`.

## Round 1 — F1: a 500 with an interrupted body aborts the smoke

- **Reproduced**: yes, on the head before the fix. `check f1-repro-red: 1 implementation/check-f1-repro-red-1795910328003-2332705.log` — the reproduction test drives a 500 response whose stream errors mid-body through the real `checkUrlSmoke` boundary; the raw "socket closed mid-body" error escaped the round after one request and zero waits, matching B's loopback probe. Reproduction commit `66712b2965` ahead of the fix.
- **Fix**: the status classification runs before the body is touched; only a 200 reads it, and a 200 whose body read rejects is a permanent failure of the round — `answered 200 with an unreadable body (...)` — since it can never prove its self-canonical. Verified by probe: 200-path halts after round 1, zero waits, accurate entry.
- **Options considered**: (1, taken) classify by status first, body only for 200; (2) treat the read failure as a thrown request — rejected, it would retry a 404 with a cut body and misstate that no answer arrived; (3) always record only the status entry — rejected, a 200 would read as a false `answered 200`.
- **Evidence**: repro red `check f1-repro-red: 1 implementation/check-f1-repro-red-1795910328003-2332705.log`; smoke criteria green `check f1-smoke-criteria: 0 implementation/check-f1-smoke-criteria-1795910428786-2382841.log` (15/15).

## Round 2 — F4: skipping non-200 bodies bypasses the smoke concurrency limit

- **Reproduced**: yes, on the head before the fix. `check f4-repro-red: 1 implementation/check-f4-repro-red-1795911530795-2602089.log` — a hanging 503 stream instrumented with a `cancel` hook through the real `checkUrlSmoke` boundary: the round-2 fetch for the same URL started with the round-1 stream never cancelled (`["retry-start cancelled=false"]`). Reproduction commit `8a5689ee39` ahead of the fix. Rebased onto `origin/main` `3674ca9aca` before starting; the intermediate main commits touched no owned path.
- **Test**: the reproduction itself is the failing-capable test. Green after the fix in `check f4-smoke-criteria: 0 implementation/check-f4-smoke-criteria-1795911575739-3056307.log` (16/16): the round-1 stream is cancelled before the retry round's first fetch, the received 503 still drives the retry, round 2 serves the real dist bytes and the smoke passes. Injected `fetch`/`sleep` at the subroutine boundary; no mocks, no paid launches, no live operations.
- **Fix**: `subroutines/validation/url-smoke/index.ts` — `await response.body?.cancel()` before releasing the worker slot on every non-200 answer. The status entry is recorded before the cancel, so a failing cancel cannot mask the classification: an interrupted 500 still retries, a permanent status still stops the round. The 200-read-failure path needs no cancel — an errored stream is already torn down by the transport.
- **Options considered**: (1, taken) await `body.cancel()` after recording the entry — matches the pinned-transport diagnostic B verified (`check repair-b-pinned-body-cancel` shows cancel closes the real socket); (2) consume the body with `response.text()` and discard — rejected, it transfers bytes nobody reads and stalls on slow error bodies exactly like the defect; (3) cancel without awaiting — rejected, the slot would release before teardown, preserving the pile-up.
- **Duration**: no budget inputs existed on the discovery path. Repair ~20 minutes. Projected: a cancelled error body frees its socket immediately, so the sweep concurrency bound (default 8) holds for transfer count as well as request count — cheaper than the base behavior on slow servers.

## Round 2 evidence on the final head

- Smoke criteria green `check f4-smoke-criteria: 0 implementation/check-f4-smoke-criteria-1795911575739-3056307.log` (16/16)
- Planned suite green `check f4-cf-pages-suite: 0 implementation/check-f4-cf-pages-suite-1795911622116-3065814.log` (250/250 — includes liveness, both reproduction tests and every pre-existing case)
- `verify leaf 2c19c96a181f881c11eb463421c2b93e964a2edc: green` with `verify cheap: 0 implementation/check-cheap-1795911650494-3080986.log`
- Superseded diagnostics: the round-1 `f1-cf-pages-suite` log used the wrong script name; `f1-cf-pages-suite2` and the round-2 `f4-cf-pages-suite` used the planned `bun run test:cf-pages-deploy`. Round-1 suite/liveness/verify logs reference pre-rebase hashes; the final-head runs above supersede them.

## Outcome

fixed — F1 and F4 both repaired reproduction-first; B's F2/F3 repairs were already on the lane and are covered green by the same final-head suite.
