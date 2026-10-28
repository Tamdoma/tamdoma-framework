# Opening map, slot A

Written before reading map-B.md or map-C.md.

## Mechanism

- Evidence (better-than-training, 2026-10-28): the failing log (chain-evidence-capture check-verify-1793184788378-3867299.log) shows `waitForLoadState("networkidle")` timing out at 30 s after "domcontentloaded" and "load" fired, during the candidate capture (deploy-core.ts:2107). `akrogon flaky` lists three join prep tests failing once each (11:16Z, 08:38Z, plus home-display-copy's earlier one), all at the same line.
- The page is tiny and fully local (fixture 01-clean-added-offer: css, js, two pngs, one json fetch). The capture fulfils every local request from disk itself.
- Probe (A, 2026-10-28, scratchpad, installed @playwright/test 1.63.0, same route-all + disk fulfil + commit + networkidle loop, two widths): 26 visits, all 2.5 s, no favicon request, no failed request, no timeout, at load 0.5 and at nice 19. So the flake needs host load; I could not reproduce it and have no request trace of the open connection.
- Playwright's own docs (installed types.d.ts) mark `networkidle` DISCOURAGED and say not to use it for testing. It is a timing heuristic (500 ms of quiet), so under load it trades a fixed window for an unbounded one; the capture already owns a better signal.

Unknown that the fix must not need: which request stays open. The fix should both remove the heuristic and print the open requests if a page ever fails to settle.

## System view

- Balancing loop that hides the defect: the merge seat retries an unchanged head and the retry passes, so the lane absorbs each flake (21 min each, #456) and nothing forces a fix. Each retry is counted only in `akrogon flaky`, which nobody acts on unless a human files it.
- Sensor gap: the timeout message says only "Timeout 30000ms exceeded" with an empty log; it never says which request was open. A flake that cannot be explained cannot be fixed, so it is retried.
- Target gap: "networkidle" is not the property the capture needs. The capture needs "every request this page started has finished", which it can count itself because every request passes through its `context.route` handler and its `requestfinished` listener.

## Forks

1. Wait signal. 1a after `load`, wait until every request the page started (seen by the capture's own `request` listener) has finished or failed, then settle: deterministic, owned, no 500 ms window; on timeout fail naming each unfinished request URL. 1b keep networkidle with a longer timeout (symptom, still load-dependent). 1c retry the capture inside the test (a fallback, hides the next real defect). Pick 1a.
2. Late requests started after the count reaches zero (timers, lazy loads). Static fixture and Astro dists start their requests during parse and script run. 2a one animation-frame/microtask turn after zero, then a second zero check; 2b a fixed quiet window (back to a heuristic). Pick 2a; record that a page starting requests later than that is not captured, same as networkidle missing anything after its window.
3. Timeout value and message. Keep 30 s as a hang guard; the message lists unfinished requests (the sensor). No retry.

## Pitfalls

- Missing a lazily loaded asset the unchanged-output gate must compare: prove with the existing fixture that `shared.json` (fetched by main.js after parse) is still captured at both widths.
- A request that Playwright never reports finished (cancelled by the next navigation): the second width's goto cancels nothing because each width waits first; `requestfailed` counts as finished.
- Changing what the gate compares: the gate's results for every existing unchanged-output fixture stay identical.

## Split

One leaf, framework: `capture-settle-signal` in unchanged-output.ts. Proof: the existing unchanged-output and join prep tests pass with identical gate results; a fixture page holding a request open past the timeout fails naming that URL; no `networkidle` remains in the capture.
