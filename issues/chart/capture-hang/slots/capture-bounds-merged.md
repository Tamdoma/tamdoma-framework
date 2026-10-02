# Capture bounds: merged A and B

Inputs: B blind round (capture-bounds-B.md), A measurements 2026-10-02. Tags: (A), (B), (A,B).

## Cause found and fixed (A, operator commit)
- (A) Operator commit 2cb00d537 (2026-10-02 18:06, after B's round was sent) states the cause: resizing to the next width starts a responsive image load, the next `goto` cuts it off, Chromium sends neither loadingFinished nor loadingFailed, and `body()` never settles, so `Promise.all(pending)` waits forever. Fix: read bodies on `requestfinished` only.
- (A) Independent trace confirms it at the pre-fix commit ab700d4cc. Setup: three parallel whole-file runs of deploy-core.test.ts with `DEBUG=pw:protocol,pw:browser`, Bun 1.4.2, Playwright 1.63.0, chromium headless shell 1243. Runs 1 and 3 passed (239/0). Run 2 hung on `gate wiring: 01-clean-added-offer` (300 s). In its protocol log, every CDP command got a reply. Request `3205325.11` (`/hero-1400.png`, old loader) got responseReceived and dataReceived but never loadingFinished or loadingFailed after the 1440 `Page.navigate`. No command was sent after that for 300 s. The pending await was in the Bun process, not in Chromium.
- (A) The `setViewportSize ... closed` tail is not the hang point. setDeviceMetricsOverride id 31 (1440) was answered. The tail is printed after Bun's timeout kills the browser (exit 143), so the tail misled both the fleet report and the seed. (B F1 corrected.)
- (A) Standalone loop (scratch, one route, 400 captures each under Bun and Node, 2026-10-02): no hang in either runtime. With one route and no srcset, nothing is cut off. This, plus the trace, removes the Bun-runtime explanation (B Q1 1a) for this failure.
- (A) Pre-fix rate: 1 hang in 4 whole-file runs here, earlier recorded runs hung every time.
- (A) Fix verified on HEAD 87fd5dbf1 (contains 2cb00d537): six whole-file runs, three parallel at a time, twice. All 239 pass, 0 fail, about 182 s each. Pre-fix runs with a hang took 476-478 s.

## What this does to the forks
- (A) capture-bounds Q1 (per-capture vs shared browser) is moot. The stall was a never-settling body read, not browser launch or ownership (B Q2 2a reasoning agrees: launch count is not the proven cause).
- (A) browser-coverage Q1 (which cases keep a real browser) is moot. Its motive was the 20 min of timeouts. Healthy cases take about 5 s.
- (A,B) Chart wording fixed: "within budget" and "bounded waits" removed (B A1).

## Remaining gaps (B F4, S10; A checked current code)
- G1 (B, A confirmed at HEAD `unchanged-output.ts:509-525`): body-read failures are swallowed by `.catch(() => undefined)`. A finished request whose body read fails drops out of the asset evidence silently. Redirect responses also land here, since Playwright `body()` throws for redirects. This weakens the loaded-asset guarantee (offer-join-deploy design.md:9,93).
- G2 (B S10): microsoft/playwright #42862, open, reports that on 1.63.0 `Response.body()` is empty after in-page `fetch().blob()`. If true here, live and candidate both hash an empty body, and a changed script-fetched asset passes. Unprobed.
- G3 (B F4): the server starts before the browser's try block, browser close runs before server close in the same finally, and server close is not awaited. A failed close can leak the server. No hang was traced to this.
- (A,B) No-clock lock: no design can promise that every silent hang terminates. If a future await never settles with no event, there is nothing to observe (B R1).
