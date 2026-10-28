# Slot B territory map

Read independently on 2026-10-28. No other slot files read. Scope: framework #470, capture readiness and its proof. The existing merge-verify-time chart owns overall verify duration.

## 1. Mechanism and evidence

Evidence tiers used here: T1 is a retained runtime observation, T2 is current source or installed dependency behavior, T3 is an inference awaiting a failing trace.

- **F6, T1:** The retained chain-evidence-capture verify log shows DOMContentLoaded and load firing, followed by the 30 s networkidle timeout. Its stack reaches candidate `captureSite` at deploy-core.ts:2107. It does not identify the route, width, pending requests or handler state. Source: `issues/open/merge-verify-time/chain-evidence-capture/implementation/check-verify-1793184788378-3867299.log`, observed 2026-10-28. The 2026-10-23 attempt recorded in `issues/closed/satellite-homepage-design/home-display-copy/review-B.md`, section “2026-10-23 merge attempt 94c4f0b1”, reports the same failure on another join-prep test.
- **F7, T2:** Join prep builds the fixture commits, then captures their dist directories. Local requests are fulfilled from disk, not a fixture HTTP server. Both fixture versions have a small finite resource set, no polling, no outside asset fetch, and one startup fetch of `/assets/shared.json` on `/`. The external form action is not submitted. Source: `materializeJoinRepo`, deploy-core capture callers, `captureRoute`, and fixture `01-clean-added-offer`, inspected 2026-10-28. This contradicts the intake's proposed repeating fixture-server traffic as the leading explanation.
- **F8, T2:** Installed Playwright 1.63.0 marks networkidle discouraged. Its implementation starts a 500 ms timer when its frame's tracked requests become empty and also requires child-frame idleness. Source: `node_modules/playwright-core/types/types.d.ts`, `waitForLoadState`; `lib/coreBundle.js`, `_inflightRequestFinished`, `_startNetworkIdleTimer`, `_recalculateNetworkIdle`, inspected 2026-10-28. The timer is in Playwright's host process. Host contention can delay both protocol processing and timers, but contention alone has not been demonstrated to explain a 30 s failure.
- **F9, T3:** Most likely, this is a browser request-accounting/lifecycle stall after ordinary page load, exposed during parallel verification. An outstanding non-load-blocking startup fetch is one possibility. A fulfilled request whose browser completion has not been processed is another. Actual continuing network traffic is less supported by this fixture. The logs cannot distinguish those cases, and they do not prove a Playwright defect.
- **F10, T1 diagnostic:** In a scratch copy, replacing only networkidle with load captured the current live join fixture's same resource paths, including both responsive images and shared.json. It nevertheless lost both responses from a page running `fetch('/first').then(r => r.text()).then(() => fetch('/second'))`, with each response delayed 150 ms. Three traced runs with networkidle captured both responses, taking 1755–1784 ms per two-width capture. Three traced load-only runs captured just the document, taking 33–34 ms. This demonstrates a coverage regression in the proposed simple substitution, not a reproduction of the historical timeout.

F10 used Bun, installed headless Chromium and the real copied capture module. All changes and fixtures were under `/tmp/capture-map-B-a5p6pk5b`, with node_modules linked for reads. Tracing was enabled for each context, no video. Retained diagnostic output and ten valid trace ZIPs: `/tmp/capture-load-wait-map-B-evidence-a5p6pk5b/`. Temporary executable helpers were removed. No full verify or load-stress run was performed.

**A1, confirming observation:** On a reproduced timeout, retain a trace plus route, width, browser request start/finish/failure events, route-handler start/fulfill/settlement and elapsed timestamps. If a request remains unfinished, inspect that request and its handler. If requests finish but networkidle never appears, investigate Playwright lifecycle accounting or host event-loop delay. If all signals arrive only after long scheduling gaps, contention becomes a demonstrated cause. A trace showing repeated requests would disprove F9's preference over actual ongoing traffic. Use a scratch checkout, without permanent diagnostic infrastructure unless the observations require it.

## 2. System view

**F11:** The product target is complete comparable response evidence at each viewport. The current sensor is a period of global network quiet. Those are different properties. A quiet page can start later work, while a loaded page can have irrelevant or stuck activity. Every route is visited twice, across live and candidate builds, so the wait is repeated many times.

**F12:** The operational loop sees a red whole-repo verify, retries the unchanged head, then sees green. That restores the merge lane while preserving the defective sensor and losing the conditions needed to diagnose it. Parallel verify supplies contention, the serial merge lane pays for retries, and the retained failure lacks request-level evidence. `akrogon flaky` on 2026-10-28 lists both “join prep keeps wrangler.jsonc…” and “join prep records an unbuilt liveness route as notBuilt”, each once. Other entries concern image evidence, root-state-guard or missing logs and do not establish this mechanism.

**D1:** Change capture readiness and prove capture completeness together. Do not optimize for merely making the join fixture green. Overall verify scheduling and unrelated flaky tests remain outside this chart.

## 3. Material forks

| Option | Benefit | What it breaks or invites | Pick |
| --- | --- | --- | --- |
| **O1:** Replace networkidle with load alone | Smallest edit, removes the quiet timer | Loses asynchronous response evidence. F10 demonstrates this. Both builds could omit the same changed asset and incorrectly compare equal. | Reject |
| **O2:** Load plus explicit settlement of startup request work | Targets evidence completion without a 500 ms quiet requirement | Needs a clear boundary for chained fetches, browser completion and requests that never finish. A naive empty-handler check can return before `requestfinished` or before a script schedules the next fetch. | Prefer, subject to proof |
| **O3:** Require a site-provided readiness marker | Expresses when an application considers itself ready | Adds a new contract to every captured site and shifts correctness to its author. The fixture's `data-loaded` is not a general capture API. | Reject for this scope |
| **O4:** Keep networkidle and enlarge its timeout or retry capture | Low implementation effort | Retains the mismatch and increases worst-case merge delay. Passing retries conceal missing diagnosis. | Reject |
| **O5:** Replace browser capture with static file enumeration | Removes browser lifecycle dependence | Stops proving which responsive assets, script-fetched data and external decoded bytes the browser actually consumed. Existing disk tests are not a replacement for that contract. | Reject |

**D2:** Prefer O2, using existing route interception and failure ownership wherever sufficient. Define the finite startup boundary before selecting an algorithm. It must include delayed startup fetches and their immediate response-driven chains, and record digests only after browser request completion. Arbitrary future timers cannot have a universal “all work finished” signal. Do not promise that property or add per-site settings to imply it.

**D3:** Diagnosis is the first step inside the implementation leaf, not a separate observability project. If it reveals a narrower defect that can be removed without a new settlement mechanism, choose that smaller repair. An empty set of `interception.handlers` alone is not a proven readiness signal: handlers end at fulfillment, while recording happens on `requestfinished`.

## 4. Lifetime pitfalls and removal

- **R1:** Faster capture silently misses JSON, redirect-dependent fetches or a width's image. Remove this risk with a real-browser delayed fetch-chain regression, independent expected response digests, both widths, and a changed-response comparison that must fail. The existing immediate fixture's green result is insufficient, as F10 shows.
- **R2:** A second quiet timer recreates the same failure under another name. Remove it by defining completion through observable work settlement. Keep a bounded failure deadline, but do not describe any finite deadline as immune to host starvation.
- **R3:** Returning early turns fetch failures into partial successful captures, or leaves handlers rejecting after return. Existing reset-asset, context-disposal, service-worker and handler-settlement tests already guard these failures. Preserve them and the `interception.failed` race, context close and drain ownership. Add no duplicate tests for those guarantees.
- **R4:** Navigation or cleanup waits forever on a request intentionally abandoned by the page. Preserve the existing “capture resolves past a request the server never answers” case, which navigates away while that request is pending. Its cancellation guarantee must survive the readiness change. Do not generalize that test into silently ignoring an unfinished request on a page that stays put.
- **R5:** The regression only checks fixture equality, so live and candidate can omit the same evidence. Use independently expected fetched bytes, including a deliberate changed-data rejection. Existing gzip application, redirect-followup, disk/server parity, responsive-asset and context-isolation coverage should stay intact.
- **R6:** A one-off green stress run is called proof that the historical flake disappeared. Separate demonstrated readiness behavior from historical causation. Retain targeted traces and results, then run the configured deploy suite. Avoid repeated 21-minute verifies as the primary experiment.

## 5. Proposed leaf split

**D4:** One framework lifecycle leaf: `capture-readiness`. Capture, its request accounting and its behavioral tests are one coupled change. No separate leaf for changing callers, fixture cleanup, test machinery or global verify duration.

Suggested done criteria:

1. **C1:** Replace reliance on the 500 ms quiet window with a documented finite startup completion boundary. Diagnose the observed stall far enough to distinguish unfinished requests from missing lifecycle delivery, or explicitly record the remaining historical-cause uncertainty. Do not claim an unreproduced cause was proven.
2. **C2:** A real-browser delayed startup fetch and immediate chained fetch remain captured with independently expected digests at both widths. Changing fetched data on an undeclared route makes comparison fail. Show the load-only substitution failing this coverage criterion before the final repair passes.
3. **C3:** Existing failure propagation, context cleanup, navigation cancellation, service-worker refusal, decoded-body hashing, redirects and disk/server parity remain correct under the new boundary. Run their existing tests rather than reproducing them in a new harness.
4. **C4:** Run `bun run test:cf-workers-deploy` and the configured lifecycle checks on the final change. Keep traces for browser-specific evidence. Distinguish test results from any contention diagnostic. No new general stress runner is needed.

The leaf design should cite `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation here: use existing browser tests and fixtures, make each new test prove a named capture guarantee, keep real browser behavior real, and retain traces for behavior smaller checks cannot prove. C2 is a guard against the observed load-only regression, not itself a deterministic reproduction of #470's timeout.

**D5:** Do not hand off a one-line load replacement as a completed fix. The smallest acceptable change must remove the flaky wait while retaining the response evidence the unchanged-output gate exists to compare.
