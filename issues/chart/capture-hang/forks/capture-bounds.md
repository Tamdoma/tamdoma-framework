# Capture bounds and ownership

## Question
Reshaped 2026-10-02 after the stage trace (slots/capture-bounds-merged.md). The original question (per-capture vs shared browser, after a stage trace) is moot: the stall was a body read that never settles, not browser ownership.

Q1. Is #113 delivered by operator commit 2cb00d537?
- 1a: yes. Record it delivered, run `akrogon close Tamdoma/tamdoma-framework#113 --by "2cb00d537"`, retire this question and browser-coverage as moot.
- 1b: hold #113 open until a real merge runs the full verify gate green.

Q2. Do the silent asset-evidence gaps (G1 swallowed body errors, G2 empty body after in-page `fetch().blob()`) get fixed under this chart?
- 2a: yes, one fix leaf. A body read that fails rejects the capture naming the URL (redirects skipped by status, not by catch-all), asset bytes cannot come back empty because page code read them, and a fixture whose `fetch().blob()` asset changes must fail the comparison. The byte source (Playwright pin vs independent fetch) is the next fork, settled by probe.
- 2b: a separate seed outside #113.
- 2c: accept the gaps.

Q3. Server cleanup order (G3)?
- 3a: fold into the Q2 leaf: server release owned from acquisition and awaited, independent of browser close.
- 3b: drop. No failure was traced to it.

### Carries
- (A,B) Raising timeouts or retries alone hides crashes.
- No clock, watchdog, elapsed trigger, numeric size gate or repair-count cap.
- Failed checks and named criteria always block.
- Loaded-asset guarantee: issues/closed/landing-multi-offer/offer-join-deploy/design.md:9,93.

## Findings
Exchange: slots/capture-bounds-B.md, slots/capture-bounds-merged.md, slots/capture-bounds-rebuttal-B.md ("agree").

- (A, operator commit) Cause: the resize to 1440 starts a srcset image load, the next `goto` cuts it off, Chromium sends neither loadingFinished nor loadingFailed, and `body()` never settles. Fix 2cb00d537 reads bodies on `requestfinished` only.
- (A) Trace, 2026-10-02, ab700d4cc, Bun 1.4.2, Playwright 1.63.0, chromium headless shell 1243, `DEBUG=pw:protocol,pw:browser`, three parallel whole-file runs: one hung (01-clean-added-offer). Request `/hero-1400.png` got responseReceived and dataReceived, never a terminal event. Every CDP command was answered. The `setViewportSize ... closed` tail is printed after Bun kills the browser and is not the hang point.
- (A) Standalone loop, 400 captures each under Bun and Node: no hang. The Bun-runtime explanation does not apply here.
- (A) Fix verified on HEAD 87fd5dbf1: six whole-file runs, 239 pass, 0 fail, about 182 s each.
- (A) Probe G2, 2026-10-02, scratch page and local server, Playwright 1.63.0 under Bun: `requestfinished` then `response().body()` returned 0 bytes for a 25-byte asset read by `fetch().blob()`, and the full 23 bytes for one read by `.text()`. Cleanup: scratch dir removed, confirmed. Limits: one Chromium revision, does not test 1.62.1. No current fixture uses `.blob()`.
- (A) `body()` throws "Response body is unavailable for redirect responses" (playwright-core lib/coreBundle.js:13887), which the catch-all at unchanged-output.ts:509-525 also swallows.
- Research, primary · microsoft/playwright #42862, read 2026-10-02 · `Response.body()` empty after in-page `fetch().blob()`, works 1.62.1, fails 1.63.0, open, no fix or workaround · G2 matches our pin. (B found, A probed)
- Research, practitioner · CyberAgent/psd2svg #410 · `setViewportSize` has no timeout and can hang on a busy renderer, fixed by setting the viewport at page creation · ruled out here, the resize was answered. (A)
- (A,B) Residual: under the no-clock lock no design promises that every silent hang ends (B R1).

## Taken
Operator 2026-10-02, verbatim: "1a, 2a, 3b,"

- Q1 1a: #113 is delivered by operator commit 2cb00d537. Closed with `akrogon close Tamdoma/tamdoma-framework#113 --by "2cb00d537"`. The original ownership question and browser-coverage are moot. Reason: the traced cause (a cut-off response whose `body()` never settles) is the one 2cb00d537 removes, and six whole-file runs on HEAD passed. Foreclosed: 1b, holding #113 for a merge-gate run.
- Q2 2a: one fix leaf in this chart. A failed body read rejects the capture naming the URL, redirects are skipped by status rather than by a catch-all, asset bytes cannot come back empty because page code consumed them, and a fixture whose `fetch().blob()` asset changes must fail the comparison. The byte source is the next fork (asset-bytes). Reason: G1 and G2 silently weaken the loaded-asset guarantee (offer-join-deploy design.md:9,93), and G2 is probed on our pin. Foreclosed: 2b separate seed, 2c accept.
- Q3 3b: server cleanup order is dropped. Reason: no failure was traced to it. Foreclosed: 3a.
