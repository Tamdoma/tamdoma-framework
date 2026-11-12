# Review A — capture-observation-order

- Base: `38e75f1c57` — reviewed head: `5ee1256adaf835a496b963aae2af5bae3f3cb85f`
- Diff: `unchanged-output.ts` (+127/−30) marker order proof replacing `settleQuietWindowMs`; `deploy-core.test.ts` (+218) two criterion witnesses.
- Verdict: **nits**

## Criteria

- C1: T1 shown red on base `38e75f1c57` (`check-t1-stalled-observation-witness-base2`, `/img` announced at +539 during the next width's in-flight nav, pruned at commit) and green on head — 8 digest asserts, `stalls===2`, `stallRoundTrips===2`.
- C2: `grep settleQuietWindowMs|quietSince|Date.now` empty in the library; `setTimeout` only in `navigate`'s bound and renderer-side code.
- C3: `pending` is the sole message source; kept bound tests green on the full selector (`check-capture-selector-implemented4`, 26/0).
- C4: `cancelled()` resolves every settle await through `settleCancel()` on bound and teardown; T3 asserts <1800 ms and `expectNoUnhandledRejection`. Green.
- C5: marker URLs skip `pending`/`digests`/`responses`/`onScriptRequest`; T3 asserts no `capture-order` in the message.
- C6: marker `handle` returns before `routeFetchCount`/digest/`responses`; T1 asserts `routeFetchCount===10` and zero marker URLs in responses.
- Kept cases: `-t "capture"` selector 26 pass / 0 fail on head; `akrogon verify` green receipt `verify leaf 5ee1256adaf835a496b963aae2af5bae3f3cb85f: green`.
- Trailers: `b038649539` and `5ee1256ad` carry `Test-Change` with cited sources (base-38e75f1c57 re-verified red; sitemap probes reach the server but are not route fetches).
- Docs: the only documentation of settle behavior is the file's own header comment, updated accurately; no index or SKILL.md names the removed constant. No AREA.md in the diff. No `learnings/LESSONS.md` lines removed.
- Post-marker-initiation exposure (a request initiated after the marker and still unannounced at its arrival can be lost) is the design's own bound — "no earlier request unseen" must not become "no later request can occur" — and is strictly smaller than the old 100 ms exposure. Not a finding.

## Nits

- N1 `cancelled()` keeps a single `settleCancelResolve` slot: two overlapping `cancelled()` calls would drop the first call's cancel path (it would then await its real resolution instead of the fallback). Every call today is sequential inside `settle`, so no consequence today; promoted to a Fix only if a second concurrent settle await is ever added.
- N2 On a marker `evaluate` rejection the loop resets `inFlightMarker` and resends; during a mid-navigation window before `onFramenav` clears `loaded`, repeated resends can spin evaluate calls until the commit. Bound-capped and tiny; promoted only if a real run shows it delaying settle.

## Evidence

- `implementation/check-capture-selector-implemented4-1794417129088-607407.log` — 26/0 on head.
- `implementation/check-cheap-1794417274795-835705.log` and `akrogon verify` receipt — green on `5ee1256ad`.
- Grep reading reproduced in this review (commands above).
